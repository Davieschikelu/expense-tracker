import { Router, Response } from 'react-router-dom'; // Wait, server router!
import { Router as ExpressRouter, Response as ExpressResponse } from 'express';
import { z } from 'zod';
import prisma from '../lib/prisma.js';
import { AuthRequest, authMiddleware } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';

const router = ExpressRouter();

const goalSchema = z.object({
  name: z.string().min(1, 'Goal name is required'),
  targetAmount: z.number().positive('Target amount must be greater than 0'),
  targetDate: z.string().optional().nullable(),
});

const contributionSchema = z.object({
  amount: z.number().positive('Contribution amount must be greater than 0'),
  date: z.string().optional(),
  note: z.string().optional().nullable(),
  logAsExpense: z.boolean().optional(),
});

// GET /api/goals - Fetch all goals with calculated progress
router.get('/', authMiddleware, async (req: AuthRequest, res: ExpressResponse) => {
  try {
    const rawGoals = await prisma.goal.findMany({
      where: { userId: req.userId },
      include: {
        contributions: {
          orderBy: { date: 'desc' },
        },
      },
      orderBy: { createdAt: 'desc' },
    });

    const goals = await Promise.all(
      rawGoals.map(async (goal) => {
        const totalSaved = goal.contributions.reduce((sum, c) => sum + c.amount, 0);
        const remaining = Math.max(0, goal.targetAmount - totalSaved);
        const percentComplete = goal.targetAmount > 0
          ? Math.min(100, Math.round((totalSaved / goal.targetAmount) * 100))
          : 0;

        let status = goal.status;
        if (totalSaved >= goal.targetAmount && status !== 'COMPLETED') {
          status = 'COMPLETED';
          await prisma.goal.update({ where: { id: goal.id }, data: { status: 'COMPLETED' } });
        } else if (totalSaved < goal.targetAmount && status === 'COMPLETED') {
          status = 'ACTIVE';
          await prisma.goal.update({ where: { id: goal.id }, data: { status: 'ACTIVE' } });
        }

        return {
          ...goal,
          status,
          totalSaved,
          remaining,
          percentComplete,
        };
      })
    );

    res.json({ goals });
  } catch (error) {
    console.error('Get goals error:', error);
    res.status(500).json({ error: 'Failed to fetch goals' });
  }
});

// POST /api/goals - Create new savings goal
router.post('/', authMiddleware, validate(goalSchema), async (req: AuthRequest, res: ExpressResponse) => {
  try {
    const { name, targetAmount, targetDate } = req.body;

    const goal = await prisma.goal.create({
      data: {
        name,
        targetAmount: parseFloat(targetAmount),
        targetDate: targetDate ? new Date(targetDate) : null,
        userId: req.userId!,
      },
      include: {
        contributions: true,
      },
    });

    res.status(201).json({
      goal: {
        ...goal,
        totalSaved: 0,
        remaining: goal.targetAmount,
        percentComplete: 0,
      },
    });
  } catch (error) {
    console.error('Create goal error:', error);
    res.status(500).json({ error: 'Failed to create goal' });
  }
});

// PUT /api/goals/:id - Update savings goal
router.put('/:id', authMiddleware, validate(goalSchema), async (req: AuthRequest, res: ExpressResponse) => {
  try {
    const { id } = req.params;
    const { name, targetAmount, targetDate } = req.body;

    const existing = await prisma.goal.findFirst({
      where: { id, userId: req.userId },
      include: { contributions: true },
    });

    if (!existing) {
      return res.status(404).json({ error: 'Goal not found' });
    }

    const totalSaved = existing.contributions.reduce((sum, c) => sum + c.amount, 0);
    const newTarget = parseFloat(targetAmount);
    const newStatus = totalSaved >= newTarget ? 'COMPLETED' : 'ACTIVE';

    const updated = await prisma.goal.update({
      where: { id },
      data: {
        name,
        targetAmount: newTarget,
        targetDate: targetDate ? new Date(targetDate) : null,
        status: newStatus,
      },
      include: {
        contributions: { orderBy: { date: 'desc' } },
      },
    });

    const remaining = Math.max(0, newTarget - totalSaved);
    const percentComplete = newTarget > 0 ? Math.min(100, Math.round((totalSaved / newTarget) * 100)) : 0;

    res.json({
      goal: {
        ...updated,
        totalSaved,
        remaining,
        percentComplete,
      },
    });
  } catch (error) {
    console.error('Update goal error:', error);
    res.status(500).json({ error: 'Failed to update goal' });
  }
});

// DELETE /api/goals/:id - Delete goal
router.delete('/:id', authMiddleware, async (req: AuthRequest, res: ExpressResponse) => {
  try {
    const { id } = req.params;

    const existing = await prisma.goal.findFirst({ where: { id, userId: req.userId } });
    if (!existing) {
      return res.status(404).json({ error: 'Goal not found' });
    }

    await prisma.goal.delete({ where: { id } });
    res.json({ message: 'Goal deleted' });
  } catch (error) {
    console.error('Delete goal error:', error);
    res.status(500).json({ error: 'Failed to delete goal' });
  }
});

// POST /api/goals/:id/contributions - Add contribution
router.post('/:id/contributions', authMiddleware, validate(contributionSchema), async (req: AuthRequest, res: ExpressResponse) => {
  try {
    const { id } = req.params;
    const { amount, date, note, logAsExpense } = req.body;

    const goal = await prisma.goal.findFirst({ where: { id, userId: req.userId } });
    if (!goal) {
      return res.status(404).json({ error: 'Goal not found' });
    }

    const contributionDate = date ? new Date(date) : new Date();

    // Create contribution
    const contribution = await prisma.contribution.create({
      data: {
        amount: parseFloat(amount),
        date: contributionDate,
        note: note || null,
        goalId: id,
        userId: req.userId!,
      },
    });

    // Optionally log contribution as an expense under "Savings" category
    if (logAsExpense) {
      let savingsCat = await prisma.category.findFirst({
        where: { name: 'Savings', userId: req.userId },
      });

      if (!savingsCat) {
        savingsCat = await prisma.category.create({
          data: {
            name: 'Savings',
            icon: 'piggy-bank',
            color: '#10B981',
            isCustom: true,
            userId: req.userId!,
          },
        });
      }

      await prisma.expense.create({
        data: {
          amount: parseFloat(amount),
          description: `Contribution to ${goal.name}`,
          note: note || `Saved for goal: ${goal.name}`,
          date: contributionDate,
          paymentMethod: 'transfer',
          categoryId: savingsCat.id,
          userId: req.userId!,
        },
      });
    }

    // Check goal status
    const allContribs = await prisma.contribution.findMany({ where: { goalId: id } });
    const totalSaved = allContribs.reduce((sum, c) => sum + c.amount, 0);

    if (totalSaved >= goal.targetAmount && goal.status !== 'COMPLETED') {
      await prisma.goal.update({ where: { id }, data: { status: 'COMPLETED' } });
    }

    res.status(201).json({ contribution });
  } catch (error) {
    console.error('Add contribution error:', error);
    res.status(500).json({ error: 'Failed to add contribution' });
  }
});

// DELETE /api/goals/contributions/:contributionId - Delete a contribution
router.delete('/contributions/:contributionId', authMiddleware, async (req: AuthRequest, res: ExpressResponse) => {
  try {
    const { contributionId } = req.params;

    const existing = await prisma.contribution.findFirst({
      where: { id: contributionId, userId: req.userId },
    });

    if (!existing) {
      return res.status(404).json({ error: 'Contribution not found' });
    }

    const goalId = existing.goalId;
    await prisma.contribution.delete({ where: { id: contributionId } });

    // Recalculate status
    const goal = await prisma.goal.findUnique({ where: { id: goalId } });
    if (goal) {
      const remainingContribs = await prisma.contribution.findMany({ where: { goalId } });
      const newTotal = remainingContribs.reduce((sum, c) => sum + c.amount, 0);

      if (newTotal < goal.targetAmount && goal.status === 'COMPLETED') {
        await prisma.goal.update({ where: { id: goalId }, data: { status: 'ACTIVE' } });
      }
    }

    res.json({ message: 'Contribution deleted' });
  } catch (error) {
    console.error('Delete contribution error:', error);
    res.status(500).json({ error: 'Failed to delete contribution' });
  }
});

export default router;
