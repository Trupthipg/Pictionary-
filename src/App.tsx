import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { io, type Socket } from 'socket.io-client';
import { HomeView } from './components/HomeView';
import { LobbyView } from './components/LobbyView';
import { GameView } from './components/GameView';
import { LeaderboardView } from './components/LeaderboardView';
import type { DrawingCanvasHandle } from './components/DrawingCanvas';
import { soundFx } from './utils/sound';
import type {
  ChatEntry,
  DrawEventPayload,
  DrawStroke,
  GameOverPayload,
  GamePhase,
  LeaderboardEntry,
  PublicPlayer,
  RoundEndPayload,
  RoundStartPayload,
} from './types/game';

function formatMaskedWord(masked: string): string {
  return masked
    .split('')
    .map((ch) => (ch === ' ' ? '   ' : ch))
    .join(' ');
}

export default function App() {
  const socketRef = useRef<Socket | null>(null);
  const canvasRef = useRef<DrawingCanvasHandle | null>(null);

  const initialRoomCode = useMemo(() => {
    if (typeof window === 'undefined') return '';
    const params = new URLSearchParams(window.location.search);
    return (params.get('room') || '')
      .toUpperCase()
      .replace(/[^A-Z0-9]/g, '')
      .slice(0, 4);
  }, []);

  const [phase, setPhase] = useState<GamePhase>('home');
  const [isBusy, setIsBusy] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const toastTimerRef = useRef<number | null>(null);

  const [roomCode, setRoomCode] = useState('');
  const [playerId, setPlayerId] = useState('');
  const [hostId, setHostId] = useState('');
  const [players, setPlayers] = useState<PublicPlayer[]>([]);
  const [configuredRounds, setConfiguredRounds] = useState(4);
  const [copiedType, setCopiedType] = useState<'code' | 'link' | null>(null);

  const [round, setRound] = useState(1);
  const [totalRounds, setTotalRounds] = useState(4);
  const [timeLeft, setTimeLeft] = useState(60);
  const [isDrawer, setIsDrawer] = useState(false);
  const [drawerNickname, setDrawerNickname] = useState('');
  const [wordDisplay, setWordDisplay] = useState('');
  const [wordLength, setWordLength] = useState(0);
  const [hasGuessed, setHasGuessed] = useState(false);
  const [messages, setMessages] = useState<ChatEntry[]>([]);
  const [intermission, setIntermission] = useState<{ reason: string; word: string } | null>(null);

  const [leaderboard, setLeaderboard] = useState<LeaderboardEntry[]>([]);
  const [gameOverReason, setGameOverReason] = useState('');

  const [muted, setMuted] = useState(false);
  const [isPolling, setIsPolling] = useState(false);
  const mutedRef = useRef(muted);
  mutedRef.current = muted;

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    if (toastTimerRef.current) {
      window.clearTimeout(toastTimerRef.current);
    }
    toastTimerRef.current = window.setTimeout(() => {
      setToast(null);
    }, 3000);
  }, []);

  const pushMessage = useCallback((entry: Omit<ChatEntry, 'id'>) => {
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
    setMessages((prev) => [...prev.slice(-120), { ...entry, id }]);
  }, []);

  const pendingDrawsRef = useRef<DrawEventPayload[]>([]);

  useEffect(() => {
    const socket = io({
      transports: ['polling', 'websocket'],
    });
    socketRef.current = socket;

    const updateTransport = () => {
      const transportName = socket.io?.engine?.transport?.name;
      setIsPolling(transportName === 'polling');
    };

    socket.on('connect', () => {
      updateTransport();
      socket.io?.engine?.on('upgrade', updateTransport);
    });

    socket.on(
      'roomUpdate',
      ({
        hostId: newHostId,
        players: updatedPlayers,
        rounds: updatedRounds,
      }: {
        hostId: string;
        players: PublicPlayer[];
        rounds?: number;
      }) => {
        setHostId(newHostId);
        setPlayers(updatedPlayers);
        if (typeof updatedRounds === 'number') {
          setConfiguredRounds(updatedRounds);
        }
      }
    );

    socket.on('roundStart', (data: RoundStartPayload) => {
      setPhase('playing');
      setIntermission(null);
      setRound(data.round);
      setTotalRounds(data.totalRounds);
      setTimeLeft(data.timeLeft);
      setIsDrawer(data.isDrawer);
      setDrawerNickname(data.drawerNickname);
      setHasGuessed(false);
      setPlayers(data.players);
      setWordLength(data.wordLength);

      if (data.isDrawer && data.word) {
        setWordDisplay(data.word.toUpperCase());
      } else {
        setWordDisplay(formatMaskedWord(data.maskedWord));
      }

      pendingDrawsRef.current = [];
      if (canvasRef.current) {
        canvasRef.current.resetCanvas();
      } else {
        window.requestAnimationFrame(() => {
          canvasRef.current?.resetCanvas();
          if (pendingDrawsRef.current.length > 0) {
            for (const d of pendingDrawsRef.current) {
              canvasRef.current?.applyRemoteDraw(d);
            }
            pendingDrawsRef.current = [];
          }
        });
      }
      soundFx.roundStart(mutedRef.current);
    });

    socket.on('timerTick', ({ timeLeft: secs }: { timeLeft: number }) => {
      setTimeLeft(secs);
      if (secs > 0 && secs <= 5) {
        soundFx.tick(mutedRef.current);
      }
    });

    socket.on('drawBroadcast', (payload: DrawEventPayload) => {
      if (canvasRef.current) {
        canvasRef.current.applyRemoteDraw(payload);
      } else {
        pendingDrawsRef.current.push(payload);
      }
    });

    socket.on('canvasSync', ({ strokes }: { strokes: DrawStroke[] }) => {
      canvasRef.current?.syncStrokes(strokes);
    });

    socket.on(
      'chatMessage',
      (data: { senderId: string; nickname: string; color?: string; text: string; alreadyGuessed?: boolean }) => {
        pushMessage({
          kind: 'chat',
          senderId: data.senderId,
          nickname: data.nickname,
          color: data.color,
          text: data.text,
          alreadyGuessed: data.alreadyGuessed,
        });
      }
    );

    socket.on('systemMessage', (data: { text: string; tone?: 'info' | 'highlight' | 'warn' | 'close' | 'far' }) => {
      pushMessage({
        kind: 'system',
        text: data.text,
        tone: data.tone,
      });
    });

    socket.on(
      'correctGuess',
      (data: { playerId: string; nickname: string; points: number; drawerPoints: number; players: PublicPlayer[] }) => {
        setPlayers(data.players);
        pushMessage({
          kind: 'correct',
          text: `${data.nickname} guessed the word! (+${data.points} pts · drawer +${data.drawerPoints} pts)`,
        });
        soundFx.correctGuess(mutedRef.current);
      }
    );

    socket.on('guessConfirmed', ({ word, points }: { word: string; points: number }) => {
      setHasGuessed(true);
      setWordDisplay(word.toUpperCase());
      showToast(`Correct! +${points} pts`);
    });

    socket.on('roundEnd', (data: RoundEndPayload) => {
      setPhase('intermission');
      setIsDrawer(false);
      setPlayers(data.players);
      setIntermission({ reason: data.reason, word: data.word });
      soundFx.roundEnd(mutedRef.current);
    });

    socket.on('gameOver', (data: GameOverPayload) => {
      setHostId(data.hostId);
      setLeaderboard(data.leaderboard);
      setGameOverReason(data.reason);
      setIntermission(null);
      setPhase('ended');
      soundFx.gameOver(mutedRef.current);
    });

    socket.on(
      'backToLobby',
      ({
        hostId: newHostId,
        players: lobbyPlayers,
        rounds: lobbyRounds,
      }: {
        hostId: string;
        players: PublicPlayer[];
        rounds?: number;
      }) => {
        setHostId(newHostId);
        setPlayers(lobbyPlayers);
        if (typeof lobbyRounds === 'number') {
          setConfiguredRounds(lobbyRounds);
        }
        setMessages([]);
        setIntermission(null);
        setPhase('lobby');
      }
    );

    const handleVisibilityChange = () => {
      if (document.visibilityState === 'visible') {
        socket.emit('requestCanvasSync');
      }
    };
    document.addEventListener('visibilitychange', handleVisibilityChange);

    return () => {
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      socket.disconnect();
      socketRef.current = null;
    };
  }, [pushMessage, showToast]);

  const handleCreateRoom = (nickname: string) => {
    const clean = nickname.trim();
    if (!clean) {
      showToast('Please enter a nickname first.');
      return;
    }
    setIsBusy(true);
    socketRef.current?.emit('createRoom', { nickname: clean }, (res: any) => {
      setIsBusy(false);
      if (res?.error) {
        showToast(res.error);
        return;
      }
      setRoomCode(res.code);
      setPlayerId(res.playerId);
      setHostId(res.hostId);
      setPlayers(res.players);
      if (typeof res.rounds === 'number') {
        setConfiguredRounds(res.rounds);
      }
      setMessages([]);
      setPhase('lobby');
    });
  };

  const handleJoinRoom = (code: string, nickname: string) => {
    const cleanCode = code.trim().toUpperCase();
    const cleanName = nickname.trim();
    if (!cleanName) {
      showToast('Please enter a nickname.');
      return;
    }
    if (cleanCode.length !== 4) {
      showToast('Enter the 4-character room code.');
      return;
    }
    setIsBusy(true);
    socketRef.current?.emit('joinRoom', { code: cleanCode, nickname: cleanName }, (res: any) => {
      setIsBusy(false);
      if (res?.error) {
        showToast(res.error);
        return;
      }
      setRoomCode(res.code);
      setPlayerId(res.playerId);
      setHostId(res.hostId);
      setPlayers(res.players);
      if (typeof res.rounds === 'number') {
        setConfiguredRounds(res.rounds);
      }
      setMessages([]);
      setPhase('lobby');
    });
  };

  const handleCopyCode = async () => {
    try {
      await navigator.clipboard.writeText(roomCode);
      setCopiedType('code');
      setTimeout(() => setCopiedType(null), 1800);
    } catch {
      showToast(`Room code: ${roomCode}`);
    }
  };

  const handleCopyLink = async () => {
    const url = `${window.location.origin}?room=${roomCode}`;
    try {
      await navigator.clipboard.writeText(url);
      setCopiedType('link');
      setTimeout(() => setCopiedType(null), 1800);
    } catch {
      showToast(`Share code: ${roomCode}`);
    }
  };

  const handleChangeRounds = (nextRounds: number) => {
    const clamped = Math.max(1, Math.min(24, Math.round(nextRounds)));
    setConfiguredRounds(clamped);
    socketRef.current?.emit('setRounds', { rounds: clamped });
  };

  const handleStartGame = () => {
    socketRef.current?.emit('startGame', { rounds: configuredRounds }, (res: any) => {
      if (res?.error) showToast(res.error);
    });
  };

  const handleEmitDraw = useCallback((payload: DrawEventPayload) => {
    socketRef.current?.emit('draw', payload);
  }, []);

  const handleSubmitGuess = (text: string) => {
    socketRef.current?.emit('guess', { text });
  };

  const handlePlayAgain = () => {
    socketRef.current?.emit('playAgain');
  };

  const handleLeaveRoom = () => {
    socketRef.current?.emit('leaveRoom');
    setRoomCode('');
    setPlayers([]);
    setMessages([]);
    setIntermission(null);
    setPhase('home');
  };

  return (
    <>
      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="fixed top-4 left-1/2 -translate-x-1/2 z-50 px-4 py-2.5 rounded-xl bg-slate-900 text-white text-sm font-semibold shadow-lg max-w-[92vw] text-center"
        >
          {toast}
        </div>
      )}

      {phase === 'home' && (
        <HomeView
          initialRoomCode={initialRoomCode}
          onCreateRoom={handleCreateRoom}
          onJoinRoom={handleJoinRoom}
          isBusy={isBusy}
        />
      )}

      {phase === 'lobby' && (
        <LobbyView
          roomCode={roomCode}
          playerId={playerId}
          hostId={hostId}
          players={players}
          rounds={configuredRounds}
          copiedType={copiedType}
          onCopyCode={handleCopyCode}
          onCopyLink={handleCopyLink}
          onChangeRounds={handleChangeRounds}
          onStartGame={handleStartGame}
          onLeaveRoom={handleLeaveRoom}
        />
      )}

      {(phase === 'playing' || phase === 'intermission') && (
        <GameView
          canvasRef={canvasRef}
          round={round}
          totalRounds={totalRounds}
          timeLeft={timeLeft}
          isDrawer={isDrawer}
          drawerNickname={drawerNickname}
          wordDisplay={wordDisplay}
          wordLength={wordLength}
          hasGuessed={hasGuessed}
          players={players}
          playerId={playerId}
          messages={messages}
          intermission={intermission}
          muted={muted}
          isPolling={isPolling}
          onToggleMute={() => setMuted((m) => !m)}
          onEmitDraw={handleEmitDraw}
          onSubmitGuess={handleSubmitGuess}
          onLeaveRoom={handleLeaveRoom}
        />
      )}

      {phase === 'ended' && (
        <LeaderboardView
          reason={gameOverReason}
          leaderboard={leaderboard}
          playerId={playerId}
          hostId={hostId}
          onPlayAgain={handlePlayAgain}
          onLeaveRoom={handleLeaveRoom}
        />
      )}
    </>
  );
}
