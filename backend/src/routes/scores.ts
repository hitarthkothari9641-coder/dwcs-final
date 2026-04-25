import { Router, Response } from 'express';
import { z } from 'zod';
import { prisma } from '../lib/prisma';
import { authenticate, requireRole, AuthRequest } from '../middleware/auth';

export const scoresRouter = Router();

// Get scores for a team
scoresRouter.get('/team/:teamId', authenticate, async (req, res) => {
  const scores = await prisma.scoreEntry.findMany({
    where: { teamId: req.params.teamId },
    include: { judge: { select: { id: true, name: true } } },
  });
  res.json(scores);
});

// Get my scores (judge)
scoresRouter.get('/mine', authenticate, async (req: AuthRequest, res: Response) => {
  const scores = await prisma.scoreEntry.findMany({
    where: { judgeId: req.user!.userId },
    include: { team: true },
  });
  res.json(scores);
});

// Get leaderboard (aggregated)
scoresRouter.get('/leaderboard', async (_req, res) => {
  try {
    const teams = await prisma.team.findMany({
      include: {
        scores: { where: { submitted: true } },
      },
    });

    const leaderboard = teams
      .map(team => {
        const totalScore = team.scores.reduce(
          (sum, s) => sum + s.strategy + s.argument + s.adaptability + s.presence + s.agendaScore,
          0
        );
        const avgScore = team.scores.length > 0 ? Math.round(totalScore / team.scores.length) : 0;
        return {
          id: team.id,
          name: team.name,
          house: team.house,
          dynastySymbol: team.dynastySymbol,
          status: team.status,
          influence: team.influence,
          totalScore,
          avgScore,
          submissionCount: team.scores.length,
        };
      })
      .sort((a, b) => b.avgScore - a.avgScore || b.influence - a.influence);

    res.json(leaderboard);
  } catch {
    res.status(500).json({ error: 'Failed to fetch leaderboard' });
  }
});

const scoreSchema = z.object({
  teamId: z.string(),
  round: z.number().int().min(1),
  strategy: z.number().int().min(0).max(25),
  argument: z.number().int().min(0).max(20),
  adaptability: z.number().int().min(0).max(20),
  presence: z.number().int().min(0).max(15),
  agendaScore: z.number().int().min(0).max(20),
  submitted: z.boolean().optional(),
});

// Upsert score (autosave + explicit submit)
scoresRouter.post('/', authenticate, requireRole('ADMIN', 'JUDGE'), async (req: AuthRequest, res: Response) => {
  try {
    const data = scoreSchema.parse(req.body);
    const judgeId = req.user!.userId;

    // Prevent resubmission
    const existing = await prisma.scoreEntry.findUnique({
      where: { teamId_judgeId_round: { teamId: data.teamId, judgeId, round: data.round } },
    });
    if (existing?.submitted && data.submitted) {
      return res.status(409).json({ error: 'Score already submitted for this team/round' });
    }

    const score = await prisma.scoreEntry.upsert({
      where: { teamId_judgeId_round: { teamId: data.teamId, judgeId, round: data.round } },
      create: { ...data, judgeId },
      update: { ...data },
      include: { team: true },
    });

    if (data.submitted) {
      // Emit leaderboard update
      const leaderboard = await getLeaderboard();
      req.io?.emit('leaderboard:updated', leaderboard);
      req.io?.to('admin').emit('scores:updated', { score, judgeId });
    }

    res.json(score);
  } catch (err: any) {
    if (err.name === 'ZodError') return res.status(400).json({ error: err.errors });
    res.status(500).json({ error: 'Failed to save score' });
  }
});

async function getLeaderboard() {
  const teams = await prisma.team.findMany({
    include: { scores: { where: { submitted: true } } },
  });
  return teams
    .map(team => ({
      id: team.id,
      name: team.name,
      house: team.house,
      dynastySymbol: team.dynastySymbol,
      status: team.status,
      influence: team.influence,
      avgScore: team.scores.length > 0
        ? Math.round(
            team.scores.reduce((s, e) => s + e.strategy + e.argument + e.adaptability + e.presence + e.agendaScore, 0)
            / team.scores.length
          )
        : 0,
    }))
    .sort((a, b) => b.avgScore - a.avgScore || b.influence - a.influence);
}
