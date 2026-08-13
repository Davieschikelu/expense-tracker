import { useState } from 'react';
import { Target, DollarSign, Calendar } from 'lucide-react';
import { api } from '../lib/api';
import { useUIStore } from '../stores/uiStore';
import type { Goal } from '../lib/types';

interface GoalFormProps {
  goal?: Goal | null;
  onSaved: () => void;
  onCancel: () => void;
}

export function GoalForm({ goal, onSaved, onCancel }: GoalFormProps) {
  const [name, setName] = useState(goal?.name || '');
  const [targetAmount, setTargetAmount] = useState(goal?.targetAmount ? String(goal.targetAmount) : '');
  const [targetDate, setTargetDate] = useState(
    goal?.targetDate ? new Date(goal.targetDate).toISOString().split('T')[0] : ''
  );
  const [submitting, setSubmitting] = useState(false);
  const { addToast } = useUIStore();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      addToast('Goal name is required', 'error');
      return;
    }
    const amountNum = parseFloat(targetAmount);
    if (isNaN(amountNum) || amountNum <= 0) {
      addToast('Target amount must be a positive number', 'error');
      return;
    }

    setSubmitting(true);
    try {
      if (goal) {
        await api.updateGoal(goal.id, {
          name,
          targetAmount: amountNum,
          targetDate: targetDate || null,
        });
        addToast('Savings goal updated', 'success');
      } else {
        await api.createGoal({
          name,
          targetAmount: amountNum,
          targetDate: targetDate || null,
        });
        addToast('Savings goal created!', 'success');
      }
      onSaved();
    } catch (err: any) {
      addToast(err.message || 'Failed to save savings goal', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div>
        <label className="input-label">Goal Name</label>
        <div className="relative">
          <Target size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-text-muted" />
          <input
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="e.g. Emergency Fund, New Laptop, Vacation"
            className="input-field pl-10"
            required
          />
        </div>
      </div>

      <div>
        <label className="input-label">Target Amount</label>
        <div className="relative">
          <DollarSign size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-text-muted" />
          <input
            type="number"
            step="0.01"
            value={targetAmount}
            onChange={(e) => setTargetAmount(e.target.value)}
            placeholder="0.00"
            className="input-field pl-10 font-mono"
            required
            min="1"
          />
        </div>
      </div>

      <div>
        <label className="input-label">Target Date (Optional)</label>
        <div className="relative">
          <Calendar size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-text-muted" />
          <input
            type="date"
            value={targetDate}
            onChange={(e) => setTargetDate(e.target.value)}
            className="input-field pl-10"
          />
        </div>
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
          {submitting ? 'Saving...' : goal ? 'Update Goal' : 'Create Goal'}
        </button>
      </div>
    </form>
  );
}
