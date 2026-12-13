import { useState } from 'react';
import type { ReactNode } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import {
  Wallet, Mail, Lock, User, Eye, EyeOff, PieChart, Target, ShieldCheck,
} from 'lucide-react';
import { useAuthStore } from '../stores/authStore';
import { useUIStore } from '../stores/uiStore';

const features = [
  { icon: PieChart, title: 'See where it goes', text: 'Spending broken down by category, day and month.' },
  { icon: Target, title: 'Hit your goals', text: 'Set savings targets and track every contribution.' },
  { icon: ShieldCheck, title: 'Private by default', text: 'Your data stays in your own account.' },
];

function AuthShell({ title, subtitle, children, footer }: {
  title: string;
  subtitle: string;
  children: ReactNode;
  footer: ReactNode;
}) {
  return (
    <div className="min-h-screen grid lg:grid-cols-[1.05fr_1fr]">
      {/* Brand panel */}
      <aside className="hidden lg:flex relative overflow-hidden flex-col justify-between p-12 text-white"
        style={{ background: 'var(--gradient-brand)' }}>
        <div className="absolute -top-24 -right-24 w-96 h-96 rounded-full bg-white/15 blur-3xl" />
        <div className="absolute -bottom-32 -left-20 w-[28rem] h-[28rem] rounded-full bg-black/20 blur-3xl" />

        <div className="relative flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-white/20 backdrop-blur flex items-center justify-center ring-1 ring-white/30">
            <Wallet size={22} />
          </div>
          <span className="text-lg font-bold tracking-tight">SpendWise</span>
        </div>

        <div className="relative max-w-md">
          <h2 className="text-4xl font-extrabold leading-tight">
            Know where every naira, dollar and cent goes.
          </h2>
          <p className="mt-4 text-white/80 text-base">
            Track expenses, set budgets and grow your savings in one calm, simple place.
          </p>

          <ul className="mt-10 space-y-5">
            {features.map(f => (
              <li key={f.title} className="flex gap-4">
                <div className="w-10 h-10 rounded-xl bg-white/15 ring-1 ring-white/25 flex items-center justify-center flex-shrink-0">
                  <f.icon size={18} />
                </div>
                <div>
                  <p className="font-semibold">{f.title}</p>
                  <p className="text-sm text-white/75">{f.text}</p>
                </div>
              </li>
            ))}
          </ul>
        </div>

        <p className="relative text-xs text-white/60">© {new Date().getFullYear()} SpendWise</p>
      </aside>

      {/* Form panel */}
      <main className="flex items-center justify-center px-5 py-12">
        <div className="w-full max-w-[400px] animate-scale-in">
          <div className="lg:hidden flex items-center gap-3 mb-10">
            <div className="w-10 h-10 rounded-xl brand-mark flex items-center justify-center">
              <Wallet size={22} className="text-white" />
            </div>
            <span className="text-lg font-bold text-text">SpendWise</span>
          </div>

          <h1 className="text-3xl font-extrabold text-text">{title}</h1>
          <p className="text-sm text-text-secondary mt-2 mb-8">{subtitle}</p>

          {children}

          <p className="text-center text-sm text-text-secondary mt-8">{footer}</p>
        </div>
      </main>
    </div>
  );
}

function PasswordInput({ value, onChange, placeholder, minLength }: {
  value: string;
  onChange: (v: string) => void;
  placeholder: string;
  minLength?: number;
}) {
  const [show, setShow] = useState(false);
  return (
    <div className="relative">
      <Lock size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-text-muted pointer-events-none" />
      <input
        type={show ? 'text' : 'password'}
        value={value}
        onChange={e => onChange(e.target.value)}
        placeholder={placeholder}
        className="input-field pl-10 pr-11"
        required
        minLength={minLength}
      />
      <button
        type="button"
        onClick={() => setShow(!show)}
        className="absolute right-2 top-1/2 -translate-y-1/2 btn-ghost p-1.5"
        aria-label={show ? 'Hide password' : 'Show password'}
      >
        {show ? <EyeOff size={16} /> : <Eye size={16} />}
      </button>
    </div>
  );
}

function SubmitButton({ loading, label }: { loading: boolean; label: string }) {
  return (
    <button type="submit" disabled={loading} className="btn btn-primary w-full btn-lg mt-2">
      {loading ? (
        <span className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
      ) : label}
    </button>
  );
}

export function Login() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const { login, isLoading } = useAuthStore();
  const { addToast } = useUIStore();
  const navigate = useNavigate();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await login(email, password);
      addToast('Welcome back!', 'success');
      navigate('/');
    } catch (err: any) {
      addToast(err.message || 'Login failed', 'error');
    }
  };

  return (
    <AuthShell
      title="Welcome back"
      subtitle="Sign in to continue to your dashboard."
      footer={<>New to SpendWise?{' '}
        <Link to="/register" className="text-accent hover:underline font-semibold">Create an account</Link></>}
    >
      <form onSubmit={handleSubmit} className="space-y-5">
        <div>
          <label className="input-label">Email</label>
          <div className="relative">
            <Mail size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-text-muted pointer-events-none" />
            <input
              type="email"
              value={email}
              onChange={e => setEmail(e.target.value)}
              placeholder="you@example.com"
              className="input-field pl-10"
              autoComplete="email"
              required
            />
          </div>
        </div>

        <div>
          <label className="input-label">Password</label>
          <PasswordInput value={password} onChange={setPassword} placeholder="Your password" />
        </div>

        <SubmitButton loading={isLoading} label="Sign in" />
      </form>
    </AuthShell>
  );
}

export function Register() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [displayName, setDisplayName] = useState('');
  const { register, isLoading } = useAuthStore();
  const { addToast } = useUIStore();
  const navigate = useNavigate();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await register(email, password, displayName || undefined);
      addToast('Account created!', 'success');
      navigate('/');
    } catch (err: any) {
      addToast(err.message || 'Registration failed', 'error');
    }
  };

  return (
    <AuthShell
      title="Create your account"
      subtitle="It takes less than a minute. No card needed."
      footer={<>Already have an account?{' '}
        <Link to="/login" className="text-accent hover:underline font-semibold">Sign in</Link></>}
    >
      <form onSubmit={handleSubmit} className="space-y-5">
        <div>
          <label className="input-label">Name <span className="text-text-muted font-normal">(optional)</span></label>
          <div className="relative">
            <User size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-text-muted pointer-events-none" />
            <input
              type="text"
              value={displayName}
              onChange={e => setDisplayName(e.target.value)}
              placeholder="Your name"
              className="input-field pl-10"
              autoComplete="name"
            />
          </div>
        </div>

        <div>
          <label className="input-label">Email</label>
          <div className="relative">
            <Mail size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-text-muted pointer-events-none" />
            <input
              type="email"
              value={email}
              onChange={e => setEmail(e.target.value)}
              placeholder="you@example.com"
              className="input-field pl-10"
              autoComplete="email"
              required
            />
          </div>
        </div>

        <div>
          <label className="input-label">Password</label>
          <PasswordInput value={password} onChange={setPassword} placeholder="At least 6 characters" minLength={6} />
        </div>

        <SubmitButton loading={isLoading} label="Create account" />
      </form>
    </AuthShell>
  );
}
