import React, { useState } from 'react';
import { Pencil, Users, ArrowRight, Sparkles } from 'lucide-react';

interface HomeViewProps {
  initialRoomCode: string;
  onCreateRoom: (nickname: string) => void;
  onJoinRoom: (code: string, nickname: string) => void;
  isBusy: boolean;
}

export const HomeView: React.FC<HomeViewProps> = ({
  initialRoomCode,
  onCreateRoom,
  onJoinRoom,
  isBusy,
}) => {
  const [nickname, setNickname] = useState('');
  const [roomCode, setRoomCode] = useState(initialRoomCode);

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    onCreateRoom(nickname);
  };

  const handleJoin = (e: React.FormEvent) => {
    e.preventDefault();
    onJoinRoom(roomCode, nickname);
  };

  return (
    <div className="min-h-dvh bg-[#FFFDF5] flex flex-col justify-between px-4 py-6 sm:px-8 sm:py-10">
      <div className="w-full max-w-5xl mx-auto my-auto grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
        {/* Left Hero Column */}
        <div className="lg:col-span-6 space-y-5 text-center lg:text-left">
          <div className="inline-flex items-center gap-3">
            <div className="w-12 h-12 rounded-2xl bg-[#FF4D6D] text-white flex items-center justify-center shadow-[0_4px_0_#C81E45]">
              <Pencil className="w-6 h-6" strokeWidth={2.5} />
            </div>
            <span className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-slate-900">
              Pictionary
            </span>
          </div>

          <h1
            className="font-display text-4xl sm:text-5xl lg:text-6xl font-bold text-slate-900 leading-[1.08] tracking-tight"
            style={{ textWrap: 'balance' }}
          >
            Draw fast. Guess faster.
          </h1>

          <p className="text-base sm:text-lg text-slate-600 max-w-lg mx-auto lg:mx-0 leading-relaxed">
            Gather 2 to 6 friends, sketch wild clues on a shared live canvas, and race the 60-second clock to top the leaderboard.
          </p>

          <div className="pt-2 flex flex-wrap items-center justify-center lg:justify-start gap-x-4 gap-y-2 text-sm font-semibold text-slate-500">
            <span>2–6 Players</span>
            <span aria-hidden="true">·</span>
            <span>60s Rounds</span>
            <span aria-hidden="true">·</span>
            <span>50 Simple Objects</span>
            <span aria-hidden="true">·</span>
            <span>Live Sync</span>
          </div>
        </div>

        {/* Right Entry Card */}
        <div className="lg:col-span-6 w-full max-w-md mx-auto lg:max-w-none">
          <div className="bg-white rounded-3xl border-2 border-slate-900/10 shadow-[0_14px_34px_rgba(15,23,42,0.08)] p-6 sm:p-8 space-y-6">
            <div>
              <label
                htmlFor="nickname-input"
                className="block text-sm font-bold text-slate-800 mb-2"
              >
                Your Nickname
              </label>
              <input
                id="nickname-input"
                type="text"
                maxLength={16}
                value={nickname}
                onChange={(e) => setNickname(e.target.value)}
                placeholder="e.g. SunnyFox"
                autoComplete="off"
                className="w-full min-h-[48px] px-4 py-3 rounded-2xl border-2 border-slate-200 bg-slate-50 text-slate-900 font-semibold text-base placeholder:text-slate-400 focus:outline-none focus:border-[#2563EB] focus:bg-white transition-colors"
              />
            </div>

            <form onSubmit={handleCreate}>
              <button
                type="submit"
                disabled={isBusy}
                className="w-full min-h-[52px] px-5 py-3.5 rounded-2xl bg-[#FF4D6D] hover:bg-[#F43F5E] active:translate-y-0.5 text-white font-display text-lg font-semibold shadow-[0_4px_0_#C81E45] transition-all flex items-center justify-center gap-2.5 disabled:opacity-60 cursor-pointer whitespace-nowrap"
              >
                <Sparkles className="w-5 h-5 shrink-0" />
                <span>Create New Room</span>
              </button>
            </form>

            <div className="relative flex items-center py-1">
              <div className="flex-grow border-t border-slate-200" />
              <span className="mx-3 text-xs font-bold text-slate-400 tracking-wide">
                or join with a code
              </span>
              <div className="flex-grow border-t border-slate-200" />
            </div>

            <form onSubmit={handleJoin} className="flex flex-col sm:flex-row gap-3">
              <input
                id="room-code-input"
                type="text"
                maxLength={4}
                value={roomCode}
                onChange={(e) =>
                  setRoomCode(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, ''))
                }
                placeholder="CODE"
                aria-label="Room code"
                autoComplete="off"
                className="sm:w-32 min-h-[48px] px-3 py-3 rounded-2xl border-2 border-slate-200 bg-slate-50 text-slate-900 font-mono-num text-center text-lg font-bold tracking-[0.22em] uppercase placeholder:text-slate-400 placeholder:tracking-normal focus:outline-none focus:border-[#2563EB] focus:bg-white transition-colors"
              />
              <button
                type="submit"
                disabled={isBusy}
                className="flex-1 min-h-[48px] px-5 py-3 rounded-2xl bg-[#2563EB] hover:bg-[#1D4ED8] active:translate-y-0.5 text-white font-display text-lg font-semibold shadow-[0_4px_0_#1E40AF] transition-all flex items-center justify-center gap-2 disabled:opacity-60 cursor-pointer whitespace-nowrap"
              >
                <Users className="w-5 h-5 shrink-0" />
                <span>Join Room</span>
                <ArrowRight className="w-4 h-4 shrink-0" />
              </button>
            </form>
          </div>
        </div>
      </div>

      <footer className="text-center text-xs font-medium text-slate-400 pt-6">
        Share the 4-character room code with friends on phone or desktop to play together.
      </footer>
    </div>
  );
};
