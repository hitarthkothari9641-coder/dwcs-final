import axios from 'axios';

const API_URL =
  process.env.NEXT_PUBLIC_API_URL ||
  (process.env.NODE_ENV === 'development' ? 'http://localhost:4000' : '');

export const api = axios.create({
  baseURL: API_URL ? `${API_URL}/api` : '/api',
  headers: { 'Content-Type': 'application/json' },
  timeout: 10000,
});

// Inject JWT from localStorage on every request
api.interceptors.request.use((config) => {
  if (typeof window !== 'undefined') {
    const token = localStorage.getItem('dwcs_token');
    if (token) config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// On 401 — clear stored auth and redirect to login
api.interceptors.response.use(
  (res) => res,
  (err) => {
    if (err.response?.status === 401 && typeof window !== 'undefined') {
      localStorage.removeItem('dwcs_token');
      localStorage.removeItem('dwcs-store');
      // Only redirect if not already on login page
      if (!window.location.pathname.startsWith('/login')) {
        window.location.href = '/login';
      }
    }
    return Promise.reject(err);
  }
);

// ─── Auth ─────────────────────────────────────────────────────────────────────
export const authApi = {
  login: (email: string, password: string) =>
    api.post('/auth/login', { email, password }).then((r) => r.data),
  me: () => api.get('/auth/me').then((r) => r.data),
};

// ─── Teams ────────────────────────────────────────────────────────────────────
export const teamsApi = {
  getAll: () => api.get('/teams').then((r) => r.data),
  getOne: (id: string) => api.get(`/teams/${id}`).then((r) => r.data),
  create: (data: Record<string, unknown>) => api.post('/teams', data).then((r) => r.data),
  update: (id: string, data: Record<string, unknown>) =>
    api.put(`/teams/${id}`, data).then((r) => r.data),
  delete: (id: string) => api.delete(`/teams/${id}`).then((r) => r.data),
  adjustInfluence: (id: string, delta: number) =>
    api.post(`/teams/${id}/influence`, { delta }).then((r) => r.data),
};

// ─── Scores ───────────────────────────────────────────────────────────────────
export const scoresApi = {
  save: (data: Record<string, unknown>) => api.post('/scores', data).then((r) => r.data),
  getLeaderboard: () => api.get('/scores/leaderboard').then((r) => r.data),
  getMine: () => api.get('/scores/mine').then((r) => r.data),
  getByTeam: (teamId: string) => api.get(`/scores/team/${teamId}`).then((r) => r.data),
};

// ─── Events ───────────────────────────────────────────────────────────────────
export const eventsApi = {
  getAll: () => api.get('/events').then((r) => r.data),
  trigger: (data: Record<string, unknown>) =>
    api.post('/events/trigger', data).then((r) => r.data),
  dismiss: () => api.post('/events/dismiss').then((r) => r.data),
};

// ─── Game state ───────────────────────────────────────────────────────────────
export const gameApi = {
  getState: () => api.get('/game/state').then((r) => r.data),
  updateState: (data: Record<string, unknown>) =>
    api.put('/game/state', data).then((r) => r.data),
  nextRound: () => api.post('/game/round/next').then((r) => r.data),
  previousRound: () => api.post('/game/round/previous').then((r) => r.data),
  setDisplay: (mode: string) => api.post('/game/display', { mode }).then((r) => r.data),
};
