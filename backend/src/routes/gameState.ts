import { Router, Response } from 'express';
import { z } from 'zod';
import { prisma } from '../lib/prisma';
import { authenticate, requireRole, AuthRequest } from '../middleware/auth';

export const gameStateRouter = Router();

gameStateRouter.get('/state', async (_req, res) => {
  try {
    const state = await prisma.gameState.upsert({
      where: { id: 'global' },
      create: { id: 'global' },
      update: {},
    });
    res.json(state);
  } catch {
    res.status(500).json({ error: 'Failed to fetch game state' });
  }
});

const updateStateSchema = z.object({
  currentRound: z.number().int().min(1).max(3).optional(),
  currentHouse: z.enum(['A', 'B', 'C', 'D']).nullable().optional(),
  displayMode: z.enum(['LEADERBOARD', 'EVENT', 'HOUSE_VIEW', 'FINAL_ROUND', 'CRISIS']).optional(),
  gamePhase: z.enum(['SETUP', 'ROUND_1', 'ROUND_2', 'FINAL', 'ENDED']).optional(),
  eventActive: z.boolean().optional(),
});

gameStateRouter.put('/state', authenticate, requireRole('ADMIN'), async (req: AuthRequest, res: Response) => {
  try {
    const data = updateStateSchema.parse(req.body);
    const state = await prisma.gameState.upsert({
      where: { id: 'global' },
      create: { id: 'global', ...data },
      update: data,
    });
    req.io?.emit('gamestate:updated', state);
    res.json(state);
  } catch (err: any) {
    if (err.name === 'ZodError') return res.status(400).json({ error: err.errors });
    res.status(500).json({ error: 'Failed to update game state' });
  }
});

gameStateRouter.post('/round/next', authenticate, requireRole('ADMIN'), async (req: AuthRequest, res: Response) => {
  try {
    const state = await prisma.gameState.upsert({
      where: { id: 'global' },
      create: { id: 'global' },
      update: {},
    });
    const nextRound = Math.min(state.currentRound + 1, 3);
    const phaseMap: Record<number, 'ROUND_1' | 'ROUND_2' | 'FINAL'> = { 1: 'ROUND_1', 2: 'ROUND_2', 3: 'FINAL' };
    const updated = await prisma.gameState.update({
      where: { id: 'global' },
      data: { currentRound: nextRound, gamePhase: phaseMap[nextRound] },
    });
    req.io?.emit('round:changed', updated);
    res.json(updated);
  } catch {
    res.status(500).json({ error: 'Failed to advance round' });
  }
});

gameStateRouter.post('/round/previous', authenticate, requireRole('ADMIN'), async (req: AuthRequest, res: Response) => {
  try {
    const state = await prisma.gameState.upsert({
      where: { id: 'global' },
      create: { id: 'global' },
      update: {},
    });
    const previousRound = Math.max(state.currentRound - 1, 1);
    const phaseMap: Record<number, 'ROUND_1' | 'ROUND_2' | 'FINAL'> = { 1: 'ROUND_1', 2: 'ROUND_2', 3: 'FINAL' };
    const updated = await prisma.gameState.update({
      where: { id: 'global' },
      data: { currentRound: previousRound, gamePhase: phaseMap[previousRound] },
    });
    req.io?.emit('round:changed', updated);
    res.json(updated);
  } catch {
    res.status(500).json({ error: 'Failed to move to previous round' });
  }
});

gameStateRouter.post('/display', authenticate, requireRole('ADMIN'), async (req: AuthRequest, res: Response) => {
  try {
    const { mode } = z.object({
      mode: z.enum(['LEADERBOARD', 'EVENT', 'HOUSE_VIEW', 'FINAL_ROUND', 'CRISIS']),
    }).parse(req.body);
    const state = await prisma.gameState.upsert({
      where: { id: 'global' },
      create: { id: 'global', displayMode: mode },
      update: { displayMode: mode },
    });
    req.io?.emit('display:mode_changed', { mode });
    res.json(state);
  } catch {
    res.status(500).json({ error: 'Failed to change display mode' });
  }
});
