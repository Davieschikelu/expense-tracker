import { Router, Response } from 'express';
import { z } from 'zod';
import prisma from '../lib/prisma.js';
import { AuthRequest, authMiddleware } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';

const router = Router();

const categorySchema = z.object({
  name: z.string().min(1, 'Name is required').max(50),
  icon: z.string().optional().default('tag'),
  color: z.string().regex(/^#[0-9A-Fa-f]{6}$/, 'Invalid hex color').optional().default('#6B7280'),
});

// Get all categories for user
router.get('/', authMiddleware, async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const categories = await prisma.category.findMany({
      where: { userId: req.userId },
      orderBy: { name: 'asc' },
    });

    res.json({ categories });
  } catch (error) {
    console.error('Get categories error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Create custom category
router.post('/', authMiddleware, validate(categorySchema), async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { name, icon, color } = req.body;

    const existing = await prisma.category.findFirst({
      where: { name, userId: req.userId },
    });

    if (existing) {
      res.status(409).json({ error: 'Category already exists' });
      return;
    }

    const category = await prisma.category.create({
      data: { name, icon, color, isCustom: true, userId: req.userId! },
    });

    res.status(201).json({ category });
  } catch (error) {
    console.error('Create category error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Update category
router.put('/:id', authMiddleware, async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const existing = await prisma.category.findFirst({
      where: { id: req.params.id, userId: req.userId },
    });

    if (!existing) {
      res.status(404).json({ error: 'Category not found' });
      return;
    }

    const { name, icon, color } = req.body;

    const category = await prisma.category.update({
      where: { id: req.params.id },
      data: {
        ...(name !== undefined && { name }),
        ...(icon !== undefined && { icon }),
        ...(color !== undefined && { color }),
      },
    });

    res.json({ category });
  } catch (error) {
    console.error('Update category error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Delete category (only custom ones with no expenses)
router.delete('/:id', authMiddleware, async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const existing = await prisma.category.findFirst({
      where: { id: req.params.id, userId: req.userId },
    });

    if (!existing) {
      res.status(404).json({ error: 'Category not found' });
      return;
    }

    const expenseCount = await prisma.expense.count({
      where: { categoryId: req.params.id },
    });

    if (expenseCount > 0) {
      res.status(400).json({
        error: 'Cannot delete category with expenses. Reassign expenses first.',
      });
      return;
    }

    await prisma.category.delete({ where: { id: req.params.id } });

    res.json({ message: 'Category deleted' });
  } catch (error) {
    console.error('Delete category error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

export default router;
