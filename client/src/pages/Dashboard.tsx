import { useEffect, useState } from 'react';
import {
  TrendingUp, TrendingDown, Plus, Wallet, BarChart3, Receipt,
} from 'lucide-react';
import {
  AreaChart, Area, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid,
  PieChart, Pie, Cell,
} from 'recharts';
import { api } from '../lib/api';
import { formatCurrency, formatCompactCurrency, formatDateShort, formatRelativeDate } from '../lib/utils';
import { Link } from 'react-router-dom';
import { useUIStore } from '../stores/uiStore';
import { useAuthStore } from '../stores/authStore';
import { CategoryIcon } from '../components/CategoryIcon';
import { Modal } from '../components/Modal';
import { ExpenseForm } from '../components/ExpenseForm';
import { EmptyState, CardSkeleton, ChartSkeleton } from '../components/EmptyState';
import type { DashboardStats } from '../lib/types';

function greeting() {
  const h = new Date().getHours();
  if (h < 12) return 'Good morning';
  if (h < 17) return 'Good afternoon';
  return 'Good evening';
}

export function Dashboard() {
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [showAddModal, setShowAddModal] = useState(false);
  const { addToast } = useUIStore();
  const { user } = useAuthStore();

  const fetchStats = async () => {
    try {
      const data = await api.getDashboard();
      setStats(data);
    } catch (err: any) {
      addToast('Failed to load dashboard', 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchStats();
  }, []);

  const currency = user?.currency || 'USD';

  if (loading) {
    return (
      <div className="space-y-8">
        <div>
          <div className="skeleton h-8 w-48 mb-2" />
          <div className="skeleton h-4 w-64" />
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          <CardSkeleton />
          <CardSkeleton />
          <CardSkeleton />
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2"><ChartSkeleton /></div>
          <ChartSkeleton />
        </div>
      </div>
    );
  }

  const changeIsPositive = (stats?.currentMonth.percentChange || 0) > 0;

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex items-center justify-between gap-4 animate-fade-in">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.14em] text-text-muted">
            {new Date().toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' })}
          </p>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-text mt-1">
            {greeting()}{user?.displayName ? `, ${user.displayName.split(' ')[0]}` : ''}
          </h1>
        </div>
        <button
          onClick={() => setShowAddModal(true)}
          className="btn btn-primary hidden lg:inline-flex"
        >
          <Plus size={18} />
          <span>Add Expense</span>
        </button>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
        {/* Total Spent */}
        <div className="card card-hero sm:col-span-2 lg:col-span-1">
          <div className="relative z-10">
            <div className="flex items-center justify-between mb-4">
              <span className="text-sm font-semibold text-white/85">Spent this month</span>
              <div className="w-10 h-10 rounded-xl bg-white/20 ring-1 ring-white/30 flex items-center justify-center">
                <Wallet size={20} className="text-white" />
              </div>
            </div>
            <p className="text-4xl font-extrabold font-mono text-white">
              {formatCurrency(stats?.currentMonth.total || 0, currency)}
            </p>
            <div className="inline-flex items-center gap-1.5 mt-4 px-2.5 py-1 rounded-full bg-black/20 text-white">
              {changeIsPositive ? <TrendingUp size={14} /> : <TrendingDown size={14} />}
              <span className="text-xs font-bold">
                {Math.abs(stats?.currentMonth.percentChange || 0)}%
              </span>
              <span className="text-xs text-white/80">
                {changeIsPositive ? 'more' : 'less'} than last month
              </span>
            </div>
          </div>
        </div>

        {/* Last Month */}
        <div className="card">
          <div className="flex items-center justify-between mb-4">
            <span className="text-sm font-medium text-text-secondary">Last Month</span>
            <div className="w-10 h-10 rounded-xl bg-surface-2 flex items-center justify-center">
              <BarChart3 size={20} className="text-text-secondary" />
            </div>
          </div>
          <p className="text-3xl font-bold font-mono text-text">
            {formatCurrency(stats?.lastMonth.total || 0, currency)}
          </p>
          <p className="text-xs text-text-muted mt-3">Previous period total</p>
        </div>

        {/* Transactions */}
        <div className="card">
          <div className="flex items-center justify-between mb-4">
            <span className="text-sm font-medium text-text-secondary">Transactions</span>
            <div className="w-10 h-10 rounded-xl bg-surface-2 flex items-center justify-center">
              <Receipt size={20} className="text-accent" />
            </div>
          </div>
          <p className="text-3xl font-bold font-mono text-text">
            {stats?.currentMonth.count || 0}
          </p>
          <p className="text-xs text-text-muted mt-3">
            {stats?.totalExpenses || 0} lifetime transactions
          </p>
        </div>
      </div>

      {/* Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Spending Trend */}
        <div className="card lg:col-span-2">
          <h3 className="text-base font-semibold text-text mb-6">
            Spending Trend (30 Days)
          </h3>
          {stats?.dailyTrend && stats.dailyTrend.length > 0 ? (
            <ResponsiveContainer width="100%" height={240}>
              <AreaChart data={stats.dailyTrend}>
                <defs>
                  <linearGradient id="colorAmount" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#10B981" stopOpacity={0.35} />
                    <stop offset="100%" stopColor="#6366F1" stopOpacity={0} />
                  </linearGradient>
                  <linearGradient id="strokeAmount" x1="0" y1="0" x2="1" y2="0">
                    <stop offset="0%" stopColor="#10B981" />
                    <stop offset="100%" stopColor="#6366F1" />
                  </linearGradient>
                </defs>
                <CartesianGrid vertical={false} stroke="var(--color-border-subtle)" strokeDasharray="4 4" />
                <XAxis
                  dataKey="date"
                  tickFormatter={(val) => {
                    const d = new Date(val);
                    return `${d.getMonth() + 1}/${d.getDate()}`;
                  }}
                  stroke="var(--color-text-muted)"
                  fontSize={11}
                  tickLine={false}
                  axisLine={false}
                  interval="preserveStartEnd"
                />
                <YAxis
                  stroke="var(--color-text-muted)"
                  fontSize={11}
                  tickLine={false}
                  axisLine={false}
                  tickFormatter={(val) => formatCompactCurrency(Number(val), currency)}
                  width={56}
                />
                <Tooltip
                  contentStyle={{
                    background: 'var(--color-surface)',
                    border: '1px solid var(--color-border)',
                    borderRadius: '12px',
                    fontSize: '13px',
                    color: 'var(--color-text)',
                  }}
                  formatter={(value) => [formatCurrency(Number(value), currency), 'Spent']}
                  labelFormatter={(label) => formatDateShort(String(label))}
                />
                <Area
                  type="monotone"
                  dataKey="amount"
                  stroke="url(#strokeAmount)"
                  strokeWidth={2.5}
                  fill="url(#colorAmount)"
                  activeDot={{ r: 5, strokeWidth: 0, fill: '#10B981' }}
                />
              </AreaChart>
            </ResponsiveContainer>
          ) : (
            <div className="h-[240px] flex items-center justify-center text-sm text-text-muted">
              No spending data yet
            </div>
          )}
        </div>

        {/* Category Breakdown */}
        <div className="card">
          <h3 className="text-base font-semibold text-text mb-6">
            By Category
          </h3>
          {stats?.categoryBreakdown && stats.categoryBreakdown.length > 0 ? (
            <>
              <ResponsiveContainer width="100%" height={170}>
                <PieChart>
                  <Pie
                    data={stats.categoryBreakdown}
                    dataKey="total"
                    nameKey={(entry: any) => entry.category?.name}
                    cx="50%"
                    cy="50%"
                    innerRadius={45}
                    outerRadius={70}
                    strokeWidth={2}
                    stroke="var(--color-surface)"
                  >
                    {stats.categoryBreakdown.map((entry, i) => (
                      <Cell
                        key={i}
                        fill={entry.category?.color || '#6B7280'}
                      />
                    ))}
                  </Pie>
                  <Tooltip
                    contentStyle={{
                      background: 'var(--color-surface)',
                      border: '1px solid var(--color-border)',
                      borderRadius: '12px',
                      fontSize: '12px',
                      color: 'var(--color-text)',
                    }}
                    formatter={(value) => [formatCurrency(Number(value), currency)]}
                  />
                </PieChart>
              </ResponsiveContainer>
              <div className="space-y-3 mt-4">
                {stats.categoryBreakdown.slice(0, 4).map((item, i) => (
                  <div key={i} className="flex items-center justify-between">
                    <div className="flex items-center gap-2.5">
                      <div
                        className="w-3 h-3 rounded-full flex-shrink-0"
                        style={{ backgroundColor: item.category?.color }}
                      />
                      <span className="text-xs font-medium text-text-secondary truncate">
                        {item.category?.name}
                      </span>
                    </div>
                    <span className="text-xs font-mono font-semibold text-text">
                      {formatCurrency(item.total, currency)}
                    </span>
                  </div>
                ))}
              </div>
            </>
          ) : (
            <div className="h-[200px] flex items-center justify-center text-sm text-text-muted">
              No data yet
            </div>
          )}
        </div>
      </div>

      {/* Recent Transactions */}
      <div className="card card-flush">
        <div className="flex items-center justify-between px-6 pt-6 pb-4 border-b border-border-subtle">
          <h3 className="text-base font-semibold text-text">Recent Transactions</h3>
          <Link to="/transactions" className="text-xs font-semibold text-accent hover:underline">
            View all
          </Link>
        </div>
        {stats?.recentTransactions && stats.recentTransactions.length > 0 ? (
          <div className="divide-y divide-border-subtle">
            {stats.recentTransactions.map((tx) => (
              <div
                key={tx.id}
                className="flex items-center gap-4 px-6 py-4 hover:bg-surface-hover transition-colors"
              >
                <CategoryIcon
                  icon={tx.category?.icon || 'tag'}
                  color={tx.category?.color || '#6B7280'}
                  size="md"
                />
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium text-text truncate">
                    {tx.description || tx.category?.name || 'Expense'}
                  </p>
                  <p className="text-xs text-text-muted mt-0.5">
                    {formatRelativeDate(tx.date)} · {tx.paymentMethod}
                  </p>
                </div>
                <span className="text-sm font-mono font-semibold text-text">
                  -{formatCurrency(tx.amount, currency)}
                </span>
              </div>
            ))}
          </div>
        ) : (
          <div className="p-6">
            <EmptyState
              title="No transactions yet"
              description="Add your first expense to start tracking"
              action={
                <button onClick={() => setShowAddModal(true)} className="btn btn-primary btn-sm">
                  <Plus size={16} /> Add Expense
                </button>
              }
            />
          </div>
        )}
      </div>

      {/* FAB for mobile */}
      <button
        onClick={() => setShowAddModal(true)}
        className="lg:hidden fixed right-5 bottom-[calc(96px+env(safe-area-inset-bottom))] w-14 h-14 rounded-full brand-mark text-white flex items-center justify-center animate-pulse-glow z-30 hover:bg-accent-hover active:scale-95 transition-transform"
        aria-label="Add expense"
      >
        <Plus size={24} />
      </button>

      {/* Add Expense Modal */}
      <Modal
        isOpen={showAddModal}
        onClose={() => setShowAddModal(false)}
        title="Add Expense"
      >
        <ExpenseForm
          onSaved={() => {
            setShowAddModal(false);
            fetchStats();
          }}
          onCancel={() => setShowAddModal(false)}
        />
      </Modal>
    </div>
  );
}
