import { useEffect, useState } from 'react';
import {
  BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer,
  PieChart, Pie, Cell, AreaChart, Area, CartesianGrid,
} from 'recharts';
import { api } from '../lib/api';
import { formatCurrency } from '../lib/utils';
import { useUIStore } from '../stores/uiStore';
import { useAuthStore } from '../stores/authStore';
import { ChartSkeleton } from '../components/EmptyState';

export function Analytics() {
  const [monthlyTrend, setMonthlyTrend] = useState<{ month: string; amount: number }[]>([]);
  const [categoryBreakdown, setCategoryBreakdown] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const { addToast } = useUIStore();
  const { user } = useAuthStore();
  const currency = user?.currency || 'USD';

  useEffect(() => {
    Promise.all([
      api.getMonthlyTrend(),
      api.getCategoryBreakdown(),
    ]).then(([trend, breakdown]) => {
      setMonthlyTrend(trend.monthlyTrend);
      setCategoryBreakdown(breakdown.breakdown);
    }).catch(() => {
      addToast('Failed to load analytics', 'error');
    }).finally(() => {
      setLoading(false);
    });
  }, []);

  const totalSpent = categoryBreakdown.reduce((sum, b) => sum + b.total, 0);

  if (loading) {
    return (
      <div className="space-y-8">
        <div className="skeleton h-8 w-40" />
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <ChartSkeleton />
          <ChartSkeleton />
        </div>
        <ChartSkeleton />
      </div>
    );
  }

  return (
    <div className="space-y-8 pb-24 lg:pb-8">
      <div>
        <h1 className="text-2xl font-bold text-text">Analytics</h1>
        <p className="text-sm text-text-secondary mt-1">
          Detailed insights into your spending patterns over time
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Monthly Spending Trend */}
        <div className="card">
          <h3 className="text-base font-semibold text-text mb-6">
            Monthly Spending (12 Months)
          </h3>
          {monthlyTrend.length > 0 ? (
            <ResponsiveContainer width="100%" height={280}>
              <BarChart data={monthlyTrend} barCategoryGap="20%">
                <CartesianGrid
                  strokeDasharray="3 3"
                  stroke="var(--color-border-subtle)"
                  vertical={false}
                />
                <XAxis
                  dataKey="month"
                  stroke="var(--color-text-muted)"
                  fontSize={11}
                  tickLine={false}
                  axisLine={false}
                  tickFormatter={(val) => val.split(' ')[0]}
                />
                <YAxis
                  stroke="var(--color-text-muted)"
                  fontSize={11}
                  tickLine={false}
                  axisLine={false}
                  tickFormatter={(val) => `$${val}`}
                  width={55}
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
                  cursor={{ fill: 'var(--color-surface-hover)' }}
                />
                <Bar
                  dataKey="amount"
                  fill="#10B981"
                  radius={[6, 6, 0, 0]}
                  maxBarSize={40}
                />
              </BarChart>
            </ResponsiveContainer>
          ) : (
            <div className="h-[280px] flex items-center justify-center text-sm text-text-muted">
              No data available
            </div>
          )}
        </div>

        {/* Category Donut */}
        <div className="card">
          <h3 className="text-base font-semibold text-text mb-6">
            Spending by Category
          </h3>
          {categoryBreakdown.length > 0 ? (
            <>
              <ResponsiveContainer width="100%" height={200}>
                <PieChart>
                  <Pie
                    data={categoryBreakdown}
                    dataKey="total"
                    nameKey={(entry: any) => entry.category?.name}
                    cx="50%"
                    cy="50%"
                    innerRadius={55}
                    outerRadius={85}
                    strokeWidth={2}
                    stroke="var(--color-surface)"
                  >
                    {categoryBreakdown.map((entry, i) => (
                      <Cell key={i} fill={entry.category?.color || '#6B7280'} />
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

              {/* Category breakdown list */}
              <div className="space-y-4 mt-6">
                {categoryBreakdown.map((item, i) => {
                  const percent = totalSpent > 0 ? (item.total / totalSpent) * 100 : 0;
                  return (
                    <div key={i}>
                      <div className="flex items-center justify-between mb-2">
                        <div className="flex items-center gap-2.5">
                          <div
                            className="w-3 h-3 rounded-full"
                            style={{ backgroundColor: item.category?.color }}
                          />
                          <span className="text-sm font-medium text-text">
                            {item.category?.name}
                          </span>
                        </div>
                        <div className="flex items-center gap-3">
                          <span className="text-xs text-text-muted">
                            {percent.toFixed(1)}%
                          </span>
                          <span className="text-sm font-mono font-semibold text-text">
                            {formatCurrency(item.total, currency)}
                          </span>
                        </div>
                      </div>
                      <div className="progress-bar">
                        <div
                          className="progress-fill"
                          style={{
                            width: `${Math.min(percent, 100)}%`,
                            backgroundColor: item.category?.color,
                          }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </>
          ) : (
            <div className="h-[200px] flex items-center justify-center text-sm text-text-muted">
              No data available
            </div>
          )}
        </div>
      </div>

      {/* Spending Over Time - Area Chart */}
      <div className="card">
        <h3 className="text-base font-semibold text-text mb-6">
          Spending Trend Over Time
        </h3>
        {monthlyTrend.length > 0 ? (
          <ResponsiveContainer width="100%" height={260}>
            <AreaChart data={monthlyTrend}>
              <defs>
                <linearGradient id="areaGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#10B981" stopOpacity={0.25} />
                  <stop offset="95%" stopColor="#10B981" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid
                strokeDasharray="3 3"
                stroke="var(--color-border-subtle)"
                vertical={false}
              />
              <XAxis
                dataKey="month"
                stroke="var(--color-text-muted)"
                fontSize={11}
                tickLine={false}
                axisLine={false}
                tickFormatter={(val) => val.split(' ')[0]}
              />
              <YAxis
                stroke="var(--color-text-muted)"
                fontSize={11}
                tickLine={false}
                axisLine={false}
                tickFormatter={(val) => `$${val}`}
                width={55}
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
              />
              <Area
                type="monotone"
                dataKey="amount"
                stroke="#10B981"
                strokeWidth={2}
                fill="url(#areaGrad)"
              />
            </AreaChart>
          </ResponsiveContainer>
        ) : (
          <div className="h-[260px] flex items-center justify-center text-sm text-text-muted">
            No data available
          </div>
        )}
      </div>

      {/* Top Categories Summary */}
      {categoryBreakdown.length > 0 && (
        <div className="card">
          <h3 className="text-base font-semibold text-text mb-6">
            Top Spending Categories
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {categoryBreakdown.slice(0, 6).map((item, i) => (
              <div
                key={i}
                className="flex items-center gap-4 p-4 rounded-xl bg-surface-2 hover:bg-surface-hover transition-colors"
              >
                <div
                  className="w-3 h-10 rounded-full flex-shrink-0"
                  style={{ backgroundColor: item.category?.color }}
                />
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium text-text truncate">
                    {item.category?.name}
                  </p>
                  <p className="text-xs text-text-muted mt-0.5">
                    {item.count} transactions
                  </p>
                </div>
                <span className="text-sm font-mono font-semibold text-text">
                  {formatCurrency(item.total, currency)}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
