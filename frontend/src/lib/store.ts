import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { User, LeaderboardEntry, GameState, GameEvent, Team } from '../types';

type GameStateUpdater = GameState | ((prev: GameState | null) => GameState | null);

interface GameStore {
  token: string | null;
  user: User | null;
  setAuth: (token: string, user: User) => void;
  clearAuth: () => void;

  leaderboard: LeaderboardEntry[];
  gameState: GameState | null;
  activeEvent: GameEvent | null;
  speakingTeamId: string | null;
  teams: Team[];
  isConnected: boolean;

  setLeaderboard: (lb: LeaderboardEntry[]) => void;
  setGameState: (stateOrUpdater: GameStateUpdater) => void;
  setActiveEvent: (event: GameEvent | null) => void;
  setSpeakingTeam: (id: string | null) => void;
  setTeams: (teams: Team[]) => void;
  updateTeam: (team: Team) => void;
  setConnected: (v: boolean) => void;
}

export const useGameStore = create<GameStore>()(
  persist(
    (set, get) => ({
      token: null,
      user: null,

      setAuth: (token, user) => {
        if (typeof window !== 'undefined') {
          localStorage.setItem('dwcs_token', token);
        }
        set({ token, user });
      },

      clearAuth: () => {
        if (typeof window !== 'undefined') {
          localStorage.removeItem('dwcs_token');
          localStorage.removeItem('dwcs-store');
          // Lazy import to avoid circular dep
          import('./socket').then(({ destroySocket }) => destroySocket());
        }
        set({ token: null, user: null, gameState: null, activeEvent: null });
      },

      leaderboard: [],
      gameState: null,
      activeEvent: null,
      speakingTeamId: null,
      teams: [],
      isConnected: false,

      setLeaderboard: (leaderboard) => set({ leaderboard }),

      setGameState: (stateOrUpdater) => {
        if (typeof stateOrUpdater === 'function') {
          set({ gameState: stateOrUpdater(get().gameState) });
        } else {
          set({ gameState: stateOrUpdater });
        }
      },

      setActiveEvent: (activeEvent) => set({ activeEvent }),
      setSpeakingTeam: (speakingTeamId) => set({ speakingTeamId }),
      setTeams: (teams) => set({ teams }),
      updateTeam: (team) =>
        set((s) => ({ teams: s.teams.map((t) => (t.id === team.id ? team : t)) })),
      setConnected: (isConnected) => set({ isConnected }),
    }),
    {
      name: 'dwcs-store',
      partialize: (s) => ({ token: s.token, user: s.user }),
    }
  )
);
