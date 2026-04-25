import { Server, Socket } from 'socket.io';
import { verifyToken } from '../lib/jwt';
import { prisma } from '../lib/prisma';

interface SocketUser {
  userId: string;
  role: string;
  name: string;
}

// Track connected clients
const connectedClients = new Map<string, SocketUser>();

export function setupSocketHandlers(io: Server) {
  io.use((socket, next) => {
    const token = socket.handshake.auth?.token;
    // Display panel can connect without auth
    if (!token) {
      (socket as any).user = { userId: 'display', role: 'DISPLAY', name: 'Display' };
      return next();
    }
    try {
      const user = verifyToken(token);
      (socket as any).user = user;
      next();
    } catch {
      next(new Error('Authentication failed'));
    }
  });

  io.on('connection', async (socket: Socket) => {
    const user = (socket as any).user as SocketUser;
    connectedClients.set(socket.id, user);

    // Join role-based rooms
    const room = user.role.toLowerCase();
    socket.join(room);
    socket.join('all');

    console.log(`[WS] ${user.name} (${user.role}) connected — ${socket.id}`);

    // Send current state on connection (state resync)
    try {
      const [gameState, leaderboard] = await Promise.all([
        prisma.gameState.upsert({
          where: { id: 'global' },
          create: { id: 'global' },
          update: {},
        }),
        getLeaderboard(),
      ]);

      socket.emit('sync:state', { gameState, leaderboard });

      // If there's an active event, send it too
      const activeEvent = await prisma.gameEvent.findFirst({
        where: { active: true },
        include: { targets: { include: { team: true } } },
        orderBy: { createdAt: 'desc' },
      });
      if (activeEvent) {
        socket.emit('event:triggered', {
          event: activeEvent,
          displayMode: gameState.displayMode,
        });
      }
    } catch (err) {
      console.error('[WS] Sync error:', err);
    }

    // Admin: set currently speaking team
    socket.on('admin:set_speaking', async (data: { teamId: string | null }) => {
      if (user.role !== 'ADMIN') return;
      io.emit('team:speaking', data);
    });

    // Admin: broadcast announcement
    socket.on('admin:announce', (data: { message: string }) => {
      if (user.role !== 'ADMIN') return;
      io.emit('announcement', data);
    });

    // Judge: heartbeat (keep alive)
    socket.on('judge:ping', () => {
      socket.emit('judge:pong', { ts: Date.now() });
    });

    socket.on('disconnect', (reason) => {
      connectedClients.delete(socket.id);
      console.log(`[WS] ${user.name} disconnected — ${reason}`);

      // Notify admin panel of disconnection
      io.to('admin').emit('client:disconnected', {
        userId: user.userId,
        role: user.role,
        name: user.name,
        reason,
      });
    });

    // Notify admin of new connection
    io.to('admin').emit('client:connected', {
      userId: user.userId,
      role: user.role,
      name: user.name,
    });
  });

  // Periodic leaderboard broadcast (every 10 seconds as fallback)
  setInterval(async () => {
    try {
      const leaderboard = await getLeaderboard();
      io.emit('leaderboard:updated', leaderboard);
    } catch {}
  }, 10000);
}

async function getLeaderboard() {
  const teams = await prisma.team.findMany({
    include: { scores: { where: { submitted: true } } },
  });
  return teams
    .map(team => {
      const total = team.scores.reduce(
        (s, e) => s + e.strategy + e.argument + e.adaptability + e.presence + e.agendaScore, 0
      );
      return {
        id: team.id,
        name: team.name,
        house: team.house,
        dynastySymbol: team.dynastySymbol,
        status: team.status,
        influence: team.influence,
        avgScore: team.scores.length > 0 ? Math.round(total / team.scores.length) : 0,
        submissionCount: team.scores.length,
      };
    })
    .sort((a, b) => b.avgScore - a.avgScore || b.influence - a.influence);
}
