import { useState, useEffect } from 'react';
import { Calendar, DollarSign, FileText, CreditCard, Tag } from 'lucide-react';
import { api } from '../lib/api';
import { useUIStore } from '../stores/uiStore';
import { CategoryIcon } from './CategoryIcon';
import type { Category, Expense } from '../lib/types';

interface ExpenseFormProps {
  expense?: Expense | null;
  onSaved: () => void;
  onCancel: () => void;
}

export function ExpenseForm({ expense, onSaved, onCancel }: ExpenseFormProps) {
  const { addToast } = useUIStore();
  const [categories, setCategories] = useState<Category[]>([]);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [form, setForm] = useState({
    amount: expense?.amount?.toString() || '',
    description: expense?.description || '',
    note: expense?.note || '',
    date: expense?.date
      ? new Date(expense.date).toISOString().split('T')[0]
      : new Date().toISOString().split('T')[0],
    paymentMethod: expense?.paymentMethod || 'card',
    categoryId: expense?.categoryId || '',
  });

  useEffect(() => {
    api.getCategories().then(res => {
      setCategories(res.categories);
      if (!form.categoryId && res.categories.length > 0) {
        setForm(f => ({ ...f, categoryId: res.categories[0].id }));
      }
    });
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    const amount = parseFloat(form.amount);
    if (isNaN(amount) || amount <= 0) {
      addToast('Please enter a valid amount', 'error');
      return;
    }
    if (!form.categoryId) {
      addToast('Please select a category', 'error');
      return;
    }

    setIsSubmitting(true);
    try {
      if (expense) {
        await api.updateExpense(expense.id, {
          amount,
          description: form.description || undefined,
          note: form.note || undefined,
          date: form.date,
          paymentMethod: form.paymentMethod,
          categoryId: form.categoryId,
        });
        addToast('Expense updated!', 'success');
      } else {
        await api.createExpense({
          amount,
          description: form.description || undefined,
          note: form.note || undefined,
          date: form.date,
          paymentMethod: form.paymentMethod,
          categoryId: form.categoryId,
        });
        addToast('Expense added!', 'success');
      }
      onSaved();
    } catch (err: any) {
      addToast(err.message || 'Failed to save expense', 'error');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-5">
      {/* Amount */}
      <div>
        <label className="input-label">Amount</label>
        <div className="relative">
          <DollarSign
            size={16}
            className="absolute left-3 top-1/2 -translate-y-1/2 text-[var(--color-text-muted)]"
          />
          <input
            type="number"
            step="0.01"
            min="0.01"
            value={form.amount}
            onChange={e => setForm(f => ({ ...f, amount: e.target.value }))}
            placeholder="0.00"
            className="input-field pl-9 font-mono text-lg"
            required
            autoFocus
          />
        </div>
      </div>

      {/* Category */}
      <div>
        <label className="input-label">Category</label>
        <div className="grid grid-cols-5 gap-2">
          {categories.map(cat => (
            <button
              key={cat.id}
              type="button"
              onClick={() => setForm(f => ({ ...f, categoryId: cat.id }))}
              className={`flex flex-col items-center gap-1.5 p-2.5 rounded-xl transition-all duration-200 ${
                form.categoryId === cat.id
                  ? 'bg-[var(--color-accent-glow)] ring-2 ring-[var(--color-accent)]'
                  : 'bg-[var(--color-surface-2)] hover:bg-[var(--color-surface-hover)]'
              }`}
            >
              <CategoryIcon icon={cat.icon} color={cat.color} size="sm" />
              <span className="text-[10px] text-[var(--color-text-secondary)] truncate w-full text-center">
                {cat.name.split(' ')[0]}
              </span>
            </button>
          ))}
        </div>
      </div>

      {/* Description */}
      <div>
        <label className="input-label">Description</label>
        <div className="relative">
          <FileText
            size={16}
            className="absolute left-3 top-1/2 -translate-y-1/2 text-[var(--color-text-muted)]"
          />
          <input
            type="text"
            value={form.description}
            onChange={e => setForm(f => ({ ...f, description: e.target.value }))}
            placeholder="What was this expense for?"
            className="input-field pl-9"
          />
        </div>
      </div>

      {/* Date + Payment Method row */}
      <div className="grid grid-cols-2 gap-4">
        <div>
          <label className="input-label">Date</label>
          <div className="relative">
            <Calendar
              size={16}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-[var(--color-text-muted)]"
            />
            <input
              type="date"
              value={form.date}
              onChange={e => setForm(f => ({ ...f, date: e.target.value }))}
              className="input-field pl-9"
              required
            />
          </div>
        </div>
        <div>
          <label className="input-label">Payment Method</label>
          <div className="relative">
            <CreditCard
              size={16}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-[var(--color-text-muted)]"
            />
            <select
              value={form.paymentMethod}
              onChange={e => setForm(f => ({ ...f, paymentMethod: e.target.value }))}
              className="input-field pl-9 appearance-none cursor-pointer"
            >
              <option value="card">Card</option>
              <option value="cash">Cash</option>
              <option value="bank-transfer">Bank Transfer</option>
              <option value="other">Other</option>
            </select>
          </div>
        </div>
      </div>

      {/* Note */}
      <div>
        <label className="input-label">Note (optional)</label>
        <textarea
          value={form.note}
          onChange={e => setForm(f => ({ ...f, note: e.target.value }))}
          placeholder="Additional notes..."
          rows={2}
          className="input-field resize-none"
        />
      </div>

      {/* Actions */}
      <div className="flex gap-3 pt-2">
        <button type="button" onClick={onCancel} className="btn btn-secondary flex-1">
          Cancel
        </button>
        <button type="submit" disabled={isSubmitting} className="btn btn-primary flex-1">
          {isSubmitting ? (
            <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
          ) : expense ? (
            'Update Expense'
          ) : (
            'Add Expense'
          )}
        </button>
      </div>
    </form>
  );
}
