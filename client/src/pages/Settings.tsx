import { useState, useEffect } from 'react';
import {
  Moon, Sun, Plus, Trash2, Edit3, Download,
  LogOut, AlertTriangle, Palette, X
} from 'lucide-react';
import { api } from '../lib/api';
import { useUIStore } from '../stores/uiStore';
import { useAuthStore } from '../stores/authStore';
import { CategoryIcon, availableIcons } from '../components/CategoryIcon';
import { Modal, ConfirmDialog } from '../components/Modal';
import type { Category } from '../lib/types';

export function Settings() {
  const { theme, toggleTheme, addToast } = useUIStore();
  const { user, logout, updateUser } = useAuthStore();
  const [categories, setCategories] = useState<Category[]>([]);
  const [showCategoryModal, setShowCategoryModal] = useState(false);
  const [editingCategory, setEditingCategory] = useState<Category | null>(null);
  const [deleteCategory, setDeleteCategory] = useState<Category | null>(null);
  const [showDeleteAccount, setShowDeleteAccount] = useState(false);
  const [currency, setCurrency] = useState(user?.currency || 'USD');
  const [displayName, setDisplayName] = useState(user?.displayName || '');
  const [catForm, setCatForm] = useState({ name: '', icon: 'tag', color: '#10B981' });

  useEffect(() => {
    api.getCategories().then(res => setCategories(res.categories));
  }, []);

  const handleSaveProfile = async () => {
    try {
      await updateUser({ displayName, currency });
      addToast('Profile updated', 'success');
    } catch {
      addToast('Failed to update profile', 'error');
    }
  };

  const handleSaveCategory = async () => {
    try {
      if (editingCategory) {
        await api.updateCategory(editingCategory.id, catForm);
        addToast('Category updated', 'success');
      } else {
        await api.createCategory(catForm);
        addToast('Category created', 'success');
      }
      const res = await api.getCategories();
      setCategories(res.categories);
      setShowCategoryModal(false);
      setEditingCategory(null);
      setCatForm({ name: '', icon: 'tag', color: '#10B981' });
    } catch (err: any) {
      addToast(err.message || 'Failed to save category', 'error');
    }
  };

  const handleDeleteCategory = async (cat: Category) => {
    try {
      await api.deleteCategory(cat.id);
      setCategories(categories.filter(c => c.id !== cat.id));
      addToast('Category deleted', 'success');
    } catch (err: any) {
      addToast(err.message || 'Failed to delete category', 'error');
    }
  };

  const handleExportCSV = async () => {
    try {
      const res = await api.getExpenses({ limit: '10000' });
      const expenses = res.expenses;
      if (expenses.length === 0) {
        addToast('No expenses to export', 'info');
        return;
      }

      const headers = ['Date', 'Description', 'Category', 'Amount', 'Payment Method', 'Note'];
      const rows = expenses.map((e: any) => [
        new Date(e.date).toISOString().split('T')[0],
        e.description || '',
        e.category?.name || '',
        e.amount,
        e.paymentMethod || '',
        e.note || '',
      ]);

      const csv = [headers.join(','), ...rows.map((r: any) => r.join(','))].join('\n');
      const blob = new Blob([csv], { type: 'text/csv' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `expenses-${new Date().toISOString().split('T')[0]}.csv`;
      a.click();
      URL.revokeObjectURL(url);
      addToast('Expenses exported!', 'success');
    } catch {
      addToast('Failed to export', 'error');
    }
  };

  const colors = [
    '#10B981', '#3B82F6', '#8B5CF6', '#F59E0B', '#EF4444',
    '#EC4899', '#14B8A6', '#F97316', '#6366F1', '#A855F7',
    '#06B6D4', '#84CC16', '#E11D48', '#7C3AED', '#D97706',
  ];

  return (
    <div className="space-y-6 pb-20 lg:pb-0 max-w-2xl">
      <div>
        <h1 className="text-2xl font-bold text-[var(--color-text)]">Settings</h1>
        <p className="text-sm text-[var(--color-text-secondary)] mt-1">
          Manage your preferences
        </p>
      </div>

      {/* Appearance */}
      <div className="card p-5">
        <h3 className="text-sm font-semibold text-[var(--color-text)] mb-4">Appearance</h3>
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            {theme === 'dark' ? <Moon size={18} className="text-[var(--color-text-secondary)]" /> : <Sun size={18} className="text-[var(--color-text-secondary)]" />}
            <div>
              <p className="text-sm text-[var(--color-text)]">Theme</p>
              <p className="text-xs text-[var(--color-text-muted)]">
                {theme === 'dark' ? 'Dark mode' : 'Light mode'}
              </p>
            </div>
          </div>
          <button
            onClick={toggleTheme}
            className="relative w-12 h-6 rounded-full transition-colors duration-300"
            style={{
              backgroundColor: theme === 'dark' ? 'var(--color-accent)' : 'var(--color-border)',
            }}
          >
            <div
              className="absolute top-0.5 w-5 h-5 rounded-full bg-white shadow-sm transition-transform duration-300"
              style={{
                transform: theme === 'dark' ? 'translateX(26px)' : 'translateX(2px)',
              }}
            />
          </button>
        </div>
      </div>

      {/* Profile */}
      <div className="card p-5">
        <h3 className="text-sm font-semibold text-[var(--color-text)] mb-4">Profile</h3>
        <div className="space-y-4">
          <div>
            <label className="input-label">Display Name</label>
            <input
              type="text"
              value={displayName}
              onChange={e => setDisplayName(e.target.value)}
              placeholder="Your name"
              className="input-field"
            />
          </div>
          <div>
            <label className="input-label">Currency</label>
            <select
              value={currency}
              onChange={e => setCurrency(e.target.value)}
              className="input-field"
            >
              <option value="USD">USD ($)</option>
              <option value="EUR">EUR (€)</option>
              <option value="GBP">GBP (£)</option>
              <option value="CAD">CAD (C$)</option>
              <option value="AUD">AUD (A$)</option>
              <option value="JPY">JPY (¥)</option>
              <option value="NGN">NGN (₦)</option>
              <option value="INR">INR (₹)</option>
            </select>
          </div>
          <div>
            <label className="input-label">Email</label>
            <input type="email" value={user?.email || ''} disabled className="input-field opacity-60" />
          </div>
          <button onClick={handleSaveProfile} className="btn btn-primary">
            Save Changes
          </button>
        </div>
      </div>

      {/* Categories */}
      <div className="card p-5">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-sm font-semibold text-[var(--color-text)]">Categories</h3>
          <button
            onClick={() => {
              setCatForm({ name: '', icon: 'tag', color: '#10B981' });
              setEditingCategory(null);
              setShowCategoryModal(true);
            }}
            className="btn btn-secondary btn-sm"
          >
            <Plus size={14} /> Add
          </button>
        </div>
        <div className="space-y-2">
          {categories.map(cat => (
            <div
              key={cat.id}
              className="flex items-center gap-3 p-3 rounded-xl hover:bg-[var(--color-surface-2)] transition-colors"
            >
              <CategoryIcon icon={cat.icon} color={cat.color} size="sm" />
              <span className="flex-1 text-sm text-[var(--color-text)]">{cat.name}</span>
              <div className="flex gap-1">
                <button
                  onClick={() => {
                    setEditingCategory(cat);
                    setCatForm({ name: cat.name, icon: cat.icon, color: cat.color });
                    setShowCategoryModal(true);
                  }}
                  className="btn-ghost btn-icon"
                >
                  <Edit3 size={14} />
                </button>
                <button
                  onClick={() => setDeleteCategory(cat)}
                  className="btn-ghost btn-icon text-[var(--color-danger)]"
                >
                  <Trash2 size={14} />
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Data */}
      <div className="card p-5">
        <h3 className="text-sm font-semibold text-[var(--color-text)] mb-4">Data</h3>
        <div className="space-y-3">
          <button onClick={handleExportCSV} className="btn btn-secondary w-full justify-start">
            <Download size={16} /> Export Transactions (CSV)
          </button>
          <button onClick={logout} className="btn btn-secondary w-full justify-start">
            <LogOut size={16} /> Log Out
          </button>
          <button
            onClick={() => setShowDeleteAccount(true)}
            className="btn btn-ghost w-full justify-start text-[var(--color-danger)]"
          >
            <AlertTriangle size={16} /> Delete Account
          </button>
        </div>
      </div>

      {/* Category Modal */}
      <Modal
        isOpen={showCategoryModal}
        onClose={() => { setShowCategoryModal(false); setEditingCategory(null); }}
        title={editingCategory ? 'Edit Category' : 'New Category'}
        maxWidth="420px"
      >
        <div className="space-y-4">
          <div>
            <label className="input-label">Name</label>
            <input
              type="text"
              value={catForm.name}
              onChange={e => setCatForm(f => ({ ...f, name: e.target.value }))}
              placeholder="Category name"
              className="input-field"
            />
          </div>

          <div>
            <label className="input-label">Color</label>
            <div className="flex flex-wrap gap-2">
              {colors.map(c => (
                <button
                  key={c}
                  type="button"
                  onClick={() => setCatForm(f => ({ ...f, color: c }))}
                  className={`w-8 h-8 rounded-lg transition-all ${
                    catForm.color === c ? 'ring-2 ring-offset-2 ring-[var(--color-accent)] ring-offset-[var(--color-surface)]' : ''
                  }`}
                  style={{ backgroundColor: c }}
                />
              ))}
            </div>
          </div>

          <div>
            <label className="input-label">Icon</label>
            <div className="grid grid-cols-8 gap-2 max-h-32 overflow-y-auto">
              {availableIcons.slice(0, 24).map(icon => (
                <button
                  key={icon}
                  type="button"
                  onClick={() => setCatForm(f => ({ ...f, icon }))}
                  className={`p-2 rounded-lg transition-all ${
                    catForm.icon === icon
                      ? 'bg-[var(--color-accent-glow)] ring-1 ring-[var(--color-accent)]'
                      : 'bg-[var(--color-surface-2)] hover:bg-[var(--color-surface-hover)]'
                  }`}
                >
                  <CategoryIcon icon={icon} color={catForm.color} size="sm" />
                </button>
              ))}
            </div>
          </div>

          <div className="flex gap-3 pt-2">
            <button
              onClick={() => { setShowCategoryModal(false); setEditingCategory(null); }}
              className="btn btn-secondary flex-1"
            >
              Cancel
            </button>
            <button
              onClick={handleSaveCategory}
              disabled={!catForm.name.trim()}
              className="btn btn-primary flex-1"
            >
              {editingCategory ? 'Update' : 'Create'}
            </button>
          </div>
        </div>
      </Modal>

      <ConfirmDialog
        isOpen={!!deleteCategory}
        onClose={() => setDeleteCategory(null)}
        onConfirm={() => deleteCategory && handleDeleteCategory(deleteCategory)}
        title="Delete Category"
        message={`Delete "${deleteCategory?.name}"? Categories with expenses cannot be deleted.`}
        confirmLabel="Delete"
        danger
      />

      <ConfirmDialog
        isOpen={showDeleteAccount}
        onClose={() => setShowDeleteAccount(false)}
        onConfirm={() => {
          logout();
          addToast('Account data cleared', 'info');
        }}
        title="Delete Account"
        message="This will log you out and clear all local data. Your server data will remain unless you contact support."
        confirmLabel="Delete Account"
        danger
      />
    </div>
  );
}
