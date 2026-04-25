import { Router, Response } from 'express';
import { z } from 'zod';
import { prisma } from '../lib/prisma';
import { authenticate, requireRole, AuthRequest } from '../middleware/auth';

export const eventsRouter = Router();

// Get all events
eventsRouter.get('/', authenticate, async (_req, res) => {
  const events = await prisma.gameEvent.findMany({
    include: { targets: { include: { team: true } } },
    orderBy: { createdAt: 'desc' },
    take: 50,
  });
  res.json(events);
});

const triggerEventSchema = z.object({
  type: z.enum(['RAVEN', 'CRISIS', 'POWER']),
  message: z.string().min(1),
  targetIds: z.array(z.string()),
  round: z.number().int().optional(),
});

// Trigger an event
eventsRouter.post('/trigger', authenticate, requireRole('ADMIN'), async (req: AuthRequest, res: Response) => {
  try {
    const { type, message, targetIds, round } = triggerEventSchema.parse(req.body);

    const gameState = await prisma.gameState.findUnique({ where: { id: 'global' } });

    const event = await prisma.gameEvent.create({
      data: {
        type,
        message,
        round: round ?? gameState?.currentRound ?? 1,
        targets: {
          create: targetIds.map(teamId => ({ teamId })),
        },
      },
      include: { targets: { include: { team: true } } },
    });

    // Update display mode based on type
    const displayMode = type === 'CRISIS' ? 'CRISIS' : 'EVENT';
    await prisma.gameState.upsert({
      where: { id: 'global' },
      create: { id: 'global', displayMode: displayMode as any, eventActive: true },
      update: { displayMode: displayMode as any, eventActive: true },
    });

    // Broadcast to all panels
    req.io?.emit('event:triggered', {
      event,
      displayMode,
    });

    res.status(201).json(event);
  } catch (err: any) {
    if (err.name === 'ZodError') return res.status(400).json({ error: err.errors });
    res.status(500).json({ error: 'Failed to trigger event' });
  }
});

// Dismiss active event (return to leaderboard)
eventsRouter.post('/dismiss', authenticate, requireRole('ADMIN'), async (req: AuthRequest, res: Response) => {
  try {
    // Deactivate all active events
    await prisma.gameEvent.updateMany({ where: { active: true }, data: { active: false } });

    const gameState = await prisma.gameState.upsert({
      where: { id: 'global' },
      create: { id: 'global', displayMode: 'LEADERBOARD', eventActive: false },
      update: { displayMode: 'LEADERBOARD', eventActive: false },
    });

    req.io?.emit('event:dismissed', { gameState });
    res.json({ success: true });
  } catch {
    res.status(500).json({ error: 'Failed to dismiss event' });
  }
});
