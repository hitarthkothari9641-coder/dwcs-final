import { Router, Response } from 'express';
import { z } from 'zod';
import { prisma } from '../lib/prisma';
import { authenticate, requireRole, AuthRequest } from '../middleware/auth';

export const teamsRouter = Router();

// Public: get all teams with scores
teamsRouter.get('/', async (_req, res) => {
  try {
    const teams = await prisma.team.findMany({
      include: {
        scores: { where: { submitted: true } },
      },
      orderBy: { name: 'asc' },
    });

    const teamsWithTotals = teams.map(team => ({
      ...team,
      totalScore: team.scores.reduce(
        (sum, s) => sum + s.strategy + s.argument + s.adaptability + s.presence + s.agendaScore,
        0
      ),
      hiddenAgenda: undefined, // Strip from public
    }));

    res.json(teamsWithTotals);
  } catch {
    res.status(500).json({ error: 'Failed to fetch teams' });
  }
});

// Admin: get team with hidden agenda
teamsRouter.get('/:id', authenticate, requireRole('ADMIN', 'JUDGE'), async (req, res) => {
  const team = await prisma.team.findUnique({
    where: { id: req.params.id },
    include: { scores: true },
  });
  if (!team) return res.status(404).json({ error: 'Team not found' });
  res.json(team);
});

const createTeamSchema = z.object({
  name: z.string().min(1),
  house: z.enum(['A', 'B', 'C', 'D']),
  dynastySymbol: z.string().optional(),
  hiddenAgenda: z.string().optional(),
});

teamsRouter.post('/', authenticate, requireRole('ADMIN'), async (req: AuthRequest, res: Response) => {
  try {
    const data = createTeamSchema.parse(req.body);
    const team = await prisma.team.create({ data });
    req.io?.to('admin').emit('team:created', team);
    res.status(201).json(team);
  } catch (err: any) {
    if (err.name === 'ZodError') return res.status(400).json({ error: err.errors });
    res.status(500).json({ error: 'Failed to create team' });
  }
});

const updateTeamSchema = z.object({
  name: z.string().optional(),
  house: z.enum(['A', 'B', 'C', 'D']).optional(),
  status: z.enum(['ACTIVE', 'ELIMINATED', 'FINALIST']).optional(),
  agendaStatus: z.enum(['HIDDEN', 'PARTIAL', 'COMPLETE', 'FAILED']).optional(),
  influence: z.number().int().optional(),
  hiddenAgenda: z.string().optional(),
});

teamsRouter.put('/:id', authenticate, requireRole('ADMIN'), async (req: AuthRequest, res: Response) => {
  try {
    const data = updateTeamSchema.parse(req.body);
    const team = await prisma.team.update({ where: { id: req.params.id }, data });
    req.io?.emit('team:updated', team);
    res.json(team);
  } catch {
    res.status(500).json({ error: 'Failed to update team' });
  }
});

// Score override
teamsRouter.post('/:id/influence', authenticate, requireRole('ADMIN'), async (req: AuthRequest, res: Response) => {
  try {
    const { delta } = z.object({ delta: z.number().int() }).parse(req.body);
    const team = await prisma.team.update({
      where: { id: req.params.id },
      data: { influence: { increment: delta } },
    });
    req.io?.emit('team:updated', { ...team, scoreDelta: delta });
    res.json(team);
  } catch {
    res.status(500).json({ error: 'Failed to update influence' });
  }
});

teamsRouter.delete('/:id', authenticate, requireRole('ADMIN'), async (req: AuthRequest, res: Response) => {
  try {
    await prisma.team.delete({ where: { id: req.params.id } });
    req.io?.emit('team:deleted', { id: req.params.id });
    res.json({ success: true });
  } catch {
    res.status(500).json({ error: 'Failed to delete team' });
  }
});
