export type Role = 'ADMIN' | 'JUDGE' | 'DISPLAY';
export type House = 'A' | 'B' | 'C' | 'D';
export type TeamStatus = 'ACTIVE' | 'ELIMINATED' | 'FINALIST';
export type AgendaStatus = 'HIDDEN' | 'PARTIAL' | 'COMPLETE' | 'FAILED';
export type EventType = 'RAVEN' | 'CRISIS' | 'POWER';
export type DisplayMode = 'LEADERBOARD' | 'EVENT' | 'HOUSE_VIEW' | 'FINAL_ROUND' | 'CRISIS';
export type GamePhase = 'SETUP' | 'ROUND_1' | 'ROUND_2' | 'FINAL' | 'ENDED';

export interface User {
  id: string;
  name: string;
  email: string;
  role: Role;
}

export interface Team {
  id: string;
  name: string;
  house: House;
  dynastySymbol: string;
  influence: number;
  status: TeamStatus;
  agendaStatus: AgendaStatus;
  hiddenAgenda?: string;
  totalScore?: number;
  avgScore?: number;
  submissionCount?: number;
  createdAt: string;
  updatedAt: string;
}

export interface ScoreEntry {
  id: string;
  teamId: string;
  judgeId: string;
  round: number;
  strategy: number;
  argument: number;
  adaptability: number;
  presence: number;
  agendaScore: number;
  submitted: boolean;
  createdAt: string;
  updatedAt: string;
  team?: Team;
  judge?: { id: string; name: string };
}

export interface GameEvent {
  id: string;
  type: EventType;
  message: string;
  active: boolean;
  round: number;
  createdAt: string;
  targets: { team: Team }[];
}

export interface GameState {
  id: string;
  currentRound: number;
  currentHouse: House | null;
  displayMode: DisplayMode;
  eventActive: boolean;
  gamePhase: GamePhase;
  updatedAt: string;
}

export interface LeaderboardEntry {
  id: string;
  name: string;
  house: House;
  dynastySymbol: string;
  status: TeamStatus;
  influence: number;
  avgScore: number;
  submissionCount: number;
}

export interface AuthState {
  token: string | null;
  user: User | null;
  isAuthenticated: boolean;
}

// Socket event payloads
export interface SocketEvents {
  'sync:state': { gameState: GameState; leaderboard: LeaderboardEntry[] };
  'leaderboard:updated': LeaderboardEntry[];
  'event:triggered': { event: GameEvent; displayMode: DisplayMode };
  'event:dismissed': { gameState: GameState };
  'gamestate:updated': GameState;
  'round:changed': GameState;
  'display:mode_changed': { mode: DisplayMode };
  'team:updated': Team;
  'team:created': Team;
  'team:deleted': { id: string };
  'team:speaking': { teamId: string | null };
  'scores:updated': { score: ScoreEntry; judgeId: string };
  'announcement': { message: string };
}

export const HOUSE_COLORS: Record<House, string> = {
  A: '#C8A96A',
  B: '#3A6B5D',
  C: '#8B1E2D',
  D: '#4A6B8B',
};

export const HOUSE_NAMES: Record<House, string> = {
  A: 'House Aurum',
  B: 'House Bastion',
  C: 'House Crimson',
  D: 'House Dusk',
};

export const EVENT_ICONS: Record<EventType, string> = {
  RAVEN: 'mail',
  CRISIS: 'warning',
  POWER: 'bolt',
};

export const EVENT_LABELS: Record<EventType, string> = {
  RAVEN: 'Royal Raven',
  CRISIS: 'Crisis Alert',
  POWER: 'Power Card',
};

export const PHASE_LABELS: Record<GamePhase, string> = {
  SETUP: 'Pre-Game Setup',
  ROUND_1: 'Round I — House Stage',
  ROUND_2: 'Round II — Alliance Wars',
  FINAL: 'The Final Reckoning',
  ENDED: 'Event Concluded',
};
