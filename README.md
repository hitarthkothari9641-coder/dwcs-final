# ⚔️ Dynasty Wars Control System (DWCS)

**Real-time live event platform for Dynasty Wars: Multiverse Dominion**  
Built for **Gavel & Globe — MUN and Youth Parliament Club**

---

## 🏗️ Architecture

```
┌──────────────────────────────────────────────┐
│           DWCS — System Overview             │
│                                              │
│  /admin   ──► Admin Panel (Game Master)      │
│  /judge   ──► Judge Panel (Council)          │
│  /display ──► Public Display (Projector)     │
│                                              │
│  All panels sync in real-time via Socket.IO  │
└──────────────────────────────────────────────┘

Frontend (Next.js 14)
  └── Zustand store (state)
  └── Socket.IO client (real-time)
  └── Axios (REST API)

Backend (Node.js + Express)
  └── Socket.IO server (rooms: admin / judges / display)
  └── Prisma ORM → SQLite (dev) / PostgreSQL (prod)
  └── JWT auth with role guards
```

---

## 🚀 Quick Start (Local Dev — 5 minutes)

### Prerequisites
- Node.js 18+
- npm

### 1. Clone and install
```bash
git clone <repo>
cd dwcs

# Backend
cd backend
cp .env.example .env
npm install
npx prisma generate
npx prisma migrate dev --name init
npm run db:seed
npm run dev       # runs on :4000

# Frontend (new terminal)
cd ../frontend
cp .env.example .env
npm install
npm run dev       # runs on :3000
```

### 2. Access panels
| Panel | URL | Credentials |
|-------|-----|-------------|
| Admin | http://localhost:3000/admin | admin@dwcs.live / admin123 |
| Judge 1 | http://localhost:3000/judge | judge1@dwcs.live / judge123 |
| Judge 2 | http://localhost:3000/judge | judge2@dwcs.live / judge123 |
| Judge 3 | http://localhost:3000/judge | judge3@dwcs.live / judge123 |
| Display | http://localhost:3000/display | *(no login required)* |

---

## 🐳 Docker (Production)

```bash
cd dwcs
cp .env.example .env
# Edit .env — set strong JWT_SECRET and POSTGRES_PASSWORD

docker compose up --build -d
```

Runs at:
- Frontend: http://localhost:3000
- Backend: http://localhost:4000

---

## ☁️ Cloud Deployment

### Backend → Railway / Render
1. Connect your repo
2. Set root directory to `/backend`
3. Build command: `npm run build`
4. Start command: `npm start`
5. Add env vars from `.env.example`
6. Add PostgreSQL addon and set `DATABASE_URL`
7. Run `npm run db:seed` via Railway console once

### Frontend → Vercel
1. Connect your repo
2. Set root directory to `/frontend`
3. Framework: Next.js
4. Add env vars:
   - `NEXT_PUBLIC_API_URL` = your Railway backend URL
   - `NEXT_PUBLIC_WS_URL` = same Railway backend URL

### Database → Neon / Supabase
1. Create a new PostgreSQL database
2. Copy connection string to `DATABASE_URL`
3. Run `npx prisma migrate deploy` from backend

---

## 🎮 Event Day Checklist

### Before the event
- [ ] Deploy backend and verify `/health` endpoint returns OK
- [ ] Open display on projector: `/display`
- [ ] Login as Admin on laptop: `/admin`
- [ ] Give each judge their login and open `/judge` on their device
- [ ] Test: trigger a Raven event → verify display switches
- [ ] Test: submit a judge score → verify leaderboard updates live
- [ ] Test: dismiss event → verify display returns to leaderboard

### During the event
**Admin controls:**
- Use **Chaos Engine** to fire Raven/Crisis/Power events
- Use **Now Speaking** to highlight the active dynasty on judge panels
- Use **Round Control** to advance rounds
- Use **Display Mode** to switch screens manually
- Use **Influence Override** for manual score adjustments

**Judge flow:**
1. Open `/judge` on tablet or laptop
2. Expand a team card when they speak
3. Adjust sliders in real time (autosaves every 1.5s)
4. Set agenda status (Hidden / Partial / Complete / Failed)
5. Hit **Seal** (wax button) to submit — cannot undo

**Display screens (cycle via Admin panel):**
- `LEADERBOARD` — animated live standings (default)
- `HOUSE_VIEW` — 4-column house breakdown
- `EVENT` — parchment scroll for Raven messages
- `CRISIS` — red pulsing alert for crisis cards
- `FINAL_ROUND` — dramatic reveal of top 4 (auto reveals 1 by 1)

---

## 📊 Scoring System

| Category | Max | Description |
|----------|-----|-------------|
| Strategy & Intelligence | 25 | Smart alliances, timing of betrayal |
| Argument & Clarity | 20 | Logic, persuasion |
| Adaptability | 20 | Crisis handling, quick thinking |
| Presence & Dominance | 15 | Confidence, control of room |
| Agenda Completion | 20 | Complete=20, Partial=10, Failed=0 |
| **Total** | **100** | |

Leaderboard uses **average score** across all judge submissions.  
Tie-breaking is done by **Influence points** (adjusted by Admin).

---

## 🔌 Socket.IO Events Reference

| Event | Direction | Payload | Description |
|-------|-----------|---------|-------------|
| `sync:state` | Server→Client | `{gameState, leaderboard}` | On connect |
| `leaderboard:updated` | Server→All | `LeaderboardEntry[]` | Score submitted |
| `event:triggered` | Server→All | `{event, displayMode}` | Admin fires event |
| `event:dismissed` | Server→All | `{gameState}` | Admin dismisses |
| `round:changed` | Server→All | `GameState` | Round advanced |
| `team:speaking` | Admin→All | `{teamId}` | Highlight team |
| `display:mode_changed` | Server→All | `{mode}` | Display switch |
| `announcement` | Admin→All | `{message}` | Toast on all screens |

---

## 🔐 Auth

- JWT-based, 24h expiry
- Roles: `ADMIN` > `JUDGE` > `DISPLAY`
- Display panel is public (no token required)
- Change default passwords before the event

---

## 🧪 Load Test Scenario

The system is designed for:
- 20 active teams
- 3 concurrent judges scoring
- 30+ events triggered per session
- Sub-1-second real-time propagation

Tested against SQLite locally and PostgreSQL in production.

---

## 📁 Project Structure

```
dwcs/
├── backend/
│   ├── src/
│   │   ├── index.ts              ← Express + Socket.IO entry
│   │   ├── lib/
│   │   │   ├── prisma.ts         ← DB client singleton
│   │   │   └── jwt.ts            ← Token utils
│   │   ├── middleware/
│   │   │   ├── auth.ts           ← JWT + role guards
│   │   │   └── errorHandler.ts
│   │   ├── routes/
│   │   │   ├── auth.ts           ← POST /api/auth/login
│   │   │   ├── teams.ts          ← CRUD + influence
│   │   │   ├── scores.ts         ← Submit + leaderboard
│   │   │   ├── events.ts         ← Trigger + dismiss
│   │   │   └── gameState.ts      ← Round + display control
│   │   ├── socket/
│   │   │   └── handlers.ts       ← All WS event logic
│   │   └── seed.ts               ← 20 teams + users
│   └── prisma/
│       └── schema.prisma         ← Full data model
│
├── frontend/
│   └── src/
│       ├── app/
│       │   ├── login/page.tsx    ← Auth with role redirect
│       │   ├── admin/
│       │   │   ├── page.tsx      ← War Room dashboard
│       │   │   ├── teams/        ← Faction management
│       │   │   └── events/       ← Decree archive
│       │   ├── judge/
│       │   │   └── page.tsx      ← Council of Elders scoring
│       │   └── display/
│       │       └── page.tsx      ← Public display (all modes)
│       ├── components/shared/
│       │   ├── TopNavBar.tsx
│       │   ├── SideNavBar.tsx
│       │   └── SocketProvider.tsx ← Global WS lifecycle
│       ├── lib/
│       │   ├── api.ts            ← Axios client
│       │   ├── socket.ts         ← Socket.IO singleton
│       │   └── store.ts          ← Zustand global state
│       └── types/index.ts        ← All shared types
│
├── docker-compose.yml
├── .env.example
└── README.md
```

---

*"Through betrayal, brilliance, and bloodless war — one dynasty controls the multiverse."*
