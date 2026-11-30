import { useState } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  Eye,
  EyeOff,
  Lock,
  Mail,
  Moon,
  Sun,
  User,
} from 'lucide-react';
import { toast } from 'sonner';
import { cn } from '@/lib/cn';
import { authService } from '@/services/authService';
import { useAuthStore } from '@/store/useAuthStore';
import { useWorkspaceStore } from '@/store/useWorkspaceStore';

interface AuthPageProps {
  initialMode?: 'login' | 'signup';
}

export function AuthPage({ initialMode = 'login' }: AuthPageProps) {
  const navigate = useNavigate();
  const location = useLocation();
  const { token, setAuth } = useAuthStore();
  const { theme, toggleTheme } = useWorkspaceStore();

  const [mode, setMode] = useState<'login' | 'signup'>(initialMode);
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  if (token) {
    return <Navigate to="/meetings" replace />;
  }

  const redirectPath =
    (location.state as { from?: { pathname?: string } } | null)?.from?.pathname || '/meetings';

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setSubmitting(true);

    try {
      if (mode === 'signup') {
        const res = await authService.signup({
          username: username.trim(),
          email: email.trim().toLowerCase(),
          password,
          preferredLanguage: useWorkspaceStore.getState().myLanguage || 'en',
        });
        setAuth(res.accessToken, res.user);
        if (res.user.preferredLanguage) {
          useWorkspaceStore.getState().setMyLanguage(res.user.preferredLanguage);
        }
        toast.success(`Welcome to J⇄E Easy, ${res.user.username}!`);
      } else {
        const res = await authService.login({
          email: email.trim().toLowerCase(),
          password,
        });
        setAuth(res.accessToken, res.user);
        if (res.user.preferredLanguage) {
          useWorkspaceStore.getState().setMyLanguage(res.user.preferredLanguage);
        }
        toast.success(`Welcome back, ${res.user.username}`);
      }
      navigate(redirectPath, { replace: true });
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Authentication failed';
      setErrorMsg(msg);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="relative min-h-screen flex flex-col justify-between bg-[#F6F8FC] dark:bg-[#090D16] text-slate-900 dark:text-slate-100 px-4 py-6 transition-colors">
      {/* Top Minimal Header */}
      <div className="mx-auto flex w-full max-w-5xl items-center justify-between">
        <Link to="/" className="flex items-center gap-2.5">
          <div className="flex h-9 px-2.5 items-center justify-center rounded-xl bg-indigo-600 text-white font-extrabold text-xs tracking-tight shadow-sm shadow-indigo-500/25">
            J⇄E
          </div>
          <span className="text-sm font-bold tracking-tight">J⇄E Easy</span>
        </Link>

        <button
          type="button"
          onClick={toggleTheme}
          className="flex h-9 items-center gap-1.5 rounded-full px-3.5 glass-pill text-xs font-semibold cursor-pointer"
        >
          {theme === 'light' ? (
            <>
              <Sun className="h-4 w-4 text-amber-500" />
              <span>Light</span>
            </>
          ) : (
            <>
              <Moon className="h-4 w-4 text-indigo-300" />
              <span>Dark</span>
            </>
          )}
        </button>
      </div>

      {/* Centered Single Standard Login / Signup Card */}
      <div className="mx-auto my-8 w-full max-w-md">
        <div className="bento-card rounded-3xl p-7 sm:p-8 shadow-xl">
          {/* Segmented Mode Switcher */}
          <div className="grid grid-cols-2 rounded-2xl p-1 glass-pill mb-6">
            <button
              type="button"
              onClick={() => {
                setMode('login');
                setErrorMsg(null);
              }}
              className={cn(
                'rounded-xl py-2.5 text-xs font-semibold transition cursor-pointer',
                mode === 'login'
                  ? 'bg-slate-900 text-white shadow-xs dark:bg-white dark:text-slate-950'
                  : 'text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white',
              )}
            >
              Sign In
            </button>
            <button
              type="button"
              onClick={() => {
                setMode('signup');
                setErrorMsg(null);
              }}
              className={cn(
                'rounded-xl py-2.5 text-xs font-semibold transition cursor-pointer',
                mode === 'signup'
                  ? 'bg-slate-900 text-white shadow-xs dark:bg-white dark:text-slate-950'
                  : 'text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white',
              )}
            >
              Create Account
            </button>
          </div>

          <div className="mb-5">
            <h1 className="text-xl font-bold">
              {mode === 'login' ? 'Welcome back' : 'Create your J⇄E Easy account'}
            </h1>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
              {mode === 'login'
                ? 'Sign in with your registered email and password.'
                : 'Each account is uniquely linked to your email address.'}
            </p>
          </div>

          {errorMsg && (
            <div className="mb-4 rounded-2xl border border-rose-200 bg-rose-50/90 dark:border-rose-900/60 dark:bg-rose-950/40 px-3.5 py-2.5 text-xs font-medium text-rose-700 dark:text-rose-300">
              {errorMsg}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            {mode === 'signup' && (
              <div>
                <label className="block text-xs font-semibold mb-1.5">Username</label>
                <div className="relative flex items-center">
                  <User className="pointer-events-none absolute left-3.5 h-4 w-4 text-slate-400" />
                  <input
                    type="text"
                    required
                    minLength={2}
                    maxLength={50}
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    placeholder="e.g. Midhun Thomas"
                    autoComplete="name"
                    className="w-full rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900/75 pl-10 pr-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  />
                </div>
              </div>
            )}

            <div>
              <label className="block text-xs font-semibold mb-1.5">Email Address</label>
              <div className="relative flex items-center">
                <Mail className="pointer-events-none absolute left-3.5 h-4 w-4 text-slate-400" />
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  autoComplete="email"
                  className="w-full rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900/75 pl-10 pr-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold mb-1.5">
                Password{' '}
                {mode === 'signup' && (
                  <span className="text-slate-400 font-normal">(min 6 chars)</span>
                )}
              </label>
              <div className="relative flex items-center">
                <Lock className="pointer-events-none absolute left-3.5 h-4 w-4 text-slate-400" />
                <input
                  type={showPassword ? 'text' : 'password'}
                  required
                  minLength={mode === 'signup' ? 6 : 1}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  autoComplete={mode === 'signup' ? 'new-password' : 'current-password'}
                  className="w-full rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900/75 pl-10 pr-10 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 text-slate-400 hover:text-slate-600 cursor-pointer"
                  tabIndex={-1}
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="mt-2 w-full inline-flex items-center justify-center gap-2 rounded-2xl bg-slate-900 py-3 text-xs font-semibold text-white hover:bg-indigo-600 dark:bg-white dark:text-slate-950 dark:hover:bg-indigo-400 transition cursor-pointer disabled:opacity-50"
            >
              <span>
                {submitting
                  ? mode === 'login'
                    ? 'Signing In…'
                    : 'Creating Account…'
                  : mode === 'login'
                    ? 'Sign In'
                    : 'Create Account'}
              </span>
              <ArrowRight className="h-4 w-4" />
            </button>
          </form>
        </div>
      </div>

      <div className="text-center text-[11px] text-slate-400">
        J⇄E Easy · Real-Time Multilingual Voice & Video Platform
      </div>
    </div>
  );
}
