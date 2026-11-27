import React, { useEffect, useRef, useState } from 'react';
import { Check, Clock, LogOut, Pencil, Send, Volume2, VolumeX } from 'lucide-react';
import { MemoizedDrawingCanvas, type DrawingCanvasHandle } from './DrawingCanvas';
import type { ChatEntry, DrawEventPayload, PublicPlayer } from '../types/game';

const EMPTY_PLAYERS: PublicPlayer[] = [];

interface GameViewProps {
  canvasRef: React.RefObject<DrawingCanvasHandle | null>;
  round: number;
  totalRounds: number;
  timeLeft: number;
  isDrawer: boolean;
  drawerNickname: string;
  wordDisplay: string;
  wordLength: number;
  hasGuessed: boolean;
  players: PublicPlayer[];
  playerId: string;
  messages: ChatEntry[];
  intermission: { reason: string; word: string } | null;
  muted: boolean;
  isPolling?: boolean;
  onToggleMute: () => void;
  onEmitDraw: (payload: DrawEventPayload) => void;
  onSubmitGuess: (text: string) => void;
  onLeaveRoom: () => void;
}

export const GameView: React.FC<GameViewProps> = ({
  canvasRef,
  round,
  totalRounds,
  timeLeft,
  isDrawer,
  drawerNickname,
  wordDisplay,
  wordLength,
  hasGuessed,
  players,
  playerId,
  messages,
  intermission,
  muted,
  isPolling = false,
  onToggleMute,
  onEmitDraw,
  onSubmitGuess,
  onLeaveRoom,
}) => {
  const [guessText, setGuessText] = useState('');
  const chatListRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const el = chatListRef.current;
    if (el) {
      el.scrollTop = el.scrollHeight;
    }
  }, [messages]);

  const handleSend = (e: React.FormEvent) => {
    e.preventDefault();
    const clean = guessText.trim();
    if (!clean) return;
    onSubmitGuess(clean);
    setGuessText('');
  };

  const isUrgent = timeLeft <= 10 && !intermission;
  const selfPlayer = players.find((p) => p.id === playerId);
  const myScore = selfPlayer?.score ?? 0;

  return (
    <div className="min-h-dvh lg:h-dvh bg-[#FFFDF5] flex flex-col px-3 py-2.5 sm:px-6 sm:py-4 overflow-y-auto lg:overflow-hidden">
      <div className="w-full max-w-6xl mx-auto flex flex-col gap-2.5 sm:gap-3.5 flex-1 min-h-0">
        {/* Top Compact HUD + Full Word Prompt */}
        <header className="bg-white rounded-2xl border border-slate-200 px-3 py-2 sm:px-4 sm:py-2.5 flex flex-col gap-2 shrink-0 shadow-xs">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2.5 shrink-0">
              <span className="font-mono-num text-xs sm:text-sm font-bold text-slate-700 whitespace-nowrap">
                Round {round}/{totalRounds}
              </span>
              <span aria-hidden="true" className="text-slate-300">·</span>
              <span className="font-mono-num text-xs sm:text-sm font-bold text-[#2563EB] whitespace-nowrap">
                {myScore} pts
              </span>
            </div>

            {/* Right Timer + Sound + Leave */}
            <div className="flex items-center gap-1.5 shrink-0">
              <div
                className={`min-h-[36px] px-2.5 py-1 rounded-xl font-mono-num text-sm font-bold flex items-center gap-1.5 whitespace-nowrap ${
                  isUrgent
                    ? 'bg-rose-100 text-rose-700 animate-pulse'
                    : 'bg-emerald-50 text-emerald-800'
                }`}
              >
                <Clock className="w-4 h-4 shrink-0" />
                <span>{timeLeft}s</span>
              </div>

              <button
                type="button"
                onClick={onToggleMute}
                aria-label={muted ? 'Unmute sounds' : 'Mute sounds'}
                title={muted ? 'Unmute sounds' : 'Mute sounds'}
                className="min-h-[36px] min-w-[36px] rounded-xl border border-slate-200 bg-slate-50 hover:bg-slate-100 text-slate-600 flex items-center justify-center cursor-pointer"
              >
                {muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
              </button>

              <button
                type="button"
                onClick={onLeaveRoom}
                aria-label="Leave room"
                title="Leave room"
                className="min-h-[36px] min-w-[36px] rounded-xl border border-slate-200 bg-slate-50 hover:bg-slate-100 text-slate-600 flex items-center justify-center cursor-pointer"
              >
                <LogOut className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Dedicated Full-Width Word Bar (never truncates) */}
          <div
            className={`w-full rounded-xl px-3 py-2 flex flex-wrap items-center justify-center gap-2 text-center ${
              isDrawer
                ? 'bg-rose-50 border border-rose-200'
                : hasGuessed
                ? 'bg-emerald-50 border border-emerald-200'
                : 'bg-amber-50 border border-amber-200'
            }`}
          >
            <span
              className={`text-xs font-bold uppercase px-2 py-0.5 rounded-md whitespace-nowrap shrink-0 ${
                isDrawer
                  ? 'bg-rose-200/80 text-rose-900'
                  : hasGuessed
                  ? 'bg-emerald-200/80 text-emerald-900'
                  : 'bg-amber-200/80 text-amber-900'
              }`}
            >
              {isDrawer ? 'Draw this word' : hasGuessed ? 'Solved' : 'Guess'}
            </span>
            <span
              className={`font-display text-lg sm:text-2xl font-bold text-slate-900 break-words ${
                isDrawer || hasGuessed ? 'tracking-wider' : 'tracking-[0.2em]'
              }`}
            >
              {wordDisplay}
            </span>
            {!isDrawer && !hasGuessed && wordLength > 0 && (
              <span className="font-mono-num text-xs font-semibold text-slate-500 shrink-0">
                ({wordLength} letters)
              </span>
            )}
          </div>
        </header>

        {/* Main Content Grid */}
        <div className="flex-1 min-h-0 flex flex-col lg:grid lg:grid-cols-12 gap-2.5 sm:gap-4">
          {/* Canvas Column */}
          <div className="lg:col-span-8 flex flex-col shrink-0 lg:min-h-0">
            <MemoizedDrawingCanvas
              ref={canvasRef}
              isDrawer={isDrawer}
              intermission={intermission}
              drawerNickname={drawerNickname}
              players={intermission ? players : EMPTY_PLAYERS}
              isPolling={isPolling}
              onEmitDraw={onEmitDraw}
            />
          </div>

          {/* Players + Chat Column */}
          <aside className="lg:col-span-4 flex-1 min-h-0 flex flex-col gap-2.5">
            {/* Scoreboard Strip (Horizontal scroll on mobile, compact grid on desktop) */}
            <div className="flex lg:grid lg:grid-cols-2 gap-1.5 overflow-x-auto pb-0.5 shrink-0">
              {players.map((p) => {
                const isSelf = p.id === playerId;
                return (
                  <div
                    key={p.id}
                    className={`px-2.5 py-2 rounded-xl border flex items-center justify-between gap-2 shrink-0 min-w-[132px] lg:min-w-0 ${
                      p.isDrawer
                        ? 'bg-rose-50 border-rose-300'
                        : p.hasGuessed
                        ? 'bg-emerald-50 border-emerald-300'
                        : 'bg-white border-slate-200'
                    }`}
                  >
                    <div className="flex items-center gap-1.5 min-w-0">
                      <span
                        className="w-2.5 h-2.5 rounded-full shrink-0"
                        style={{ backgroundColor: p.color }}
                      />
                      <span className="text-xs font-bold text-slate-900 truncate">
                        {p.nickname}
                        {isSelf ? ' (You)' : ''}
                      </span>
                    </div>

                    <div className="flex items-center gap-1 shrink-0">
                      {p.isDrawer && (
                        <Pencil className="w-3.5 h-3.5 text-rose-600" aria-label="Drawing" />
                      )}
                      {!p.isDrawer && p.hasGuessed && (
                        <Check className="w-3.5 h-3.5 text-emerald-600" aria-label="Guessed" />
                      )}
                      <span className="font-mono-num text-xs font-bold text-slate-700 whitespace-nowrap">
                        {p.score} pts
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Live Chat & Guess Panel */}
            <div className="flex-1 min-h-[140px] bg-white rounded-2xl border border-slate-200 shadow-xs flex flex-col overflow-hidden">
              <div ref={chatListRef} className="flex-1 overflow-y-auto px-3 py-2.5 space-y-1.5 text-sm">
                {messages.length === 0 && (
                  <p className="text-xs text-slate-400 text-center py-4">
                    {isDrawer
                      ? 'Sketch the secret word! Players will guess here.'
                      : 'Type your guess below. Faster answers earn more points!'}
                  </p>
                )}

                {messages.map((m) => {
                  if (m.kind === 'correct') {
                    return (
                      <div
                        key={m.id}
                        className="px-2.5 py-1.5 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-900 text-xs font-bold"
                      >
                        {m.text}
                      </div>
                    );
                  }
                  if (m.kind === 'system') {
                    const toneClass =
                      m.tone === 'warn'
                        ? 'bg-rose-50 text-rose-800 border-rose-200'
                        : m.tone === 'highlight'
                        ? 'bg-amber-50 text-amber-900 border-amber-200'
                        : m.tone === 'close'
                        ? 'bg-blue-50 text-blue-800 border-blue-200'
                        : m.tone === 'far'
                        ? 'bg-orange-50 text-orange-900 border-orange-200'
                        : 'bg-slate-100 text-slate-700 border-slate-200';
                    return (
                      <div
                        key={m.id}
                        className={`px-2.5 py-1.5 rounded-lg border text-xs font-semibold ${toneClass}`}
                      >
                        {m.text}
                      </div>
                    );
                  }
                  return (
                    <div key={m.id} className="leading-snug break-words text-slate-800">
                      <span
                        className="font-bold mr-1.5"
                        style={{ color: m.color || '#1E293B' }}
                      >
                        {m.nickname}:
                      </span>
                      <span>{m.text}</span>
                    </div>
                  );
                })}
              </div>

              {/* Guess Input Form */}
              <form
                onSubmit={handleSend}
                className="p-2 border-t border-slate-200 bg-slate-50 flex items-center gap-2 shrink-0"
              >
                <input
                  type="text"
                  maxLength={80}
                  value={guessText}
                  onChange={(e) => setGuessText(e.target.value)}
                  disabled={isDrawer}
                  placeholder={
                    isDrawer
                      ? 'You are drawing this round'
                      : hasGuessed
                      ? 'Solved! Chat without spoiling...'
                      : 'Type your guess...'
                  }
                  autoComplete="off"
                  className="flex-1 min-h-[44px] px-3 py-2 rounded-xl border border-slate-200 bg-white text-sm font-semibold text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-[#2563EB] disabled:bg-slate-100 disabled:text-slate-500"
                />
                <button
                  type="submit"
                  disabled={isDrawer || !guessText.trim()}
                  aria-label="Send guess"
                  className="min-h-[44px] px-4 rounded-xl bg-[#2563EB] hover:bg-[#1D4ED8] text-white font-semibold text-sm flex items-center gap-1.5 disabled:opacity-45 cursor-pointer whitespace-nowrap shrink-0 transition-colors"
                >
                  <Send className="w-4 h-4" />
                  <span className="hidden sm:inline">Send</span>
                </button>
              </form>
            </div>
          </aside>
        </div>
      </div>
    </div>
  );
};
