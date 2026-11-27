import React from 'react';
import { Trophy, RotateCw, LogOut } from 'lucide-react';
import type { LeaderboardEntry } from '../types/game';

interface LeaderboardViewProps {
  reason: string;
  leaderboard: LeaderboardEntry[];
  playerId: string;
  hostId: string;
  onPlayAgain: () => void;
  onLeaveRoom: () => void;
}

export const LeaderboardView: React.FC<LeaderboardViewProps> = ({
  reason,
  leaderboard,
  playerId,
  hostId,
  onPlayAgain,
  onLeaveRoom,
}) => {
  const isHost = playerId === hostId;
  const winner = leaderboard[0];

  return (
    <div className="min-h-dvh bg-[#FFFDF5] flex flex-col px-4 py-6 sm:px-6 sm:py-10">
      <div className="w-full max-w-lg mx-auto my-auto bg-white rounded-3xl border-2 border-slate-900/10 shadow-[0_14px_34px_rgba(15,23,42,0.08)] p-6 sm:p-8 text-center space-y-6">
        <div className="space-y-2">
          <div className="w-16 h-16 mx-auto rounded-2xl bg-[#FEF3C7] border-2 border-[#F59E0B] flex items-center justify-center text-amber-600">
            <Trophy className="w-8 h-8" />
          </div>
          <h1 className="font-display text-3xl sm:text-4xl font-bold text-slate-900">
            {winner ? `${winner.nickname} Wins!` : 'Game Over'}
          </h1>
          <p className="text-sm font-semibold text-slate-500">{reason}</p>
        </div>

        {/* Standings */}
        <div className="space-y-2.5 text-left">
          {leaderboard.map((entry) => {
            const isSelf = entry.id === playerId;
            const rankStyle =
              entry.rank === 1
                ? 'bg-[#FEF9C3] border-[#FACC15]'
                : entry.rank === 2
                ? 'bg-slate-100 border-slate-300'
                : entry.rank === 3
                ? 'bg-orange-50 border-orange-200'
                : 'bg-white border-slate-200';

            return (
              <div
                key={entry.id}
                className={`px-4 py-3 rounded-2xl border-2 flex items-center justify-between gap-3 ${rankStyle}`}
              >
                <div className="flex items-center gap-3 min-w-0">
                  <span className="font-mono-num text-sm font-bold text-slate-500 w-6 text-center shrink-0">
                    #{entry.rank}
                  </span>
                  <div
                    className="w-9 h-9 rounded-xl text-white font-display font-bold text-sm flex items-center justify-center shrink-0"
                    style={{ backgroundColor: entry.color }}
                  >
                    {entry.nickname.charAt(0).toUpperCase()}
                  </div>
                  <span className="font-bold text-slate-900 truncate">
                    {entry.nickname}
                    {isSelf ? ' (You)' : ''}
                  </span>
                </div>

                <span className="font-mono-num text-base font-bold text-slate-900 shrink-0">
                  {entry.score} pts
                </span>
              </div>
            );
          })}
        </div>

        <div className="space-y-3 pt-2">
          {isHost ? (
            <button
              type="button"
              onClick={onPlayAgain}
              className="w-full min-h-[52px] px-6 py-3.5 rounded-2xl bg-[#10B981] hover:bg-[#059669] active:translate-y-0.5 text-white font-display text-lg font-semibold shadow-[0_4px_0_#047857] transition-all flex items-center justify-center gap-2 cursor-pointer whitespace-nowrap"
            >
              <RotateCw className="w-5 h-5" />
              <span>Play Again</span>
            </button>
          ) : (
            <div className="min-h-[48px] px-4 py-3 rounded-2xl bg-slate-100 text-slate-600 text-sm font-semibold flex items-center justify-center">
              Waiting for the host to start another game...
            </div>
          )}

          <button
            type="button"
            onClick={onLeaveRoom}
            className="w-full min-h-[46px] px-5 py-2.5 rounded-2xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 font-semibold text-sm flex items-center justify-center gap-2 cursor-pointer whitespace-nowrap"
          >
            <LogOut className="w-4 h-4" />
            <span>Back to Home</span>
          </button>
        </div>
      </div>
    </div>
  );
};
