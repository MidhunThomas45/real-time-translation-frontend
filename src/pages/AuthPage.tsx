import { useState } from 'react';
import { Navigate, useLocation, useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  Eye,
  EyeOff,
  Lock,
  Mail,
  Moon,
  Sparkles,
  Sun,
  User,
} from 'lucide-react';
import { toast } from 'sonner';
import { AuroraWaveVisualizer } from '@/components/common/AuroraWaveVisualizer';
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
    return <Navigate to="/" replace />;
  }

  const redirectPath =
    (location.state as { from?: { pathname?: string } } | null)?.from?.pathname || '/';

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
        });
        setAuth(res.accessToken, res.user);
        toast.success(`Welcome to Cicada, ${res.user.username}!`);
      } else {
        const res = await authService.login({
          email: email.trim().toLowerCase(),
          password,
        });
        setAuth(res.accessToken, res.user);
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
    <div className="relative min-h-screen flex flex-col justify-between bg-[#F8FAFC] dark:bg-[#070B14] text-slate-900 dark:text-slate-100 px-4 py-6 transition-colors overflow-hidden">
      {/* Ambient Aurora Mesh */}
      <div className="pointer-events-none fixed inset-0 overflow-hidden z-0">
        <div className="animate-aurora absolute -top-32 left-[15%] h-[380px] w-[520px] rounded-full bg-indigo-400/14 dark:bg-indigo-500/16 blur-3xl" />
        <div className="animate-aurora-delayed absolute bottom-[-100px] right-[12%] h-[360px] w-[480px] rounded-full bg-emerald-400/12 dark:bg-teal-500/14 blur-3xl" />
      </div>

      {/* Top Minimal Bar */}
      <div className="relative z-10 mx-auto flex w-full max-w-6xl items-center justify-between">
        <div className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-slate-900 text-white dark:bg-white dark:text-slate-950 font-bold text-sm">
            蟬
          </div>
          <div>
            <span className="text-sm font-bold tracking-tight">Cicada Studio</span>
            <span className="ml-2 rounded-md bg-indigo-500/10 px-1.5 py-0.5 text-[10px] font-semibold text-indigo-600 dark:text-indigo-300">
              EN ⇄ 日本語
            </span>
          </div>
        </div>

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

      {/* Centered Bento Split Card */}
      <div className="relative z-10 mx-auto my-8 grid w-full max-w-4xl grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
        {/* Left Bento Brand & Bilingual Showcase Card */}
        <div className="bento-card rounded-3xl p-7 lg:col-span-6 flex flex-col justify-between">
          <div className="space-y-4">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-indigo-500/10 px-3 py-1 text-xs font-semibold text-indigo-600 dark:text-indigo-300">
              <Sparkles className="h-3.5 w-3.5" />
              Real-Time Voice Translation
            </span>

            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight leading-tight">
              Speak naturally across{' '}
              <span className="text-indigo-600 dark:text-indigo-400">English</span> &{' '}
              <span className="font-jp text-indigo-600 dark:text-indigo-400">日本語</span>.
            </h1>

            <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 leading-relaxed">
              Instant bidirectional voice interpreting, Kanji Furigana & Hepburn Romaji, polite/Keigo register control, and structured AI meeting notes.
            </p>
          </div>

          <div className="my-6 rounded-2xl border border-slate-200/75 dark:border-white/8 bg-white/60 dark:bg-slate-900/45 p-4 space-y-2">
            <div className="flex items-center justify-between text-[10px] font-bold uppercase tracking-wider text-slate-400">
              <span>Live Dual-Card Preview</span>
              <span>EN → JP (Keigo)</span>
            </div>
            <p className="text-xs font-medium text-slate-800 dark:text-slate-200">
              “Thank you for joining our Tokyo product review today.”
            </p>
            <p className="text-xs font-jp text-indigo-600 dark:text-indigo-300 font-medium">
              「本日は東京のプロダクトレビューにご参加いただき、誠にありがとうございます。」
            </p>
            <AuroraWaveVisualizer active={false} speaking height={44} />
          </div>

          <div className="text-[11px] text-slate-400">
            Personal sessions, custom JA/EN glossaries, and neural voice preferences sync to your account.
          </div>
        </div>

        {/* Right Bento Login / Signup Form Card */}
        <div className="bento-card rounded-3xl p-7 lg:col-span-6 flex flex-col justify-center">
          {/* Segmented Mode Switcher */}
          <div className="grid grid-cols-2 rounded-2xl p-1 glass-pill mb-6">
            <button
              type="button"
              onClick={() => {
                setMode('login');
                setErrorMsg(null);
              }}
              className={cn(
                'rounded-xl py-2 text-xs font-semibold transition cursor-pointer',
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
                'rounded-xl py-2 text-xs font-semibold transition cursor-pointer',
                mode === 'signup'
                  ? 'bg-slate-900 text-white shadow-xs dark:bg-white dark:text-slate-950'
                  : 'text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white',
              )}
            >
              Create Account
            </button>
          </div>

          <div className="mb-5">
            <h2 className="text-lg font-bold">
              {mode === 'login' ? 'Welcome back' : 'Create your Cicada account'}
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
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

          <form onSubmit={handleSubmit} className="space-y-3.5">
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
                    className="w-full rounded-2xl border border-slate-200 dark:border-slate-700 bg-white/85 dark:bg-slate-900/75 pl-10 pr-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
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
                  className="w-full rounded-2xl border border-slate-200 dark:border-slate-700 bg-white/85 dark:bg-slate-900/75 pl-10 pr-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold mb-1.5">
                Password {mode === 'signup' && <span className="text-slate-400 font-normal">(min 6 chars)</span>}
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
                  className="w-full rounded-2xl border border-slate-200 dark:border-slate-700 bg-white/85 dark:bg-slate-900/75 pl-10 pr-10 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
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
                    ? 'Sign In to Studio'
                    : 'Create Account'}
              </span>
              <ArrowRight className="h-4 w-4" />
            </button>
          </form>
        </div>
      </div>

      <div className="relative z-10 text-center text-[11px] text-slate-400">
        Cicada Real-Time Translation · English ⇄ 日本語
      </div>
    </div>
  );
}
