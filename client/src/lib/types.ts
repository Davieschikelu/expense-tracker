/* ===== SHARED TYPES ===== */

export interface User {
  id: string;
  email: string;
  displayName: string | null;
  currency: string;
  createdAt?: string;
}

export interface Category {
  id: string;
  name: string;
  icon: string;
  color: string;
  isCustom: boolean;
  userId: string | null;
}

export interface Expense {
  id: string;
  amount: number;
  description: string | null;
  note: string | null;
  date: string;
  paymentMethod: string;
  categoryId: string;
  category: Category;
  userId: string;
  createdAt: string;
  updatedAt: string;
}

export interface Budget {
  id: string;
  amount: number;
  month: number;
  year: number;
  categoryId: string;
  category: Category;
  userId: string;
  spent?: number;
  remaining?: number;
  percentUsed?: number;
}

export interface Contribution {
  id: string;
  amount: number;
  date: string;
  note: string | null;
  goalId: string;
  userId: string;
  createdAt: string;
}

export interface Goal {
  id: string;
  name: string;
  targetAmount: number;
  targetDate: string | null;
  status: 'ACTIVE' | 'COMPLETED';
  userId: string;
  createdAt: string;
  updatedAt: string;
  contributions: Contribution[];
  totalSaved: number;
  remaining: number;
  percentComplete: number;
}

export interface Pagination {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

export interface DashboardStats {
  currentMonth: {
    total: number;
    count: number;
    percentChange: number;
  };
  lastMonth: {
    total: number;
  };
  categoryBreakdown: {
    categoryId: string;
    category: Category;
    total: number;
    count: number;
  }[];
  recentTransactions: Expense[];
  dailyTrend: { date: string; amount: number }[];
  totalExpenses: number;
}

export interface ExpenseFilters {
  categoryId?: string;
  startDate?: string;
  endDate?: string;
  minAmount?: string;
  maxAmount?: string;
  search?: string;
  sortBy?: 'date' | 'amount' | 'createdAt';
  sortOrder?: 'asc' | 'desc';
}

export type ToastType = 'success' | 'error' | 'info' | 'warning';

export interface Toast {
  id: string;
  message: string;
  type: ToastType;
}
