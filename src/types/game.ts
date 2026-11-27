export type GamePhase = 'home' | 'lobby' | 'playing' | 'intermission' | 'ended';

export interface PublicPlayer {
  id: string;
  nickname: string;
  color: string;
  score: number;
  isHost: boolean;
  isDrawer: boolean;
  hasGuessed: boolean;
}

export interface StrokePoint {
  x: number;
  y: number;
}

export interface DrawStroke {
  color: string;
  size: number;
  points: StrokePoint[];
}

export type DrawEventPayload =
  | { type: 'start'; x: number; y: number; color: string; size: number }
  | { type: 'move'; x: number; y: number }
  | { type: 'batch'; points: StrokePoint[]; color?: string; size?: number }
  | { type: 'end' }
  | { type: 'undo' }
  | { type: 'clear' };

export interface ChatEntry {
  id: string;
  kind: 'chat' | 'system' | 'correct';
  senderId?: string;
  nickname?: string;
  color?: string;
  text: string;
  tone?: 'info' | 'highlight' | 'warn' | 'close' | 'far';
  points?: number;
  drawerPoints?: number;
  alreadyGuessed?: boolean;
}

export interface LeaderboardEntry {
  rank: number;
  id: string;
  nickname: string;
  color: string;
  score: number;
}

export interface RoundStartPayload {
  round: number;
  totalRounds: number;
  drawerId: string;
  drawerNickname: string;
  isDrawer: boolean;
  word: string | null;
  maskedWord: string;
  wordLength: number;
  timeLeft: number;
  players: PublicPlayer[];
}

export interface RoundEndPayload {
  reason: string;
  word: string;
  players: PublicPlayer[];
}

export interface GameOverPayload {
  reason: string;
  leaderboard: LeaderboardEntry[];
  hostId: string;
}
