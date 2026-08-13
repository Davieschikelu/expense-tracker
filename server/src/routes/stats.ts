import { Router, Response } from 'express';
import prisma from '../lib/prisma.js';
import { AuthRequest, authMiddleware } from '../middleware/auth.js';

const router = Router();

// Dashboard stats
router.get('/dashboard', authMiddleware, async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const now = new Date();
    const currentMonthStart = new Date(now.getFullYear(), now.getMonth(), 1);
    const currentMonthEnd = new Date(now.getFullYear(), now.getMonth() + 1, 0, 23, 59, 59);
    const lastMonthStart = new Date(now.getFullYear(), now.getMonth() - 1, 1);
    const lastMonthEnd = new Date(now.getFullYear(), now.getMonth(), 0, 23, 59, 59);

    // Current month total
    const currentMonthExpenses = await prisma.expense.aggregate({
      where: {
        userId: req.userId,
        date: { gte: currentMonthStart, lte: currentMonthEnd },
      },
      _sum: { amount: true },
      _count: { id: true },
    });

    // Last month total
    const lastMonthExpenses = await prisma.expense.aggregate({
      where: {
        userId: req.userId,
        date: { gte: lastMonthStart, lte: lastMonthEnd },
      },
      _sum: { amount: true },
    });

    const currentTotal = currentMonthExpenses._sum.amount || 0;
    const lastTotal = lastMonthExpenses._sum.amount || 0;
    const percentChange = lastTotal > 0
      ? ((currentTotal - lastTotal) / lastTotal) * 100
      : currentTotal > 0 ? 100 : 0;

    // Spending by category (current month)
    const categoryBreakdown = await prisma.expense.groupBy({
      by: ['categoryId'],
      where: {
        userId: req.userId,
        date: { gte: currentMonthStart, lte: currentMonthEnd },
      },
      _sum: { amount: true },
      _count: { id: true },
      orderBy: { _sum: { amount: 'desc' } },
    });

    // Get category details
    const categoryIds = categoryBreakdown.map(c => c.categoryId);
    const categories = await prisma.category.findMany({
      where: { id: { in: categoryIds } },
    });
    const categoryMap = new Map(categories.map(c => [c.id, c]));

    const categoryData = categoryBreakdown.map(c => ({
      categoryId: c.categoryId,
      category: categoryMap.get(c.categoryId),
      total: c._sum.amount || 0,
      count: c._count.id,
    }));

    // Recent transactions
    const recentTransactions = await prisma.expense.findMany({
      where: { userId: req.userId },
      include: { category: true },
      orderBy: { date: 'desc' },
      take: 10,
    });

    // Daily spending for the last 30 days
    const thirtyDaysAgo = new Date();
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

    const dailyExpenses = await prisma.expense.findMany({
      where: {
        userId: req.userId,
        date: { gte: thirtyDaysAgo },
      },
      select: { amount: true, date: true },
      orderBy: { date: 'asc' },
    });

    // Aggregate by day
    const dailyMap = new Map<string, number>();
    for (let i = 0; i < 30; i++) {
      const d = new Date();
      d.setDate(d.getDate() - (29 - i));
      const key = d.toISOString().split('T')[0];
      dailyMap.set(key, 0);
    }
    dailyExpenses.forEach(e => {
      const key = new Date(e.date).toISOString().split('T')[0];
      dailyMap.set(key, (dailyMap.get(key) || 0) + e.amount);
    });

    const dailyTrend = Array.from(dailyMap.entries()).map(([date, amount]) => ({
      date,
      amount: Math.round(amount * 100) / 100,
    }));

    // Total expense count
    const totalExpenses = await prisma.expense.count({
      where: { userId: req.userId },
    });

    res.json({
      currentMonth: {
        total: Math.round(currentTotal * 100) / 100,
        count: currentMonthExpenses._count.id,
        percentChange: Math.round(percentChange * 10) / 10,
      },
      lastMonth: {
        total: Math.round(lastTotal * 100) / 100,
      },
      categoryBreakdown: categoryData,
      recentTransactions,
      dailyTrend,
      totalExpenses,
    });
  } catch (error) {
    console.error('Dashboard stats error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Analytics — monthly trend (last 12 months)
router.get('/monthly-trend', authMiddleware, async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const months: { month: string; amount: number }[] = [];

    for (let i = 11; i >= 0; i--) {
      const d = new Date();
      d.setMonth(d.getMonth() - i);
      const start = new Date(d.getFullYear(), d.getMonth(), 1);
      const end = new Date(d.getFullYear(), d.getMonth() + 1, 0, 23, 59, 59);

      const result = await prisma.expense.aggregate({
        where: {
          userId: req.userId,
          date: { gte: start, lte: end },
        },
        _sum: { amount: true },
      });

      const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun',
        'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

      months.push({
        month: `${monthNames[d.getMonth()]} ${d.getFullYear()}`,
        amount: Math.round((result._sum.amount || 0) * 100) / 100,
      });
    }

    res.json({ monthlyTrend: months });
  } catch (error) {
    console.error('Monthly trend error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Analytics — category breakdown (custom date range)
router.get('/category-breakdown', authMiddleware, async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { startDate, endDate } = req.query as Record<string, string>;

    const now = new Date();
    const start = startDate ? new Date(startDate) : new Date(now.getFullYear(), now.getMonth(), 1);
    const end = endDate ? new Date(endDate) : new Date(now.getFullYear(), now.getMonth() + 1, 0, 23, 59, 59);

    const breakdown = await prisma.expense.groupBy({
      by: ['categoryId'],
      where: {
        userId: req.userId,
        date: { gte: start, lte: end },
      },
      _sum: { amount: true },
      _count: { id: true },
      orderBy: { _sum: { amount: 'desc' } },
    });

    const categoryIds = breakdown.map(b => b.categoryId);
    const categories = await prisma.category.findMany({
      where: { id: { in: categoryIds } },
    });
    const categoryMap = new Map(categories.map(c => [c.id, c]));

    const data = breakdown.map(b => ({
      category: categoryMap.get(b.categoryId),
      total: Math.round((b._sum.amount || 0) * 100) / 100,
      count: b._count.id,
    }));

    res.json({ breakdown: data });
  } catch (error) {
    console.error('Category breakdown error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

export default router;
