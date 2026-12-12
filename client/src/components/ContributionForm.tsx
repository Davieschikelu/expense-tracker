import { useState } from 'react';
import { DollarSign, Calendar, FileText, CheckSquare, Square } from 'lucide-react';
import { api } from '../lib/api';
import { useUIStore } from '../stores/uiStore';
import type { Goal } from '../lib/types';

interface ContributionFormProps {
  goal: Goal;
  onSaved: () => void;
  onCancel: () => void;
}

export function ContributionForm({ goal, onSaved, onCancel }: ContributionFormProps) {
  const [amount, setAmount] = useState('');
  const [date, setDate] = useState(new Date().toISOString().split('T')[0]);
  const [note, setNote] = useState('');
  const [logAsExpense, setLogAsExpense] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const { addToast } = useUIStore();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const amountNum = parseFloat(amount);
    if (isNaN(amountNum) || amountNum <= 0) {
      addToast('Contribution amount must be a positive number', 'error');
      return;
    }

    setSubmitting(true);
    try {
      await api.addContribution(goal.id, {
        amount: amountNum,
        date,
        note: note || undefined,
        logAsExpense,
      });
      addToast('Contribution added!', 'success');
      onSaved();
    } catch (err: any) {
      addToast(err.message || 'Failed to add contribution', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div className="p-3.5 rounded-xl bg-surface-2 border border-border-subtle mb-2">
        <p className="text-xs text-text-muted">Goal</p>
        <p className="text-sm font-semibold text-text">{goal.name}</p>
      </div>

      <div>
        <label className="input-label">Contribution Amount</label>
        <div className="relative">
          <DollarSign size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-text-muted" />
          <input
            type="number"
            step="0.01"
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            placeholder="0.00"
            className="input-field pl-10 font-mono text-lg font-bold"
            required
            min="0.01"
            autoFocus
          />
        </div>
      </div>

      <div>
        <label className="input-label">Date</label>
        <div className="relative">
          <Calendar size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-text-muted" />
          <input
            type="date"
            value={date}
            onChange={(e) => setDate(e.target.value)}
            className="input-field pl-10"
            required
          />
        </div>
      </div>

      <div>
        <label className="input-label">Note / Memo (Optional)</label>
        <div className="relative">
          <FileText size={16} className="absolute left-3.5 top-3 text-text-muted" />
          <input
            type="text"
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder="e.g. Monthly transfer, Bonus deposit"
            className="input-field pl-10"
          />
        </div>
      </div>

      <div className="pt-2">
        <button
          type="button"
          onClick={() => setLogAsExpense(!logAsExpense)}
          className="flex items-center gap-3 p-3 rounded-xl bg-surface-2 hover:bg-surface-hover transition-colors w-full text-left cursor-pointer"
        >
          {logAsExpense ? (
            <CheckSquare size={18} className="text-accent flex-shrink-0" />
          ) : (
            <Square size={18} className="text-text-muted flex-shrink-0" />
          )}
          <div>
            <p className="text-xs font-semibold text-text">Log as Expense (Savings Category)</p>
            <p className="text-[11px] text-text-muted mt-0.5">
              Automatically creates a transaction so this deposit reflects in your monthly spending totals.
            </p>
          </div>
        </button>
      </div>

      <div className="flex gap-3 pt-4 border-t border-border-subtle">
        <button
          type="button"
          onClick={onCancel}
          className="btn btn-secondary flex-1"
          disabled={submitting}
        >
          Cancel
        </button>
        <button
          type="submit"
          className="btn btn-primary flex-1"
          disabled={submitting}
        >
          {submitting ? 'Saving...' : 'Add Contribution'}
        </button>
      </div>
    </form>
  );
}
