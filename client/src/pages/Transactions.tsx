import { useEffect, useState, useCallback } from 'react';
import {
  Plus, Search, SlidersHorizontal, Trash2, Edit3,
  ChevronLeft, ChevronRight, X, CheckSquare, Square,
} from 'lucide-react';
import { api } from '../lib/api';
import { formatCurrency, formatDate } from '../lib/utils';
import { useUIStore } from '../stores/uiStore';
import { useAuthStore } from '../stores/authStore';
import { CategoryIcon } from '../components/CategoryIcon';
import { Modal, ConfirmDialog } from '../components/Modal';
import { ExpenseForm } from '../components/ExpenseForm';
import { EmptyState, TransactionSkeleton } from '../components/EmptyState';
import type { Expense, Category, Pagination } from '../lib/types';

export function Transactions() {
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [pagination, setPagination] = useState<Pagination>({ page: 1, limit: 20, total: 0, totalPages: 0 });
  const [loading, setLoading] = useState(true);
  const [showFilters, setShowFilters] = useState(false);
  const [showAddModal, setShowAddModal] = useState(false);
  const [editingExpense, setEditingExpense] = useState<Expense | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Expense | null>(null);
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [showBulkDelete, setShowBulkDelete] = useState(false);

  const [filters, setFilters] = useState({
    search: '',
    categoryId: '',
    startDate: '',
    endDate: '',
    sortBy: 'date' as 'date' | 'amount',
    sortOrder: 'desc' as 'asc' | 'desc',
  });

  const { addToast } = useUIStore();
  const { user } = useAuthStore();
  const currency = user?.currency || 'USD';

  const fetchExpenses = useCallback(async (page = 1) => {
    setLoading(true);
    try {
      const params: Record<string, string> = {
        page: String(page),
        limit: '20',
        sortBy: filters.sortBy,
        sortOrder: filters.sortOrder,
      };
      if (filters.search) params.search = filters.search;
      if (filters.categoryId) params.categoryId = filters.categoryId;
      if (filters.startDate) params.startDate = filters.startDate;
      if (filters.endDate) params.endDate = filters.endDate;

      const res = await api.getExpenses(params);
      setExpenses(res.expenses);
      setPagination(res.pagination);
    } catch (err: any) {
      addToast('Failed to load transactions', 'error');
    } finally {
      setLoading(false);
    }
  }, [filters]);

  useEffect(() => {
    fetchExpenses();
  }, [fetchExpenses]);

  useEffect(() => {
    api.getCategories().then(res => setCategories(res.categories));
  }, []);

  const handleDelete = async (expense: Expense) => {
    try {
      await api.deleteExpense(expense.id);
      addToast('Expense deleted', 'success');
      fetchExpenses(pagination.page);
    } catch {
      addToast('Failed to delete expense', 'error');
    }
  };

  const handleBulkDelete = async () => {
    try {
      await api.bulkDeleteExpenses(Array.from(selectedIds));
      addToast(`${selectedIds.size} expenses deleted`, 'success');
      setSelectedIds(new Set());
      fetchExpenses();
    } catch {
      addToast('Failed to delete expenses', 'error');
    }
  };

  const toggleSelect = (id: string) => {
    setSelectedIds(prev => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const toggleSelectAll = () => {
    if (selectedIds.size === expenses.length) {
      setSelectedIds(new Set());
    } else {
      setSelectedIds(new Set(expenses.map(e => e.id)));
    }
  };

  return (
    <div className="space-y-5 pb-20 lg:pb-0">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-text">Transactions</h1>
          <p className="text-sm text-text-secondary mt-1">
            {pagination.total} total transactions
          </p>
        </div>
        <button onClick={() => setShowAddModal(true)} className="btn btn-primary">
          <Plus size={18} />
          <span className="hidden sm:inline">Add Expense</span>
        </button>
      </div>

      {/* Search + Filter bar */}
      <div className="flex gap-3 flex-col sm:flex-row">
        <div className="relative flex-1">
          <Search
            size={16}
            className="absolute left-3.5 top-1/2 -translate-y-1/2 text-text-muted"
          />
          <input
            type="text"
            value={filters.search}
            onChange={(e) => setFilters(f => ({ ...f, search: e.target.value }))}
            placeholder="Search transactions..."
            className="input-field pl-10"
          />
        </div>
        <button
          onClick={() => setShowFilters(!showFilters)}
          className={`btn ${showFilters ? 'btn-primary' : 'btn-secondary'}`}
        >
          <SlidersHorizontal size={16} />
          Filters
        </button>
      </div>

      {/* Expanded Filters */}
      {showFilters && (
        <div className="card p-4 animate-slide-down">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div>
              <label className="input-label">Category</label>
              <select
                value={filters.categoryId}
                onChange={e => setFilters(f => ({ ...f, categoryId: e.target.value }))}
                className="input-field"
              >
                <option value="">All Categories</option>
                {categories.map(cat => (
                  <option key={cat.id} value={cat.id}>{cat.name}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="input-label">From</label>
              <input
                type="date"
                value={filters.startDate}
                onChange={e => setFilters(f => ({ ...f, startDate: e.target.value }))}
                className="input-field"
              />
            </div>
            <div>
              <label className="input-label">To</label>
              <input
                type="date"
                value={filters.endDate}
                onChange={e => setFilters(f => ({ ...f, endDate: e.target.value }))}
                className="input-field"
              />
            </div>
            <div>
              <label className="input-label">Sort By</label>
              <div className="flex gap-2">
                <select
                  value={filters.sortBy}
                  onChange={e => setFilters(f => ({ ...f, sortBy: e.target.value as any }))}
                  className="input-field flex-1"
                >
                  <option value="date">Date</option>
                  <option value="amount">Amount</option>
                </select>
                <button
                  onClick={() => setFilters(f => ({ ...f, sortOrder: f.sortOrder === 'asc' ? 'desc' : 'asc' }))}
                  className="btn btn-secondary btn-icon"
                  title={filters.sortOrder === 'asc' ? 'Ascending' : 'Descending'}
                >
                  {filters.sortOrder === 'asc' ? '↑' : '↓'}
                </button>
              </div>
            </div>
          </div>
          <div className="flex justify-end mt-3">
            <button
              onClick={() => setFilters({ search: '', categoryId: '', startDate: '', endDate: '', sortBy: 'date', sortOrder: 'desc' })}
              className="btn btn-ghost btn-sm"
            >
              <X size={14} /> Clear Filters
            </button>
          </div>
        </div>
      )}

      {/* Bulk actions */}
      {selectedIds.size > 0 && (
        <div className="card flex items-center justify-between px-4 py-3 animate-slide-down">
          <span className="text-sm text-text-secondary">
            {selectedIds.size} selected
          </span>
          <div className="flex gap-2">
            <button onClick={() => setSelectedIds(new Set())} className="btn btn-ghost btn-sm">
              Clear
            </button>
            <button onClick={() => setShowBulkDelete(true)} className="btn btn-danger btn-sm">
              <Trash2 size={14} /> Delete
            </button>
          </div>
        </div>
      )}

      {/* Transaction List Card */}
      <div className="card overflow-hidden">
        {loading ? (
          <div className="divide-y divide-border-subtle">
            {Array.from({ length: 8 }).map((_, i) => (
              <TransactionSkeleton key={i} />
            ))}
          </div>
        ) : expenses.length === 0 ? (
          <EmptyState
            title="No transactions found"
            description={filters.search || filters.categoryId ? 'Try adjusting your filters' : 'Add your first expense to get started'}
            action={
              !filters.search && !filters.categoryId ? (
                <button onClick={() => setShowAddModal(true)} className="btn btn-primary btn-sm">
                  <Plus size={16} /> Add Expense
                </button>
              ) : undefined
            }
          />
        ) : (
          <div className="overflow-x-auto">
            <div className="min-w-[640px]">
              {/* Select All header */}
              <div className="flex items-center gap-3 px-5 py-3 border-b border-border-subtle bg-surface-2">
                <button onClick={toggleSelectAll} className="btn-ghost btn-icon flex-shrink-0">
                  {selectedIds.size === expenses.length ? (
                    <CheckSquare size={16} className="text-accent" />
                  ) : (
                    <Square size={16} className="text-text-muted" />
                  )}
                </button>
                <span className="text-xs font-medium text-text-muted flex-1">Description</span>
                <span className="text-xs font-medium text-text-muted w-32 text-right">Category</span>
                <span className="text-xs font-medium text-text-muted w-28 text-right">Date</span>
                <span className="text-xs font-medium text-text-muted w-28 text-right">Amount</span>
                <span className="w-16" />
              </div>

              <div className="divide-y divide-border-subtle">
                {expenses.map((expense) => (
                  <div
                    key={expense.id}
                    className={`flex items-center gap-3 px-5 py-3.5 hover:bg-surface-hover transition-colors ${
                      selectedIds.has(expense.id) ? 'bg-accent-glow' : ''
                    }`}
                  >
                    <button onClick={() => toggleSelect(expense.id)} className="btn-ghost btn-icon flex-shrink-0">
                      {selectedIds.has(expense.id) ? (
                        <CheckSquare size={16} className="text-accent" />
                      ) : (
                        <Square size={16} className="text-text-muted" />
                      )}
                    </button>

                    <CategoryIcon
                      icon={expense.category?.icon || 'tag'}
                      color={expense.category?.color || '#6B7280'}
                      size="sm"
                    />

                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium text-text truncate">
                        {expense.description || expense.category?.name || 'Expense'}
                      </p>
                      <p className="text-xs text-text-muted">
                        {expense.paymentMethod}
                      </p>
                    </div>

                    <span className="text-xs text-text-secondary w-32 text-right truncate">
                      {expense.category?.name}
                    </span>

                    <span className="text-xs text-text-muted w-28 text-right">
                      {formatDate(expense.date, { month: 'short', day: 'numeric', year: 'numeric' })}
                    </span>

                    <span className="text-sm font-mono font-semibold text-text w-28 text-right">
                      {formatCurrency(expense.amount, currency)}
                    </span>

                    <div className="flex gap-1 w-16 justify-end flex-shrink-0">
                      <button
                        onClick={() => setEditingExpense(expense)}
                        className="btn-ghost btn-icon"
                        title="Edit"
                      >
                        <Edit3 size={14} />
                      </button>
                      <button
                        onClick={() => setDeleteTarget(expense)}
                        className="btn-ghost btn-icon text-danger"
                        title="Delete"
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Pagination */}
      {pagination.totalPages > 1 && (
        <div className="flex items-center justify-center gap-2 pt-2">
          <button
            onClick={() => fetchExpenses(pagination.page - 1)}
            disabled={pagination.page <= 1}
            className="btn btn-secondary btn-sm"
          >
            <ChevronLeft size={16} />
          </button>
          <span className="text-sm text-text-secondary">
            Page {pagination.page} of {pagination.totalPages}
          </span>
          <button
            onClick={() => fetchExpenses(pagination.page + 1)}
            disabled={pagination.page >= pagination.totalPages}
            className="btn btn-secondary btn-sm"
          >
            <ChevronRight size={16} />
          </button>
        </div>
      )}

      {/* Modals */}
      <Modal
        isOpen={showAddModal}
        onClose={() => setShowAddModal(false)}
        title="Add Expense"
      >
        <ExpenseForm
          onSaved={() => {
            setShowAddModal(false);
            fetchExpenses(pagination.page);
          }}
          onCancel={() => setShowAddModal(false)}
        />
      </Modal>

      <Modal
        isOpen={!!editingExpense}
        onClose={() => setEditingExpense(null)}
        title="Edit Expense"
      >
        {editingExpense && (
          <ExpenseForm
            expense={editingExpense}
            onSaved={() => {
              setEditingExpense(null);
              fetchExpenses(pagination.page);
            }}
            onCancel={() => setEditingExpense(null)}
          />
        )}
      </Modal>

      <ConfirmDialog
        isOpen={!!deleteTarget}
        onClose={() => setDeleteTarget(null)}
        onConfirm={() => deleteTarget && handleDelete(deleteTarget)}
        title="Delete Expense"
        message={`Are you sure you want to delete "${deleteTarget?.description || 'this expense'}"? This action cannot be undone.`}
        confirmLabel="Delete"
        danger
      />

      <ConfirmDialog
        isOpen={showBulkDelete}
        onClose={() => setShowBulkDelete(false)}
        onConfirm={handleBulkDelete}
        title="Delete Selected Expenses"
        message={`Are you sure you want to delete ${selectedIds.size} expenses? This action cannot be undone.`}
        confirmLabel="Delete All"
        danger
      />
    </div>
  );
}
