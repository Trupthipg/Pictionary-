import express from 'express';
import http from 'http';
import path from 'path';
import { fileURLToPath } from 'url';
import { Server } from 'socket.io';
import type {
  DrawStroke,
  DrawEventPayload,
  PublicPlayer,
  LeaderboardEntry,
} from './src/types/game.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

if (process.env.NODE_ENV !== 'production' && !process.env.DISABLE_HMR) {
  process.env.DISABLE_HMR = 'true';
}

const WORDS: readonly string[] = [
  'apple', 'banana', 'house', 'tree', 'car', 'sun', 'moon', 'star', 'fish', 'cat',
  'dog', 'bird', 'flower', 'cloud', 'rainbow', 'pizza', 'cake', 'ice cream', 'bicycle', 'boat',
  'train', 'airplane', 'rocket', 'hat', 'shoe', 'glasses', 'clock', 'key', 'book', 'pencil',
  'chair', 'table', 'bed', 'lamp', 'phone', 'camera', 'guitar', 'drum', 'ball', 'kite',
  'umbrella', 'snowman', 'butterfly', 'frog', 'turtle', 'crown', 'robot', 'ghost', 'bridge', 'mountain',
];

const RELATED_WORDS: Record<string, readonly string[]> = {
  apple: ['fruit', 'pear', 'peach', 'cherry', 'orange', 'mango', 'berry', 'pie', 'food', 'red'],
  banana: ['fruit', 'yellow', 'peel', 'mango', 'monkey', 'plantain', 'smoothie'],
  house: ['home', 'building', 'cabin', 'cottage', 'hut', 'villa', 'mansion', 'apartment', 'roof', 'door'],
  tree: ['plant', 'forest', 'woods', 'wood', 'leaf', 'leaves', 'bush', 'oak', 'pine', 'branch', 'trunk'],
  car: ['vehicle', 'auto', 'automobile', 'truck', 'van', 'bus', 'taxi', 'cab', 'jeep', 'sedan', 'drive', 'wheel'],
  sun: ['star', 'sky', 'sunny', 'sunshine', 'sunlight', 'light', 'bright', 'day', 'heat', 'sunrise', 'sunset'],
  moon: ['crescent', 'night', 'sky', 'space', 'planet', 'lunar', 'full moon', 'eclipse'],
  star: ['sky', 'night', 'space', 'sparkle', 'constellation', 'comet', 'shooting star', 'twinkle'],
  fish: ['shark', 'whale', 'dolphin', 'ocean', 'sea', 'swim', 'goldfish', 'salmon', 'tuna', 'fin', 'aquarium'],
  cat: ['kitten', 'kitty', 'pet', 'animal', 'tiger', 'lion', 'panther', 'feline', 'meow', 'purr'],
  dog: ['puppy', 'pup', 'pet', 'animal', 'wolf', 'fox', 'hound', 'bark', 'canine', 'doggy'],
  bird: ['parrot', 'eagle', 'owl', 'duck', 'chicken', 'pigeon', 'crow', 'sparrow', 'wings', 'fly', 'feather', 'beak'],
  flower: ['rose', 'daisy', 'tulip', 'sunflower', 'lily', 'plant', 'petal', 'blossom', 'bouquet', 'garden'],
  cloud: ['sky', 'rain', 'weather', 'fog', 'mist', 'storm', 'thunder', 'fluffy', 'clouds'],
  rainbow: ['rain', 'colors', 'color', 'sky', 'arc', 'arch', 'prism', 'spectrum'],
  pizza: ['food', 'slice', 'cheese', 'pepperoni', 'pie', 'crust', 'dough', 'pasta', 'burger'],
  cake: ['dessert', 'cupcake', 'birthday', 'pie', 'pastry', 'sweet', 'bakery', 'frosting', 'icing', 'candle'],
  'ice cream': ['cone', 'ice', 'icecream', 'dessert', 'gelato', 'popsicle', 'sundae', 'sweet', 'cold', 'scoop', 'sorbet'],
  bicycle: ['bike', 'cycle', 'tricycle', 'scooter', 'motorcycle', 'wheel', 'wheels', 'pedal', 'cycling'],
  boat: ['ship', 'sailboat', 'yacht', 'canoe', 'kayak', 'raft', 'ferry', 'cruise', 'vessel', 'sail'],
  train: ['subway', 'tram', 'rail', 'locomotive', 'track', 'tracks', 'metro', 'railway', 'express', 'railroad'],
  airplane: ['plane', 'aeroplane', 'jet', 'aircraft', 'flight', 'fly', 'wings', 'helicopter', 'airport', 'airliner'],
  rocket: ['spaceship', 'spacecraft', 'missile', 'space', 'shuttle', 'launch', 'astronaut', 'capsule'],
  hat: ['cap', 'helmet', 'beanie', 'fedora', 'beret', 'sombrero', 'headwear', 'cowboy hat'],
  shoe: ['boot', 'boots', 'sneaker', 'sneakers', 'sandal', 'heel', 'slipper', 'foot', 'socks', 'footwear'],
  glasses: ['sunglasses', 'spectacles', 'goggles', 'eyewear', 'eyeglasses', 'lens', 'monocle', 'shades'],
  clock: ['watch', 'time', 'timer', 'alarm', 'wristwatch', 'hourglass', 'wall clock', 'tick'],
  key: ['lock', 'padlock', 'door', 'unlock', 'keychain', 'keyhole'],
  book: ['notebook', 'diary', 'journal', 'novel', 'magazine', 'comic', 'library', 'read', 'story', 'textbook'],
  pencil: ['pen', 'crayon', 'marker', 'brush', 'write', 'draw', 'eraser', 'chalk', 'sketch'],
  chair: ['seat', 'stool', 'sofa', 'couch', 'bench', 'armchair', 'furniture', 'sit', 'recliner'],
  table: ['desk', 'counter', 'bench', 'furniture', 'dining table', 'stand'],
  bed: ['mattress', 'pillow', 'blanket', 'sleep', 'bunk', 'cot', 'bedroom'],
  lamp: ['light', 'bulb', 'lightbulb', 'lantern', 'flashlight', 'torch', 'shade', 'chandelier'],
  phone: ['smartphone', 'cellphone', 'mobile', 'telephone', 'call', 'iphone', 'android', 'tablet', 'cell'],
  camera: ['photo', 'picture', 'lens', 'video', 'snapshot', 'flash', 'polaroid', 'camcorder'],
  guitar: ['instrument', 'violin', 'ukulele', 'banjo', 'bass', 'music', 'strings', 'acoustic'],
  drum: ['instrument', 'music', 'bongo', 'snare', 'beat', 'percussion', 'tambourine', 'drums'],
  ball: ['soccer', 'basketball', 'football', 'tennis', 'baseball', 'volleyball', 'sphere', 'marble', 'beach ball'],
  kite: ['fly', 'wind', 'string', 'sky', 'diamond', 'glider'],
  umbrella: ['rain', 'parasol', 'raincoat', 'weather', 'wet', 'canopy'],
  snowman: ['snow', 'winter', 'frosty', 'ice', 'cold', 'snowball', 'carrot'],
  butterfly: ['insect', 'bug', 'moth', 'caterpillar', 'wings', 'dragonfly', 'bee', 'cocoon'],
  frog: ['toad', 'tadpole', 'amphibian', 'pond', 'lilypad', 'green', 'ribbit'],
  turtle: ['tortoise', 'shell', 'reptile', 'terrapin', 'pond', 'sea turtle'],
  crown: ['king', 'queen', 'royal', 'tiara', 'prince', 'princess', 'gold', 'throne'],
  robot: ['android', 'cyborg', 'bot', 'machine', 'mech', 'droid', 'automaton'],
  ghost: ['spirit', 'phantom', 'spooky', 'halloween', 'boo', 'monster', 'haunted', 'specter'],
  bridge: ['arch', 'river', 'overpass', 'crossing', 'viaduct', 'tunnel', 'highway'],
  mountain: ['hill', 'peak', 'volcano', 'cliff', 'rock', 'mount', 'alps', 'summit', 'valley', 'mountains'],
};

const PLAYER_COLORS: readonly string[] = [
  '#FF4D6D',
  '#2563EB',
  '#F59E0B',
  '#10B981',
  '#8B5CF6',
  '#EC4899',
];

const ALLOWED_BRUSH_COLORS = new Set([
  '#1E293B',
  '#EF4444',
  '#F97316',
  '#EAB308',
  '#22C55E',
  '#3B82F6',
  '#8B5CF6',
  '#EC4899',
  '#92400E',
  '#FFFFFF',
]);

const MIN_PLAYERS = 2;
const MAX_PLAYERS = 6;
const ROUND_DURATION = 60;
const INTERMISSION_MS = 4000;
const PORT = Number(process.env.PORT) || 3000;

interface RoomPlayer {
  id: string;
  nickname: string;
  color: string;
  score: number;
}

interface RoomState {
  code: string;
  hostId: string;
  state: 'lobby' | 'playing' | 'intermission' | 'ended';
  players: RoomPlayer[];
  configuredRounds: number;
  turnQueue: string[];
  currentRound: number;
  totalRounds: number;
  currentDrawerId: string | null;
  currentWord: string | null;
  usedWords: Set<string>;
  timeLeft: number;
  roundStartedAt: number;
  timerInterval: NodeJS.Timeout | null;
  intermissionTimeout: NodeJS.Timeout | null;
  guessedIds: Set<string>;
  guessOrder: number;
  lastGuesserPoints: number;
  strokes: DrawStroke[];
}

const rooms = new Map<string, RoomState>();

function generateRoomCode(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let code = '';
  do {
    code = '';
    for (let i = 0; i < 4; i++) {
      code += chars[Math.floor(Math.random() * chars.length)];
    }
  } while (rooms.has(code));
  return code;
}

function normalizeText(str: unknown): string {
  return String(str ?? '')
    .trim()
    .replace(/\s+/g, ' ')
    .toLowerCase();
}

function sanitizeNickname(name: unknown): string {
  return String(name ?? '')
    .trim()
    .replace(/\s+/g, ' ')
    .slice(0, 16);
}

function createMaskedWord(word: string): string {
  return word
    .split('')
    .map((ch) => (ch === ' ' ? ' ' : '_'))
    .join('');
}

function levenshtein(a: string, b: string): number {
  const m = a.length;
  const n = b.length;
  const dp: number[][] = Array.from({ length: m + 1 }, () => Array(n + 1).fill(0));
  for (let i = 0; i <= m; i++) dp[i][0] = i;
  for (let j = 0; j <= n; j++) dp[0][j] = j;
  for (let i = 1; i <= m; i++) {
    for (let j = 1; j <= n; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      dp[i][j] = Math.min(
        dp[i - 1][j] + 1,
        dp[i][j - 1] + 1,
        dp[i - 1][j - 1] + cost
      );
    }
  }
  return dp[m][n];
}

function isNearOrRelatedGuess(guess: string, target: string): 'typo' | 'related' | null {
  if (!guess || !target || guess === target) return null;

  // Plural / singular check (e.g. "apples" vs "apple")
  if (guess === `${target}s` || `${guess}s` === target || guess === `${target}es` || `${guess}es` === target) {
    return 'typo';
  }

  // Multi-word partial match (e.g. "ice" or "cream" for "ice cream")
  const targetParts = target.split(' ');
  if (targetParts.length > 1 && targetParts.includes(guess)) {
    return 'related';
  }

  // Close spelling via Levenshtein edit distance
  const dist = levenshtein(guess, target);
  if ((target.length >= 3 && dist === 1) || (target.length >= 5 && dist <= 2)) {
    return 'typo';
  }

  // Semantic related words check (exact word or plural of related word)
  const related = RELATED_WORDS[target];
  if (related) {
    for (const rel of related) {
      if (guess === rel || guess === `${rel}s` || `${guess}s` === rel) {
        return 'related';
      }
    }
  }

  return null;
}

function pickRandomWord(room: RoomState): string {
  if (room.usedWords.size >= WORDS.length) {
    room.usedWords.clear();
  }
  const available = WORDS.filter((w) => !room.usedWords.has(w));
  const word = available[Math.floor(Math.random() * available.length)];
  room.usedWords.add(word);
  return word;
}

function clearRoomTimers(room: RoomState): void {
  if (room.timerInterval) {
    clearInterval(room.timerInterval);
    room.timerInterval = null;
  }
  if (room.intermissionTimeout) {
    clearTimeout(room.intermissionTimeout);
    room.intermissionTimeout = null;
  }
}

function getPublicPlayers(room: RoomState): PublicPlayer[] {
  return room.players.map((p) => ({
    id: p.id,
    nickname: p.nickname,
    color: p.color,
    score: p.score,
    isHost: p.id === room.hostId,
    isDrawer: p.id === room.currentDrawerId,
    hasGuessed: room.guessedIds.has(p.id),
  }));
}

function clampCoord(val: unknown): number {
  const num = Number(val);
  if (!Number.isFinite(num)) return 0;
  const clamped = Math.max(0, Math.min(1, num));
  return Math.round(clamped * 10000) / 10000;
}

function pickAvailableColor(room: RoomState): string {
  const used = new Set(room.players.map((p) => p.color));
  return PLAYER_COLORS.find((c) => !used.has(c)) || PLAYER_COLORS[room.players.length % PLAYER_COLORS.length];
}

async function startServer() {
  const app = express();
  const httpServer = http.createServer(app);
  httpServer.keepAliveTimeout = 65000;
  httpServer.headersTimeout = 66000;
  httpServer.on('connection', (tcpSocket) => {
    tcpSocket.setNoDelay(true);
  });
  const io = new Server(httpServer, {
    perMessageDeflate: false,
    httpCompression: false,
  });

  app.get('/api/health', (_req, res) => {
    res.json({ status: 'ok', rooms: rooms.size });
  });

  function endGame(room: RoomState, reason: string): void {
    clearRoomTimers(room);
    room.state = 'ended';
    room.currentDrawerId = null;

    const sorted = [...room.players].sort((a, b) => b.score - a.score);
    const leaderboard: LeaderboardEntry[] = sorted.map((p, idx) => ({
      rank: idx + 1,
      id: p.id,
      nickname: p.nickname,
      color: p.color,
      score: p.score,
    }));

    io.to(room.code).emit('gameOver', {
      reason,
      leaderboard,
      hostId: room.hostId,
    });
  }

  function endRound(room: RoomState, reason: string): void {
    if (room.state !== 'playing') return;
    clearRoomTimers(room);
    room.state = 'intermission';

    const word = room.currentWord ?? '';

    io.to(room.code).emit('roundEnd', {
      reason,
      word,
      players: getPublicPlayers(room),
    });

    io.to(room.code).emit('systemMessage', {
      text: `${reason} The word was "${word.toUpperCase()}".`,
      tone: 'highlight',
    });

    room.intermissionTimeout = setTimeout(() => {
      startNextRound(room);
    }, INTERMISSION_MS);
  }

  function startNextRound(room: RoomState): void {
    clearRoomTimers(room);

    if (room.players.length < 2) {
      endGame(room, 'Not enough players remaining to continue.');
      return;
    }

    let nextDrawer: RoomPlayer | null = null;
    while (room.turnQueue.length > 0) {
      const candidateId = room.turnQueue.shift()!;
      const found = room.players.find((p) => p.id === candidateId);
      if (found) {
        nextDrawer = found;
        break;
      }
    }

    if (!nextDrawer) {
      endGame(room, 'Every player has completed their drawing turn!');
      return;
    }

    room.currentRound += 1;
    const remainingValidTurns = room.turnQueue.filter((id) =>
      room.players.some((p) => p.id === id)
    ).length;
    room.totalRounds = room.currentRound + remainingValidTurns;

    room.currentDrawerId = nextDrawer.id;
    room.currentWord = pickRandomWord(room);
    room.state = 'playing';
    room.timeLeft = ROUND_DURATION;
    room.roundStartedAt = Date.now();
    room.guessedIds = new Set();
    room.guessOrder = 0;
    room.lastGuesserPoints = 999;
    room.strokes = [];

    const maskedWord = createMaskedWord(room.currentWord);
    const wordLength = room.currentWord.replace(/\s+/g, '').length;
    const playersSnapshot = getPublicPlayers(room);

    for (const player of room.players) {
      const isDrawer = player.id === room.currentDrawerId;
      io.to(player.id).emit('roundStart', {
        round: room.currentRound,
        totalRounds: room.totalRounds,
        drawerId: nextDrawer.id,
        drawerNickname: nextDrawer.nickname,
        isDrawer,
        word: isDrawer ? room.currentWord : null,
        maskedWord,
        wordLength,
        timeLeft: room.timeLeft,
        players: playersSnapshot,
      });
    }

    io.to(room.code).emit('systemMessage', {
      text: `Round ${room.currentRound} of ${room.totalRounds}: ${nextDrawer.nickname} is drawing!`,
      tone: 'info',
    });

    room.timerInterval = setInterval(() => {
      room.timeLeft -= 1;
      io.to(room.code).emit('timerTick', { timeLeft: Math.max(0, room.timeLeft) });
      if (room.timeLeft <= 0) {
        endRound(room, "Time's up!");
      }
    }, 1000);
  }

  function removePlayerFromRoom(socket: any): void {
    const code: string | undefined = socket.data.roomCode;
    if (!code) return;
    socket.data.roomCode = undefined;
    socket.leave(code);

    const room = rooms.get(code);
    if (!room) return;

    const leavingIndex = room.players.findIndex((p) => p.id === socket.id);
    if (leavingIndex === -1) return;

    const [leavingPlayer] = room.players.splice(leavingIndex, 1);
    room.turnQueue = room.turnQueue.filter((id) => id !== socket.id);
    room.guessedIds.delete(socket.id);

    if (room.players.length === 0) {
      clearRoomTimers(room);
      rooms.delete(code);
      return;
    }

    if (room.hostId === socket.id) {
      room.hostId = room.players[0].id;
      io.to(code).emit('systemMessage', {
        text: `${room.players[0].nickname} is now the host.`,
        tone: 'info',
      });
    }

    io.to(code).emit('roomUpdate', {
      hostId: room.hostId,
      players: getPublicPlayers(room),
      rounds: room.configuredRounds,
    });

    if (room.state === 'playing') {
      if (room.players.length < 2) {
        endGame(room, `${leavingPlayer.nickname} left. Not enough players to continue.`);
        return;
      }

      if (socket.id === room.currentDrawerId) {
        endRound(room, `${leavingPlayer.nickname} left! Skipping their turn.`);
        return;
      }

      io.to(code).emit('systemMessage', {
        text: `${leavingPlayer.nickname} left the game.`,
        tone: 'warn',
      });

      const remainingGuessers = room.players.length - 1;
      if (remainingGuessers > 0 && room.guessedIds.size >= remainingGuessers) {
        endRound(room, 'All remaining players guessed the word!');
      }
    } else if (room.state === 'intermission') {
      if (room.players.length < 2) {
        endGame(room, `${leavingPlayer.nickname} left. Not enough players to continue.`);
      } else {
        io.to(code).emit('systemMessage', {
          text: `${leavingPlayer.nickname} left the game.`,
          tone: 'warn',
        });
      }
    }
  }

  io.on('connection', (socket) => {
    socket.on('createRoom', (payload: { nickname?: string }, callback?: (res: any) => void) => {
      if (socket.data.roomCode) {
        removePlayerFromRoom(socket);
      }

      const cleanName = sanitizeNickname(payload?.nickname);
      if (!cleanName) {
        return callback?.({ error: 'Please enter a nickname to create a room.' });
      }

      const code = generateRoomCode();
      const player: RoomPlayer = {
        id: socket.id,
        nickname: cleanName,
        color: PLAYER_COLORS[0],
        score: 0,
      };

      const room: RoomState = {
        code,
        hostId: socket.id,
        state: 'lobby',
        players: [player],
        configuredRounds: MIN_PLAYERS,
        turnQueue: [],
        currentRound: 0,
        totalRounds: 0,
        currentDrawerId: null,
        currentWord: null,
        usedWords: new Set(),
        timeLeft: ROUND_DURATION,
        roundStartedAt: 0,
        timerInterval: null,
        intermissionTimeout: null,
        guessedIds: new Set(),
        guessOrder: 0,
        lastGuesserPoints: 999,
        strokes: [],
      };

      rooms.set(code, room);
      socket.join(code);
      socket.data.roomCode = code;

      callback?.({
        success: true,
        code,
        playerId: socket.id,
        hostId: room.hostId,
        players: getPublicPlayers(room),
        rounds: room.configuredRounds,
      });
    });

    socket.on(
      'joinRoom',
      (payload: { code?: string; nickname?: string }, callback?: (res: any) => void) => {
        if (socket.data.roomCode) {
          removePlayerFromRoom(socket);
        }

        const cleanCode = String(payload?.code ?? '')
          .trim()
          .toUpperCase()
          .replace(/[^A-Z0-9]/g, '');
        const cleanName = sanitizeNickname(payload?.nickname);

        if (cleanCode.length !== 4) {
          return callback?.({ error: 'Enter a valid 4-character room code.' });
        }
        if (!cleanName) {
          return callback?.({ error: 'Please enter a nickname.' });
        }

        const room = rooms.get(cleanCode);
        if (!room) {
          return callback?.({ error: 'Room not found. Double-check the code.' });
        }
        if (room.state !== 'lobby') {
          return callback?.({ error: 'This game has already started.' });
        }
        if (room.players.length >= MAX_PLAYERS) {
          return callback?.({ error: 'Room is full (maximum 6 players).' });
        }

        const nameTaken = room.players.some(
          (p) => p.nickname.toLowerCase() === cleanName.toLowerCase()
        );
        if (nameTaken) {
          return callback?.({ error: 'That nickname is already taken in this room.' });
        }

        room.players.push({
          id: socket.id,
          nickname: cleanName,
          color: pickAvailableColor(room),
          score: 0,
        });

        socket.join(cleanCode);
        socket.data.roomCode = cleanCode;

        const players = getPublicPlayers(room);
        io.to(cleanCode).emit('roomUpdate', {
          hostId: room.hostId,
          players,
          rounds: room.configuredRounds,
        });

        callback?.({
          success: true,
          code: cleanCode,
          playerId: socket.id,
          hostId: room.hostId,
          players,
          rounds: room.configuredRounds,
        });
      }
    );

    socket.on('setRounds', (payload: { rounds?: number }) => {
      const room = rooms.get(socket.data.roomCode);
      if (!room || room.hostId !== socket.id || room.state !== 'lobby') return;
      const parsed = Math.round(Number(payload?.rounds));
      if (!Number.isFinite(parsed)) return;
      room.configuredRounds = Math.max(1, Math.min(24, parsed));
      io.to(room.code).emit('roomUpdate', {
        hostId: room.hostId,
        players: getPublicPlayers(room),
        rounds: room.configuredRounds,
      });
    });

    socket.on('startGame', (payload: { rounds?: number } | null, callback?: (res: any) => void) => {
      const room = rooms.get(socket.data.roomCode);
      if (!room) return callback?.({ error: 'Room not found.' });
      if (room.hostId !== socket.id) {
        return callback?.({ error: 'Only the host can start the game.' });
      }
      if (room.state !== 'lobby') {
        return callback?.({ error: 'Game is already in progress.' });
      }
      if (room.players.length < MIN_PLAYERS || room.players.length > MAX_PLAYERS) {
        return callback?.({
          error: `Need ${MIN_PLAYERS} to ${MAX_PLAYERS} players to start.`,
        });
      }

      if (payload && typeof payload === 'object' && payload.rounds !== undefined) {
        const parsed = Math.round(Number(payload.rounds));
        if (Number.isFinite(parsed)) {
          room.configuredRounds = Math.max(1, Math.min(24, parsed));
        }
      }

      for (const p of room.players) {
        p.score = 0;
      }
      room.usedWords.clear();
      room.turnQueue = Array.from({ length: room.configuredRounds }, (_, idx) => {
        return room.players[idx % room.players.length].id;
      });
      room.currentRound = 0;
      room.totalRounds = room.configuredRounds;

      callback?.({ success: true });
      startNextRound(room);
    });

    socket.on('draw', (payload: DrawEventPayload) => {
      const room = rooms.get(socket.data.roomCode);
      if (!room || room.state !== 'playing') return;
      if (socket.id !== room.currentDrawerId) return;
      if (!payload || typeof payload !== 'object') return;

      if (payload.type === 'start') {
        if (room.strokes.length >= 400) return;
        const color = ALLOWED_BRUSH_COLORS.has(payload.color) ? payload.color : '#1E293B';
        const size = Math.max(2, Math.min(28, Number(payload.size) || 8));
        const x = clampCoord(payload.x);
        const y = clampCoord(payload.y);

        const stroke: DrawStroke = {
          color,
          size,
          points: [{ x, y }],
        };
        room.strokes.push(stroke);
        socket.to(room.code).emit('drawBroadcast', { type: 'start', x, y, color, size });
      } else if (payload.type === 'move') {
        const currentStroke = room.strokes[room.strokes.length - 1];
        if (!currentStroke || currentStroke.points.length >= 2000) return;
        const x = clampCoord(payload.x);
        const y = clampCoord(payload.y);
        currentStroke.points.push({ x, y });
        socket.to(room.code).emit('drawBroadcast', { type: 'move', x, y });
      } else if (payload.type === 'batch' && Array.isArray(payload.points)) {
        const cleanPoints = payload.points
          .slice(0, 60)
          .map((pt) => ({ x: clampCoord(pt?.x), y: clampCoord(pt?.y) }));
        if (cleanPoints.length === 0) return;

        let currentStroke = room.strokes[room.strokes.length - 1];
        if (!currentStroke) {
          const color = payload.color && ALLOWED_BRUSH_COLORS.has(payload.color) ? payload.color : '#1E293B';
          const size = Math.max(2, Math.min(28, Number(payload.size) || 8));
          currentStroke = { color, size, points: [] };
          room.strokes.push(currentStroke);
        }
        for (const pt of cleanPoints) {
          if (currentStroke.points.length >= 2000) break;
          currentStroke.points.push(pt);
        }
        socket.to(room.code).emit('drawBroadcast', {
          type: 'batch',
          points: cleanPoints,
          color: currentStroke.color,
          size: currentStroke.size,
        });
      } else if (payload.type === 'end') {
        socket.to(room.code).emit('drawBroadcast', { type: 'end' });
      } else if (payload.type === 'clear') {
        room.strokes = [];
        io.to(room.code).emit('canvasSync', { strokes: room.strokes });
      } else if (payload.type === 'undo') {
        room.strokes.pop();
        io.to(room.code).emit('canvasSync', { strokes: room.strokes });
      }
    });

    socket.on('requestCanvasSync', () => {
      const room = rooms.get(socket.data.roomCode);
      if (!room || room.state !== 'playing') return;
      socket.emit('canvasSync', { strokes: room.strokes });
    });

    socket.on('guess', (payload: { text?: string }) => {
      const room = rooms.get(socket.data.roomCode);
      if (!room) return;

      const player = room.players.find((p) => p.id === socket.id);
      if (!player) return;

      const raw = String(payload?.text ?? '').trim().slice(0, 80);
      if (!raw) return;

      if (room.state !== 'playing') {
        io.to(room.code).emit('chatMessage', {
          senderId: player.id,
          nickname: player.nickname,
          color: player.color,
          text: raw,
        });
        return;
      }

      if (socket.id === room.currentDrawerId) {
        return;
      }

      const normalizedGuess = normalizeText(raw);
      const normalizedTarget = normalizeText(room.currentWord);

      if (room.guessedIds.has(socket.id)) {
        if (normalizedTarget && normalizedGuess.includes(normalizedTarget)) {
          socket.emit('systemMessage', {
            text: 'You already guessed it! Avoid typing the word in chat.',
            tone: 'warn',
          });
          return;
        }
        io.to(room.code).emit('chatMessage', {
          senderId: player.id,
          nickname: player.nickname,
          color: player.color,
          text: raw,
          alreadyGuessed: true,
        });
        return;
      }

      if (normalizedGuess === normalizedTarget) {
        room.guessedIds.add(socket.id);
        room.guessOrder += 1;

        const totalMs = ROUND_DURATION * 1000;
        const elapsedMs = Math.max(0, Date.now() - room.roundStartedAt);
        const remainingMs = Math.max(0, totalMs - elapsedMs);
        const timeRatio = remainingMs / totalMs;

        // Faster correct guesses award up to 300 pts; slower guesses near 0s award down to 50 pts
        const rawGuesserPoints = Math.round(50 + timeRatio * 250);
        const guesserPoints =
          room.guessOrder === 1
            ? rawGuesserPoints
            : Math.max(25, Math.min(rawGuesserPoints, room.lastGuesserPoints - 1));
        room.lastGuesserPoints = guesserPoints;

        const drawerPoints = Math.round(20 + timeRatio * 40);

        player.score += guesserPoints;
        const drawer = room.players.find((p) => p.id === room.currentDrawerId);
        if (drawer) {
          drawer.score += drawerPoints;
        }

        io.to(room.code).emit('correctGuess', {
          playerId: player.id,
          nickname: player.nickname,
          points: guesserPoints,
          drawerPoints,
          players: getPublicPlayers(room),
        });

        socket.emit('guessConfirmed', {
          word: room.currentWord,
          points: guesserPoints,
        });

        const totalGuessers = Math.max(1, room.players.length - 1);
        if (room.guessedIds.size >= totalGuessers) {
          // Brief pause if time remains so players see the points awarded before revealing the word
          if (room.timeLeft > 2) {
            clearRoomTimers(room);
            room.intermissionTimeout = setTimeout(() => {
              endRound(room, 'Everyone guessed the word!');
            }, 1500);
          } else {
            endRound(room, 'Everyone guessed the word!');
          }
        }
      } else {
        const proximity = isNearOrRelatedGuess(normalizedGuess, normalizedTarget);
        if (proximity === 'typo') {
          socket.emit('systemMessage', {
            text: `Almost there! "${raw}" is super close!`,
            tone: 'close',
          });
        } else if (proximity === 'related') {
          io.to(room.code).emit('chatMessage', {
            senderId: player.id,
            nickname: player.nickname,
            color: player.color,
            text: raw,
          });
          socket.emit('systemMessage', {
            text: `Almost there! "${raw}" is related to the answer!`,
            tone: 'close',
          });
        } else {
          io.to(room.code).emit('chatMessage', {
            senderId: player.id,
            nickname: player.nickname,
            color: player.color,
            text: raw,
          });
          socket.emit('systemMessage', {
            text: `Not there yet! "${raw}" isn't close to the answer.`,
            tone: 'far',
          });
        }
      }
    });

    socket.on('playAgain', () => {
      const room = rooms.get(socket.data.roomCode);
      if (!room || room.hostId !== socket.id) return;

      clearRoomTimers(room);
      room.state = 'lobby';
      room.currentDrawerId = null;
      room.currentWord = null;
      room.turnQueue = [];
      room.guessedIds = new Set();
      room.strokes = [];
      for (const p of room.players) {
        p.score = 0;
      }

      io.to(room.code).emit('backToLobby', {
        hostId: room.hostId,
        players: getPublicPlayers(room),
        rounds: room.configuredRounds,
      });
    });

    socket.on('leaveRoom', () => {
      removePlayerFromRoom(socket);
    });

    socket.on('disconnect', () => {
      removePlayerFromRoom(socket);
    });
  });

  httpServer.on('clientError', (err, socket) => {
    if ((err as NodeJS.ErrnoException)?.code === 'ECONNRESET' || !socket.writable) {
      return;
    }
    socket.end('HTTP/1.1 400 Bad Request\r\n\r\n');
  });

  if (process.env.NODE_ENV !== 'production') {
    let viteMiddleware: ((req: express.Request, res: express.Response, next: express.NextFunction) => void) | null = null;
    const viteReady = (async () => {
      const { createServer: createViteServer } = await import('vite');
      const vite = await createViteServer({
        server: {
          middlewareMode: true,
          allowedHosts: true,
          hmr: false,
          ws: false,
        },
        appType: 'spa',
      });
      viteMiddleware = vite.middlewares;
    })();

    app.use((req, res, next) => {
      if (viteMiddleware) {
        return viteMiddleware(req, res, next);
      }
      viteReady
        .then(() => {
          if (viteMiddleware) {
            viteMiddleware(req, res, next);
          } else {
            next();
          }
        })
        .catch(next);
    });

    httpServer.listen(PORT, '0.0.0.0', () => {
      console.log(`Pictionary server listening on http://0.0.0.0:${PORT}`);
    });
    await viteReady;
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });

    httpServer.listen(PORT, '0.0.0.0', () => {
      console.log(`Pictionary server listening on http://0.0.0.0:${PORT}`);
    });
  }
}

process.on('unhandledRejection', (reason) => {
  console.error('Unhandled rejection:', reason);
});

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
