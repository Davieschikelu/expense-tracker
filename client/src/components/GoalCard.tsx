import { useState } from 'react';
import {
  Plus, Edit3, Trash2, CheckCircle2, Target, Calendar,
  ChevronDown, ChevronUp, History, TrendingUp, Sparkles
} from 'lucide-react';
import { formatCurrency, formatDate } from '../lib/utils';
import type { Goal } from '../lib/types';

interface GoalCardProps {
  goal: Goal;
  currency: string;
  onAddContribution: (goal: Goal) => void;
  onEditGoal: (goal: Goal) => void;
  onDeleteGoal: (goal: Goal) => void;
  onDeleteContribution: (contributionId: string) => void;
}

export function GoalCard({
  goal,
  currency,
  onAddContribution,
  onEditGoal,
  onDeleteGoal,
  onDeleteContribution,
}: GoalCardProps) {
  const [showHistory, setShowHistory] = useState(true);

  const isCompleted = goal.status === 'COMPLETED' || goal.percentComplete >= 100;

  return (
    <div className="card space-y-6 flex flex-col justify-between">
      <div className="space-y-6">
        {/* Top Header */}
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3.5 min-w-0">
            <div
              className={`w-11 h-11 rounded-2xl flex items-center justify-center flex-shrink-0 ${
                isCompleted
                  ? 'bg-accent-glow text-accent'
                  : 'bg-surface-2 text-text-secondary'
              }`}
            >
              {isCompleted ? <CheckCircle2 size={22} /> : <Target size={22} />}
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2.5 flex-wrap">
                <h3 className="text-base font-bold text-text truncate">{goal.name}</h3>
                <span
                  className={`badge ${
                    isCompleted ? 'badge-accent' : 'bg-surface-2 text-text-secondary'
                  }`}
                >
                  {isCompleted ? 'Completed' : 'Active'}
                </span>
              </div>
              {goal.targetDate ? (
                <p className="text-xs text-text-muted flex items-center gap-1.5 mt-1">
                  <Calendar size={13} className="text-text-muted flex-shrink-0" />
                  <span>Target: {formatDate(goal.targetDate, { month: 'short', day: 'numeric', year: 'numeric' })}</span>
                </p>
              ) : (
                <p className="text-xs text-text-muted mt-1">No target date set</p>
              )}
            </div>
          </div>

          {/* Quick Actions */}
          <div className="flex items-center gap-1 flex-shrink-0">
            <button
              onClick={() => onEditGoal(goal)}
              className="btn-ghost btn-icon hover:bg-surface-2"
              title="Edit Goal"
            >
              <Edit3 size={15} />
            </button>
            <button
              onClick={() => onDeleteGoal(goal)}
              className="btn-ghost btn-icon text-danger hover:bg-danger/10"
              title="Delete Goal"
            >
              <Trash2 size={15} />
            </button>
          </div>
        </div>

        {/* Progress Bar & Percentage */}
        <div className="space-y-2">
          <div className="flex items-center justify-between text-xs font-semibold">
            <span className="text-text-secondary flex items-center gap-1">
              <Sparkles size={13} className="text-accent" />
              <span>Goal Progress</span>
            </span>
            <span className={isCompleted ? 'text-accent font-bold' : 'text-text font-bold'}>
              {goal.percentComplete}%
            </span>
          </div>
          <div className="progress-bar h-3 rounded-full bg-surface-2 overflow-hidden p-0.5 border border-border-subtle">
            <div
              className={`progress-fill h-full rounded-full transition-all duration-500 ${
                isCompleted ? 'bg-accent shadow-glow' : 'bg-accent'
              }`}
              style={{ width: `${Math.min(goal.percentComplete, 100)}%` }}
            />
          </div>
        </div>

        {/* Financial Details Box (Spacious Responsive Layout) */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 p-4 rounded-2xl bg-surface-2 border border-border-subtle">
          <div className="min-w-0">
            <span className="text-[11px] font-semibold text-text-muted uppercase tracking-wider block">Saved</span>
            <p className="text-base sm:text-lg font-bold font-mono text-accent mt-0.5 truncate">
              {formatCurrency(goal.totalSaved, currency)}
            </p>
          </div>
          <div className="min-w-0">
            <span className="text-[11px] font-semibold text-text-muted uppercase tracking-wider block">Target</span>
            <p className="text-base sm:text-lg font-bold font-mono text-text mt-0.5 truncate">
              {formatCurrency(goal.targetAmount, currency)}
            </p>
          </div>
          <div className="min-w-0">
            <span className="text-[11px] font-semibold text-text-muted uppercase tracking-wider block">Remaining</span>
            <p className="text-base sm:text-lg font-bold font-mono text-text-secondary mt-0.5 truncate">
              {formatCurrency(goal.remaining, currency)}
            </p>
          </div>
        </div>

        {/* Contribution History Inline List */}
        <div className="space-y-3 pt-2 border-t border-border-subtle">
          <div className="flex items-center justify-between">
            <button
              onClick={() => setShowHistory(!showHistory)}
              className="flex items-center gap-1.5 text-xs font-semibold text-text-secondary hover:text-text cursor-pointer transition-colors"
            >
              <History size={14} className="text-accent" />
              <span>Deposits ({goal.contributions.length})</span>
              {showHistory ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
            </button>
            <button
              onClick={() => onAddContribution(goal)}
              className="btn btn-primary btn-sm gap-1.5"
            >
              <Plus size={14} />
              <span>Add Deposit</span>
            </button>
          </div>

          {showHistory && (
            <div className="space-y-2 animate-slide-down">
              {goal.contributions.length === 0 ? (
                <div className="p-3 rounded-xl bg-surface-2 text-center text-xs text-text-muted italic">
                  No deposits logged yet. Click "Add Deposit" to start.
                </div>
              ) : (
                <div className="space-y-2 max-h-52 overflow-y-auto pr-1">
                  {goal.contributions.map((c) => (
                    <div
                      key={c.id}
                      className="flex items-center justify-between p-3 rounded-xl bg-surface-2 border border-border-subtle hover:border-border transition-all text-xs gap-2"
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <div className="w-7 h-7 rounded-lg bg-accent-glow flex items-center justify-center flex-shrink-0">
                          <TrendingUp size={14} className="text-accent" />
                        </div>
                        <div className="min-w-0">
                          <p className="font-bold text-text font-mono">
                            +{formatCurrency(c.amount, currency)}
                          </p>
                          <p className="text-[11px] text-text-muted truncate">
                            {formatDate(c.date, { month: 'short', day: 'numeric', year: 'numeric' })}
                            {c.note ? ` · ${c.note}` : ''}
                          </p>
                        </div>
                      </div>
                      <button
                        onClick={() => onDeleteContribution(c.id)}
                        className="btn-ghost btn-icon text-danger hover:bg-danger/10 flex-shrink-0"
                        title="Delete deposit"
                      >
                        <Trash2 size={13} />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
