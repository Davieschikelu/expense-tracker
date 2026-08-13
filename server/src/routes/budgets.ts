import { Router, Response } from 'express';
import { z } from 'zod';
import prisma from '../lib/prisma.js';
import { AuthRequest, authMiddleware } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';

const router = Router();

const budgetSchema = z.object({
  amount: z.number().positive('Budget amount must be positive'),
  month: z.number().int().min(1).max(12),
  year: z.number().int().min(2020).max(2100),
  categoryId: z.string().uuid('Invalid category'),
});

// Get budgets for a month/year
router.get('/', authMiddleware, async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { month, year } = req.query as Record<string, string>;

    const now = new Date();
    const m = month ? parseInt(month) : now.getMonth() + 1;
    const y = year ? parseInt(year) : now.getFullYear();

    const budgets = await prisma.budget.findMany({
      where: { userId: req.userId, month: m, year: y },
      include: { category: true },
    });

    // Also get actual spending per category for this month
    const startDate = new Date(y, m - 1, 1);
    const endDate = new Date(y, m, 0, 23, 59, 59);

    const spending = await prisma.expense.groupBy({
      by: ['categoryId'],
      where: {
        userId: req.userId,
        date: { gte: startDate, lte: endDate },
      },
      _sum: { amount: true },
    });

    const spendingMap = new Map(
      spending.map(s => [s.categoryId, s._sum.amount || 0])
    );

    const budgetsWithSpending = budgets.map(budget => ({
      ...budget,
      spent: spendingMap.get(budget.categoryId) || 0,
      remaining: budget.amount - (spendingMap.get(budget.categoryId) || 0),
      percentUsed: ((spendingMap.get(budget.categoryId) || 0) / budget.amount) * 100,
    }));

    res.json({ budgets: budgetsWithSpending });
  } catch (error) {
    console.error('Get budgets error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Upsert budget
router.put('/', authMiddleware, validate(budgetSchema), async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { amount, month, year, categoryId } = req.body;

    const budget = await prisma.budget.upsert({
      where: {
        userId_categoryId_month_year: {
          userId: req.userId!,
          categoryId,
          month,
          year,
        },
      },
      update: { amount },
      create: {
        amount,
        month,
        year,
        categoryId,
        userId: req.userId!,
      },
      include: { category: true },
    });

    res.json({ budget });
  } catch (error) {
    console.error('Upsert budget error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Delete budget
router.delete('/:id', authMiddleware, async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const existing = await prisma.budget.findFirst({
      where: { id: req.params.id, userId: req.userId },
    });

    if (!existing) {
      res.status(404).json({ error: 'Budget not found' });
      return;
    }

    await prisma.budget.delete({ where: { id: req.params.id } });

    res.json({ message: 'Budget deleted' });
  } catch (error) {
    console.error('Delete budget error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

export default router;
