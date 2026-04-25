import express from 'express';
import { createServer } from 'http';
import { Server } from 'socket.io';
import cors from 'cors';
import dotenv from 'dotenv';
import { authRouter }      from './routes/auth';
import { teamsRouter }     from './routes/teams';
import { scoresRouter }    from './routes/scores';
import { eventsRouter }    from './routes/events';
import { gameStateRouter } from './routes/gameState';
import { setupSocketHandlers } from './socket/handlers';
import { errorHandler }    from './middleware/errorHandler';
import { rateLimitEvents } from './middleware/rateLimit';
import { prisma }          from './lib/prisma';

dotenv.config();

const app        = express();
const httpServer = createServer(app);

const configuredOrigins = [
  process.env.FRONTEND_URL,
  process.env.FRONTEND_URLS,
]
  .filter((v): v is string => Boolean(v))
  .flatMap((v) => v.split(','))
  .map((v) => v.trim())
  .filter(Boolean);

if (configuredOrigins.length === 0) {
  configuredOrigins.push('http://localhost:3000');
}

const localhostOriginPattern = /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/i;

const isAllowedOrigin = (origin?: string): boolean => {
  if (!origin) return true;
  if (configuredOrigins.includes(origin)) return true;
  if (process.env.NODE_ENV !== 'production' && localhostOriginPattern.test(origin)) {
    return true;
  }
  return false;
};

const corsOriginHandler = (
  origin: string | undefined,
  callback: (err: Error | null, allow?: boolean) => void
) => {
  if (isAllowedOrigin(origin)) {
    callback(null, true);
    return;
  }
  callback(new Error(`Origin not allowed by CORS: ${origin}`));
};

const io = new Server(httpServer, {
  cors: {
    origin: corsOriginHandler,
    methods: ['GET', 'POST', 'PUT', 'DELETE'],
    credentials: true,
  },
  pingTimeout:  60_000,
  pingInterval: 25_000,
});

// ── Middleware ────────────────────────────────────────────────────────────────
app.use(cors({
  origin: corsOriginHandler,
  credentials: true,
}));
app.use(express.json({ limit: '1mb' }));

// Attach io to every request so route handlers can emit
app.use((req: any, _res, next) => { req.io = io; next(); });

// Rate-limit mutable endpoints (not reads)
app.use('/api/events', rateLimitEvents(120, 60_000));
app.use('/api/scores', rateLimitEvents(200, 60_000));

// ── Routes ────────────────────────────────────────────────────────────────────
app.use('/api/auth',  authRouter);
app.use('/api/teams', teamsRouter);
app.use('/api/scores', scoresRouter);
app.use('/api/events', eventsRouter);
app.use('/api/game',   gameStateRouter);

// ── Health check ──────────────────────────────────────────────────────────────
app.get('/health', async (_req, res) => {
  try {
    await prisma.$queryRaw`SELECT 1`;
    const state = await prisma.gameState.findUnique({ where: { id: 'global' } });
    const teamCount = await prisma.team.count();
    res.json({
      status:    'ok',
      timestamp: new Date().toISOString(),
      db:        'connected',
      teams:     teamCount,
      round:     state?.currentRound ?? 0,
      phase:     state?.gamePhase    ?? 'SETUP',
    });
  } catch (err) {
    res.status(503).json({ status: 'error', db: 'unreachable' });
  }
});

// ── Error handler ─────────────────────────────────────────────────────────────
app.use(errorHandler);

// ── Socket.IO ─────────────────────────────────────────────────────────────────
setupSocketHandlers(io);

// ── Start ─────────────────────────────────────────────────────────────────────
const PORT = Number(process.env.PORT) || 4000;
httpServer.listen(PORT, () => {
  const corsSummary = process.env.NODE_ENV === 'production'
    ? configuredOrigins.join(', ')
    : `${configuredOrigins.join(', ')} + localhost:*`;

  console.log(`\n⚔️  DWCS Backend  →  http://localhost:${PORT}`);
  console.log(`📡  Socket.IO     →  ws://localhost:${PORT}`);
  console.log(`🗄️   DB            →  ${process.env.DATABASE_URL?.split('?')[0]}`);
  console.log(`🌐  CORS origin   →  ${corsSummary}\n`);
});

export { io };
