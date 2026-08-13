import { useEffect, useState } from 'react';
import { Plus, PiggyBank, Target, CheckCircle2, SlidersHorizontal } from 'lucide-react';
import { api } from '../lib/api';
import { formatCurrency } from '../lib/utils';
import { useUIStore } from '../stores/uiStore';
import { useAuthStore } from '../stores/authStore';
import { GoalCard } from '../components/GoalCard';
import { GoalForm } from '../components/GoalForm';
import { ContributionForm } from '../components/ContributionForm';
import { Modal, ConfirmDialog } from '../components/Modal';
import { EmptyState, CardSkeleton } from '../components/EmptyState';
import type { Goal } from '../lib/types';

export function Savings() {
  const [goals, setGoals] = useState<Goal[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<'ALL' | 'ACTIVE' | 'COMPLETED'>('ALL');

  // Modals state
  const [showGoalModal, setShowGoalModal] = useState(false);
  const [editingGoal, setEditingGoal] = useState<Goal | null>(null);
  const [deletingGoal, setDeletingGoal] = useState<Goal | null>(null);
  const [contributingGoal, setContributingGoal] = useState<Goal | null>(null);
  const [deletingContribId, setDeletingContribId] = useState<string | null>(null);

  const { addToast } = useUIStore();
  const { user } = useAuthStore();
  const currency = user?.currency || 'USD';

  const fetchGoals = async () => {
    try {
      const data = await api.getGoals();
      setGoals(data.goals);
    } catch (err: any) {
      addToast('Failed to load savings goals', 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchGoals();
  }, []);

  const handleDeleteGoal = async () => {
    if (!deletingGoal) return;
    try {
      await api.deleteGoal(deletingGoal.id);
      addToast('Savings goal deleted', 'success');
      setDeletingGoal(null);
      fetchGoals();
    } catch {
      addToast('Failed to delete goal', 'error');
    }
  };

  const handleDeleteContribution = async () => {
    if (!deletingContribId) return;
    try {
      await api.deleteContribution(deletingContribId);
      addToast('Contribution removed', 'success');
      setDeletingContribId(null);
      fetchGoals();
    } catch {
      addToast('Failed to delete contribution', 'error');
    }
  };

  // Metrics
  const totalSavedAll = goals.reduce((sum, g) => sum + (g.totalSaved || 0), 0);
  const activeCount = goals.filter(g => g.status === 'ACTIVE').length;
  const completedCount = goals.filter(g => g.status === 'COMPLETED').length;

  const filteredGoals = goals.filter(g => {
    if (filter === 'ACTIVE') return g.status === 'ACTIVE';
    if (filter === 'COMPLETED') return g.status === 'COMPLETED';
    return true;
  });

  if (loading) {
    return (
      <div className="space-y-8">
        <div>
          <div className="skeleton h-8 w-48 mb-2" />
          <div className="skeleton h-4 w-64" />
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
          <CardSkeleton />
          <CardSkeleton />
          <CardSkeleton />
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <CardSkeleton />
          <CardSkeleton />
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-8 pb-24 lg:pb-8">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-text">Savings & Goals</h1>
          <p className="text-sm text-text-secondary mt-1">
            Track progress towards your financial milestones
          </p>
        </div>
        <button
          onClick={() => {
            setEditingGoal(null);
            setShowGoalModal(true);
          }}
          className="btn btn-primary"
        >
          <Plus size={18} />
          <span>New Goal</span>
        </button>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
        {/* Total Saved */}
        <div className="card">
          <div className="flex items-center justify-between mb-4">
            <span className="text-sm font-medium text-text-secondary">Total Savings</span>
            <div className="w-10 h-10 rounded-xl bg-accent-glow flex items-center justify-center">
              <PiggyBank size={20} className="text-accent" />
            </div>
          </div>
          <p className="text-3xl font-bold font-mono text-text">
            {formatCurrency(totalSavedAll, currency)}
          </p>
          <p className="text-xs text-text-muted mt-3">Across {goals.length} goals</p>
        </div>

        {/* Active Goals */}
        <div className="card">
          <div className="flex items-center justify-between mb-4">
            <span className="text-sm font-medium text-text-secondary">Active Goals</span>
            <div className="w-10 h-10 rounded-xl bg-surface-2 flex items-center justify-center">
              <Target size={20} className="text-accent" />
            </div>
          </div>
          <p className="text-3xl font-bold font-mono text-text">
            {activeCount}
          </p>
          <p className="text-xs text-text-muted mt-3">In progress</p>
        </div>

        {/* Completed Goals */}
        <div className="card">
          <div className="flex items-center justify-between mb-4">
            <span className="text-sm font-medium text-text-secondary">Completed</span>
            <div className="w-10 h-10 rounded-xl bg-surface-2 flex items-center justify-center">
              <CheckCircle2 size={20} className="text-accent" />
            </div>
          </div>
          <p className="text-3xl font-bold font-mono text-text">
            {completedCount}
          </p>
          <p className="text-xs text-text-muted mt-3">Targets reached</p>
        </div>
      </div>

      {/* Filter Tabs */}
      <div className="flex items-center justify-between border-b border-border-subtle pb-4">
        <div className="flex gap-2">
          {(['ALL', 'ACTIVE', 'COMPLETED'] as const).map(f => (
            <button
              key={f}
              onClick={() => setFilter(f)}
              className={`px-4 py-2 rounded-xl text-xs font-semibold transition-all ${
                filter === f
                  ? 'bg-accent text-white shadow-sm'
                  : 'bg-surface-2 text-text-secondary hover:bg-surface-hover hover:text-text'
              }`}
            >
              {f === 'ALL' ? 'All Goals' : f === 'ACTIVE' ? 'Active' : 'Completed'}
            </button>
          ))}
        </div>
      </div>

      {/* Goals Grid */}
      {filteredGoals.length === 0 ? (
        <EmptyState
          title={filter === 'ALL' ? 'No savings goals yet' : `No ${filter.toLowerCase()} goals`}
          description={
            filter === 'ALL'
              ? 'Create your first goal to start tracking deposits'
              : `You have no ${filter.toLowerCase()} goals at the moment`
          }
          action={
            filter === 'ALL' ? (
              <button
                onClick={() => {
                  setEditingGoal(null);
                  setShowGoalModal(true);
                }}
                className="btn btn-primary btn-sm"
              >
                <Plus size={16} /> Create Goal
              </button>
            ) : undefined
          }
        />
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {filteredGoals.map((goal) => (
            <GoalCard
              key={goal.id}
              goal={goal}
              currency={currency}
              onAddContribution={(g) => setContributingGoal(g)}
              onEditGoal={(g) => {
                setEditingGoal(g);
                setShowGoalModal(true);
              }}
              onDeleteGoal={(g) => setDeletingGoal(g)}
              onDeleteContribution={(contribId) => setDeletingContribId(contribId)}
            />
          ))}
        </div>
      )}

      {/* Modals */}

      {/* Goal Form Modal */}
      <Modal
        isOpen={showGoalModal}
        onClose={() => {
          setShowGoalModal(false);
          setEditingGoal(null);
        }}
        title={editingGoal ? 'Edit Savings Goal' : 'New Savings Goal'}
      >
        <GoalForm
          goal={editingGoal}
          onSaved={() => {
            setShowGoalModal(false);
            setEditingGoal(null);
            fetchGoals();
          }}
          onCancel={() => {
            setShowGoalModal(false);
            setEditingGoal(null);
          }}
        />
      </Modal>

      {/* Contribution Form Modal */}
      <Modal
        isOpen={!!contributingGoal}
        onClose={() => setContributingGoal(null)}
        title="Add Deposit"
      >
        {contributingGoal && (
          <ContributionForm
            goal={contributingGoal}
            onSaved={() => {
              setContributingGoal(null);
              fetchGoals();
            }}
            onCancel={() => setContributingGoal(null)}
          />
        )}
      </Modal>

      {/* Delete Goal Confirmation */}
      <ConfirmDialog
        isOpen={!!deletingGoal}
        onClose={() => setDeletingGoal(null)}
        onConfirm={handleDeleteGoal}
        title="Delete Savings Goal"
        message={`Are you sure you want to delete "${deletingGoal?.name}"? All associated deposit history will be permanently deleted.`}
        confirmLabel="Delete Goal"
        danger
      />

      {/* Delete Contribution Confirmation */}
      <ConfirmDialog
        isOpen={!!deletingContribId}
        onClose={() => setDeletingContribId(null)}
        onConfirm={handleDeleteContribution}
        title="Delete Contribution"
        message="Are you sure you want to delete this contribution? Goal progress will be recalculated."
        confirmLabel="Delete Deposit"
        danger
      />
    </div>
  );
}
