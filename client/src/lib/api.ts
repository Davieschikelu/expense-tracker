const API_BASE = import.meta.env.VITE_API_URL || '/api';

class ApiClient {
  private getToken(): string | null {
    try {
      const stored = localStorage.getItem('expense-auth');
      if (stored) {
        const parsed = JSON.parse(stored);
        return parsed?.state?.token || null;
      }
    } catch {
      return null;
    }
    return null;
  }

  private async request<T>(
    endpoint: string,
    options: RequestInit = {}
  ): Promise<T> {
    const token = this.getToken();
    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
      ...(options.headers as Record<string, string>),
    };

    if (token) {
      headers['Authorization'] = `Bearer ${token}`;
    }

    const response = await fetch(`${API_BASE}${endpoint}`, {
      ...options,
      headers,
    });

    if (!response.ok) {
      const error = await response.json().catch(() => ({ error: 'Request failed' }));
      throw new Error(error.error || `HTTP ${response.status}`);
    }

    return response.json();
  }

  // Auth
  async register(email: string, password: string, displayName?: string) {
    return this.request<{ user: any; token: string }>('/auth/register', {
      method: 'POST',
      body: JSON.stringify({ email, password, displayName }),
    });
  }

  async login(email: string, password: string) {
    return this.request<{ user: any; token: string }>('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    });
  }

  async getMe() {
    return this.request<{ user: any }>('/auth/me');
  }

  async updateMe(data: { displayName?: string; currency?: string }) {
    return this.request<{ user: any }>('/auth/me', {
      method: 'PATCH',
      body: JSON.stringify(data),
    });
  }

  // Expenses
  async getExpenses(params: Record<string, string> = {}) {
    const query = new URLSearchParams(params).toString();
    return this.request<{ expenses: any[]; pagination: any }>(
      `/expenses${query ? `?${query}` : ''}`
    );
  }

  async getExpense(id: string) {
    return this.request<{ expense: any }>(`/expenses/${id}`);
  }

  async createExpense(data: {
    amount: number;
    description?: string;
    note?: string;
    date: string;
    paymentMethod?: string;
    categoryId: string;
  }) {
    return this.request<{ expense: any }>('/expenses', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  }

  async updateExpense(id: string, data: Record<string, any>) {
    return this.request<{ expense: any }>(`/expenses/${id}`, {
      method: 'PUT',
      body: JSON.stringify(data),
    });
  }

  async deleteExpense(id: string) {
    return this.request<{ message: string }>(`/expenses/${id}`, {
      method: 'DELETE',
    });
  }

  async bulkDeleteExpenses(ids: string[]) {
    return this.request<{ deleted: number }>('/expenses/bulk-delete', {
      method: 'POST',
      body: JSON.stringify({ ids }),
    });
  }

  // Categories
  async getCategories() {
    return this.request<{ categories: any[] }>('/categories');
  }

  async createCategory(data: { name: string; icon?: string; color?: string }) {
    return this.request<{ category: any }>('/categories', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  }

  async updateCategory(id: string, data: Record<string, any>) {
    return this.request<{ category: any }>(`/categories/${id}`, {
      method: 'PUT',
      body: JSON.stringify(data),
    });
  }

  async deleteCategory(id: string) {
    return this.request<{ message: string }>(`/categories/${id}`, {
      method: 'DELETE',
    });
  }

  // Budgets
  async getBudgets(month?: number, year?: number) {
    const params: Record<string, string> = {};
    if (month) params.month = String(month);
    if (year) params.year = String(year);
    const query = new URLSearchParams(params).toString();
    return this.request<{ budgets: any[] }>(`/budgets${query ? `?${query}` : ''}`);
  }

  async upsertBudget(data: {
    amount: number;
    month: number;
    year: number;
    categoryId: string;
  }) {
    return this.request<{ budget: any }>('/budgets', {
      method: 'PUT',
      body: JSON.stringify(data),
    });
  }

  async deleteBudget(id: string) {
    return this.request<{ message: string }>(`/budgets/${id}`, {
      method: 'DELETE',
    });
  }

  // Stats
  async getDashboard() {
    return this.request<any>('/stats/dashboard');
  }

  async getMonthlyTrend() {
    return this.request<{ monthlyTrend: { month: string; amount: number }[] }>(
      '/stats/monthly-trend'
    );
  }

  async getCategoryBreakdown(startDate?: string, endDate?: string) {
    const params: Record<string, string> = {};
    if (startDate) params.startDate = startDate;
    if (endDate) params.endDate = endDate;
    const query = new URLSearchParams(params).toString();
    return this.request<{ breakdown: any[] }>(
      `/stats/category-breakdown${query ? `?${query}` : ''}`
    );
  }

  // Goals & Savings
  async getGoals() {
    return this.request<{ goals: any[] }>('/goals');
  }

  async createGoal(data: { name: string; targetAmount: number; targetDate?: string | null }) {
    return this.request<{ goal: any }>('/goals', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  }

  async updateGoal(id: string, data: { name: string; targetAmount: number; targetDate?: string | null }) {
    return this.request<{ goal: any }>(`/goals/${id}`, {
      method: 'PUT',
      body: JSON.stringify(data),
    });
  }

  async deleteGoal(id: string) {
    return this.request<{ message: string }>(`/goals/${id}`, {
      method: 'DELETE',
    });
  }

  async addContribution(
    goalId: string,
    data: { amount: number; date?: string; note?: string; logAsExpense?: boolean }
  ) {
    return this.request<{ contribution: any }>(`/goals/${goalId}/contributions`, {
      method: 'POST',
      body: JSON.stringify(data),
    });
  }

  async deleteContribution(contributionId: string) {
    return this.request<{ message: string }>(`/goals/contributions/${contributionId}`, {
      method: 'DELETE',
    });
  }
}

export const api = new ApiClient();
