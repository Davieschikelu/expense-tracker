import prisma from './lib/prisma.js';
import bcrypt from 'bcryptjs';

// Local development only: creates a sample account with example data.
// It does nothing unless run with --sample (`npm run db:seed`), so production never gets it.
async function seed() {
  if (!process.argv.includes('--sample')) {
    console.log('ℹ️  No sample data created (run with --sample for local development).');
    return;
  }

  console.log('🌱 Seeding local sample data...');

  const passwordHash = await bcrypt.hash('sample123', 12);
  const user = await prisma.user.upsert({
    where: { email: 'alex@spendwise.local' },
    update: {},
    create: {
      email: 'alex@spendwise.local',
      passwordHash,
      displayName: 'Alex',
      currency: 'USD',
    },
  });

  console.log(`✅ User created: ${user.email}`);

  // Create default categories
  const defaultCategories = [
    { name: 'Food & Dining', icon: 'utensils', color: '#F59E0B' },
    { name: 'Transport', icon: 'car', color: '#3B82F6' },
    { name: 'Housing', icon: 'home', color: '#8B5CF6' },
    { name: 'Utilities', icon: 'zap', color: '#F97316' },
    { name: 'Entertainment', icon: 'film', color: '#EC4899' },
    { name: 'Shopping', icon: 'shopping-bag', color: '#14B8A6' },
    { name: 'Health', icon: 'heart', color: '#EF4444' },
    { name: 'Education', icon: 'book-open', color: '#6366F1' },
    { name: 'Subscriptions', icon: 'repeat', color: '#A855F7' },
    { name: 'Other', icon: 'more-horizontal', color: '#6B7280' },
  ];

  const categories = [];
  for (const cat of defaultCategories) {
    const category = await prisma.category.upsert({
      where: { name_userId: { name: cat.name, userId: user.id } },
      update: {},
      create: {
        ...cat,
        userId: user.id,
        isCustom: false,
      },
    });
    categories.push(category);
  }

  console.log(`✅ ${categories.length} categories created`);

  // Create sample expenses for the last 60 days
  const sampleExpenses = [
    { description: 'Grocery store', categoryIdx: 0, amount: 85.50, daysAgo: 1 },
    { description: 'Uber ride', categoryIdx: 1, amount: 24.00, daysAgo: 1 },
    { description: 'Monthly rent', categoryIdx: 2, amount: 1500.00, daysAgo: 2 },
    { description: 'Electric bill', categoryIdx: 3, amount: 120.00, daysAgo: 3 },
    { description: 'Netflix subscription', categoryIdx: 8, amount: 15.99, daysAgo: 4 },
    { description: 'Coffee shop', categoryIdx: 0, amount: 6.50, daysAgo: 4 },
    { description: 'Gas station', categoryIdx: 1, amount: 45.00, daysAgo: 5 },
    { description: 'Movie tickets', categoryIdx: 4, amount: 32.00, daysAgo: 6 },
    { description: 'New shoes', categoryIdx: 5, amount: 89.99, daysAgo: 7 },
    { description: 'Pharmacy', categoryIdx: 6, amount: 28.50, daysAgo: 8 },
    { description: 'Online course', categoryIdx: 7, amount: 49.99, daysAgo: 9 },
    { description: 'Restaurant dinner', categoryIdx: 0, amount: 65.00, daysAgo: 10 },
    { description: 'Bus pass', categoryIdx: 1, amount: 50.00, daysAgo: 12 },
    { description: 'Water bill', categoryIdx: 3, amount: 35.00, daysAgo: 14 },
    { description: 'Spotify', categoryIdx: 8, amount: 9.99, daysAgo: 15 },
    { description: 'Lunch', categoryIdx: 0, amount: 18.00, daysAgo: 16 },
    { description: 'Gym membership', categoryIdx: 6, amount: 39.99, daysAgo: 18 },
    { description: 'Book purchase', categoryIdx: 7, amount: 24.99, daysAgo: 20 },
    { description: 'Clothing', categoryIdx: 5, amount: 120.00, daysAgo: 22 },
    { description: 'Concert tickets', categoryIdx: 4, amount: 75.00, daysAgo: 25 },
    { description: 'Takeout food', categoryIdx: 0, amount: 42.00, daysAgo: 27 },
    { description: 'Taxi', categoryIdx: 1, amount: 18.50, daysAgo: 28 },
    { description: 'Internet bill', categoryIdx: 3, amount: 79.99, daysAgo: 30 },
    { description: 'Last month rent', categoryIdx: 2, amount: 1500.00, daysAgo: 32 },
    { description: 'Grocery run', categoryIdx: 0, amount: 95.00, daysAgo: 33 },
    { description: 'Amazon purchase', categoryIdx: 5, amount: 67.00, daysAgo: 35 },
    { description: 'Doctor visit', categoryIdx: 6, amount: 150.00, daysAgo: 37 },
    { description: 'Parking', categoryIdx: 1, amount: 12.00, daysAgo: 40 },
    { description: 'Dinner date', categoryIdx: 0, amount: 88.00, daysAgo: 42 },
    { description: 'Cloud storage', categoryIdx: 8, amount: 2.99, daysAgo: 45 },
  ];

  // Only add sample expenses once, so the seed is safe to run on every deploy
  const existingExpenses = await prisma.expense.count({ where: { userId: user.id } });
  for (const expense of existingExpenses > 0 ? [] : sampleExpenses) {
    const date = new Date();
    date.setDate(date.getDate() - expense.daysAgo);
    date.setHours(12, 0, 0, 0);

    await prisma.expense.create({
      data: {
        amount: expense.amount,
        description: expense.description,
        date,
        categoryId: categories[expense.categoryIdx].id,
        userId: user.id,
        paymentMethod: Math.random() > 0.5 ? 'card' : 'cash',
      },
    });
  }

  console.log(existingExpenses > 0
    ? '⏭️  Sample expenses already present, skipped'
    : `✅ ${sampleExpenses.length} sample expenses created`);

  // Create sample budgets for current month
  const now = new Date();
  const budgetData = [
    { categoryIdx: 0, amount: 400 },
    { categoryIdx: 1, amount: 200 },
    { categoryIdx: 4, amount: 150 },
    { categoryIdx: 5, amount: 300 },
    { categoryIdx: 8, amount: 50 },
  ];

  for (const b of budgetData) {
    await prisma.budget.upsert({
      where: {
        userId_categoryId_month_year: {
          userId: user.id,
          categoryId: categories[b.categoryIdx].id,
          month: now.getMonth() + 1,
          year: now.getFullYear(),
        },
      },
      update: { amount: b.amount },
      create: {
        amount: b.amount,
        month: now.getMonth() + 1,
        year: now.getFullYear(),
        categoryId: categories[b.categoryIdx].id,
        userId: user.id,
      },
    });
  }

  console.log(`✅ ${budgetData.length} budgets created`);
  console.log('🎉 Seed complete!');
}

seed()
  .catch(e => {
    console.error('Seed error:', e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
