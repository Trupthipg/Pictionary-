import React from 'react';
import { Copy, Crown, Play, LogOut, Link as LinkIcon, Check, Minus, Plus } from 'lucide-react';
import type { PublicPlayer } from '../types/game';

interface LobbyViewProps {
  roomCode: string;
  playerId: string;
  hostId: string;
  players: PublicPlayer[];
  rounds: number;
  copiedType: 'code' | 'link' | null;
  onCopyCode: () => void;
  onCopyLink: () => void;
  onChangeRounds: (rounds: number) => void;
  onStartGame: () => void;
  onLeaveRoom: () => void;
}

export const LobbyView: React.FC<LobbyViewProps> = ({
  roomCode,
  playerId,
  hostId,
  players,
  rounds,
  copiedType,
  onCopyCode,
  onCopyLink,
  onChangeRounds,
  onStartGame,
  onLeaveRoom,
}) => {
  const isHost = playerId === hostId;
  const count = players.length;
  const canStart = count >= 2 && count <= 6;
  const emptySlots = Math.max(0, 6 - count);
  const basePlayerCount = Math.max(2, count);

  return (
    <div className="min-h-dvh bg-[#FFFDF5] flex flex-col px-4 py-5 sm:px-6 sm:py-8">
      <div className="w-full max-w-2xl mx-auto flex items-center justify-between mb-6">
        <span className="font-display text-2xl font-bold text-slate-900">Pictionary</span>
        <button
          type="button"
          onClick={onLeaveRoom}
          className="min-h-[44px] px-4 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-sm font-semibold flex items-center gap-2 cursor-pointer whitespace-nowrap shrink-0 transition-colors"
        >
          <LogOut className="w-4 h-4" />
          <span>Leave</span>
        </button>
      </div>

      <div className="w-full max-w-2xl mx-auto my-auto bg-white rounded-3xl border-2 border-slate-900/10 shadow-[0_14px_34px_rgba(15,23,42,0.08)] p-5 sm:p-8 space-y-6">
        {/* Room Code Header */}
        <div className="text-center space-y-3">
          <p className="text-xs font-bold uppercase tracking-wider text-slate-500">
            Share Room Code
          </p>

          <div className="flex flex-col sm:flex-row items-center justify-center gap-3">
            <button
              type="button"
              onClick={onCopyCode}
              className="min-h-[60px] px-6 py-3 rounded-2xl bg-[#FEF3C7] border-2 border-dashed border-[#F59E0B] hover:bg-[#FDE68A]/70 transition-colors flex items-center gap-4 cursor-pointer"
              title="Tap to copy room code"
            >
              <span className="font-mono-num text-3xl sm:text-4xl font-bold tracking-[0.25em] text-slate-900 pl-2">
                {roomCode}
              </span>
              <span className="inline-flex items-center gap-1.5 text-xs font-bold text-amber-900 bg-white/90 px-2.5 py-1.5 rounded-lg">
                {copiedType === 'code' ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-emerald-600" />
                    <span>Copied</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5" />
                    <span>Copy</span>
                  </>
                )}
              </span>
            </button>

            <button
              type="button"
              onClick={onCopyLink}
              className="min-h-[44px] px-4 py-2.5 rounded-xl border border-slate-200 bg-slate-50 hover:bg-slate-100 text-slate-700 text-sm font-semibold flex items-center gap-2 cursor-pointer whitespace-nowrap shrink-0 transition-colors"
            >
              {copiedType === 'link' ? (
                <>
                  <Check className="w-4 h-4 text-emerald-600" />
                  <span>Link Copied</span>
                </>
              ) : (
                <>
                  <LinkIcon className="w-4 h-4" />
                  <span>Copy Invite Link</span>
                </>
              )}
            </button>
          </div>

          <p className="text-sm font-semibold text-slate-600">
            {count < 2
              ? `${count} of 6 joined · Need ${2 - count} more player${2 - count === 1 ? '' : 's'} to start`
              : `${count} of 6 joined · Ready to play`}
          </p>
        </div>

        {/* Player Roster */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {players.map((p) => {
            const isSelf = p.id === playerId;
            return (
              <div
                key={p.id}
                className="min-h-[56px] px-4 py-3 rounded-2xl border border-slate-200 bg-slate-50/70 flex items-center justify-between gap-3"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div
                    className="w-9 h-9 rounded-xl text-white font-display font-bold text-base flex items-center justify-center shrink-0"
                    style={{ backgroundColor: p.color }}
                  >
                    {p.nickname.charAt(0).toUpperCase()}
                  </div>
                  <div className="min-w-0">
                    <p className="font-bold text-slate-900 truncate">
                      {p.nickname}
                      {isSelf ? ' (You)' : ''}
                    </p>
                  </div>
                </div>

                {p.isHost && (
                  <span className="inline-flex items-center gap-1 text-xs font-bold text-amber-700 shrink-0">
                    <Crown className="w-4 h-4 text-amber-500" />
                    <span>Host</span>
                  </span>
                )}
              </div>
            );
          })}

          {Array.from({ length: emptySlots }).map((_, idx) => {
            const slotNumber = count + idx + 1;
            const isRequired = slotNumber <= 2;
            return (
              <div
                key={`empty-${slotNumber}`}
                className="min-h-[56px] px-4 py-3 rounded-2xl border border-dashed border-slate-200 bg-white flex items-center justify-between text-sm text-slate-400 font-medium"
              >
                <span>Waiting for player {slotNumber}...</span>
                <span className="text-xs">
                  {isRequired ? 'Required' : 'Optional'}
                </span>
              </div>
            );
          })}
        </div>

        {/* Rounds Configuration */}
        <div className="border-t border-slate-100 pt-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <p className="text-sm font-bold text-slate-900">Number of Rounds</p>
            <p className="text-xs font-medium text-slate-500">
              {rounds === 1 ? '1 round total' : `${rounds} rounds total`} · 60s per round
            </p>
          </div>

          {isHost ? (
            <div className="flex items-center flex-wrap gap-2">
              <div className="inline-flex items-center gap-1 bg-slate-100 p-1 rounded-xl">
                <button
                  type="button"
                  onClick={() => onChangeRounds(Math.max(1, rounds - 1))}
                  disabled={rounds <= 1}
                  aria-label="Decrease rounds"
                  className="w-10 h-10 rounded-lg bg-white hover:bg-slate-50 border border-slate-200 text-slate-800 flex items-center justify-center disabled:opacity-40 cursor-pointer"
                >
                  <Minus className="w-4 h-4" />
                </button>
                <span className="font-mono-num w-10 text-center text-base font-bold text-slate-900">
                  {rounds}
                </span>
                <button
                  type="button"
                  onClick={() => onChangeRounds(Math.min(24, rounds + 1))}
                  disabled={rounds >= 24}
                  aria-label="Increase rounds"
                  className="w-10 h-10 rounded-lg bg-white hover:bg-slate-50 border border-slate-200 text-slate-800 flex items-center justify-center disabled:opacity-40 cursor-pointer"
                >
                  <Plus className="w-4 h-4" />
                </button>
              </div>

              <div className="flex items-center gap-1.5">
                {[1, 2, 3].map((mult) => {
                  const preset = Math.min(24, basePlayerCount * mult);
                  const active = rounds === preset;
                  return (
                    <button
                      key={mult}
                      type="button"
                      onClick={() => onChangeRounds(preset)}
                      className={`min-h-[40px] px-3 rounded-xl text-xs font-bold border transition-colors cursor-pointer whitespace-nowrap ${
                        active
                          ? 'bg-[#2563EB] border-[#2563EB] text-white'
                          : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
                      }`}
                    >
                      {mult}× each
                    </button>
                  );
                })}
              </div>
            </div>
          ) : (
            <span className="font-mono-num text-sm font-bold text-slate-800">
              {rounds} {rounds === 1 ? 'round' : 'rounds'}
            </span>
          )}
        </div>

        {/* Host Start Action */}
        <div className="pt-1">
          {isHost ? (
            <button
              type="button"
              onClick={onStartGame}
              disabled={!canStart}
              className="w-full min-h-[52px] px-6 py-3.5 rounded-2xl bg-[#10B981] hover:bg-[#059669] active:translate-y-0.5 text-white font-display text-lg font-semibold shadow-[0_4px_0_#047857] transition-all flex items-center justify-center gap-2.5 disabled:opacity-45 disabled:cursor-not-allowed cursor-pointer whitespace-nowrap"
            >
              <Play className="w-5 h-5 fill-current" />
              <span>
                {canStart ? `Start Game (${rounds} Rounds)` : `Waiting for ${2 - count} More Player${2 - count === 1 ? '' : 's'}`}
              </span>
            </button>
          ) : (
            <div className="min-h-[52px] px-4 py-3 rounded-2xl bg-slate-100 text-slate-600 font-semibold text-sm flex items-center justify-center text-center">
              Waiting for the host to start the game...
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
