import { X, CheckCircle, AlertCircle, Info, AlertTriangle } from 'lucide-react';
import { useUIStore } from '../stores/uiStore';
import type { ToastType } from '../lib/types';

const icons: Record<ToastType, typeof CheckCircle> = {
  success: CheckCircle,
  error: AlertCircle,
  info: Info,
  warning: AlertTriangle,
};

const colors: Record<ToastType, string> = {
  success: 'var(--color-accent)',
  error: 'var(--color-danger)',
  info: '#3B82F6',
  warning: 'var(--color-warning)',
};

export function ToastContainer() {
  const { toasts, removeToast } = useUIStore();

  if (toasts.length === 0) return null;

  return (
    <div className="toast-container">
      {toasts.map(toast => {
        const Icon = icons[toast.type];
        const color = colors[toast.type];

        return (
          <div
            key={toast.id}
            className="card flex items-center gap-3 px-4 py-3 min-w-[300px] max-w-[420px] animate-slide-up"
            style={{ borderLeft: `3px solid ${color}` }}
          >
            <Icon size={18} style={{ color, flexShrink: 0 }} />
            <p className="flex-1 text-sm text-[var(--color-text)]">{toast.message}</p>
            <button
              onClick={() => removeToast(toast.id)}
              className="btn-ghost btn-icon flex-shrink-0"
            >
              <X size={14} />
            </button>
          </div>
        );
      })}
    </div>
  );
}
