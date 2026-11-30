import { Link, useNavigate } from 'react-router-dom';
import { LayoutDashboard, LogOut, Moon, Sun } from 'lucide-react';
import { cn } from '@/lib/cn';
import { authService } from '@/services/authService';
import { useAuthStore } from '@/store/useAuthStore';
import { useWorkspaceStore } from '@/store/useWorkspaceStore';

export function SiteNavbar() {
  const navigate = useNavigate();
  const { user, setUser, logout } = useAuthStore();
  const { theme, toggleTheme, myLanguage, setMyLanguage } = useWorkspaceStore();

  const isJp = myLanguage === 'ja';

  const handleToggleLanguage = (lang: 'en' | 'ja') => {
    setMyLanguage(lang);
    if (user) {
      authService
        .updateMe({ preferredLanguage: lang })
        .then((u) => setUser(u))
        .catch(() => undefined);
    }
  };

  return (
    <header className="sticky top-0 z-40 w-full border-b border-slate-200/80 dark:border-white/8 bg-white/90 dark:bg-[#0B0F17]/90 backdrop-blur-xl">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-3 px-4 sm:px-6">
        {/* Site Name */}
        <Link to="/" className="flex items-center gap-2.5 shrink-0">
          <div className="flex h-9 px-2.5 items-center justify-center rounded-xl bg-indigo-600 text-white font-extrabold text-xs tracking-tight shadow-sm shadow-indigo-500/25">
            J⇄E
          </div>
          <span className="text-base font-bold tracking-tight">J⇄E Easy</span>
        </Link>

        {/* Right Controls: EN / JP Toggle + Light/Dark Toggle + Sign In & Get Started */}
        <div className="flex items-center gap-2 sm:gap-2.5">
          {/* English / Japanese Toggle Button */}
          <div
            role="group"
            aria-label="Language toggle"
            className="inline-flex items-center rounded-xl border border-slate-200 dark:border-white/10 bg-slate-100/80 dark:bg-[#141B29] p-0.5 text-xs font-semibold"
          >
            <button
              type="button"
              onClick={() => handleToggleLanguage('en')}
              className={cn(
                'rounded-lg px-2.5 py-1 transition cursor-pointer',
                !isJp
                  ? 'bg-white text-slate-900 shadow-xs dark:bg-indigo-600 dark:text-white'
                  : 'text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white',
              )}
            >
              EN
            </button>
            <button
              type="button"
              onClick={() => handleToggleLanguage('ja')}
              className={cn(
                'rounded-lg px-2.5 py-1 font-jp transition cursor-pointer',
                isJp
                  ? 'bg-white text-slate-900 shadow-xs dark:bg-indigo-600 dark:text-white'
                  : 'text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white',
              )}
            >
              日本語
            </button>
          </div>

          {/* Light / Dark Mode Button */}
          <button
            type="button"
            onClick={toggleTheme}
            className="flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200 dark:border-white/10 hover:bg-slate-100 dark:hover:bg-white/5 transition cursor-pointer"
            title={theme === 'light' ? 'Switch to Dark Mode' : 'Switch to Light Mode'}
          >
            {theme === 'light' ? (
              <Sun className="h-4 w-4 text-amber-500" />
            ) : (
              <Moon className="h-4 w-4 text-indigo-400" />
            )}
          </button>

          {/* Auth Buttons */}
          {user ? (
            <div className="flex items-center gap-2">
              <Link
                to="/meetings"
                className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 px-3.5 py-2 text-xs font-bold text-white shadow-xs transition"
              >
                <LayoutDashboard className="h-3.5 w-3.5" />
                <span>{isJp ? 'ダッシュボード' : 'Workspace'}</span>
              </Link>
              <button
                type="button"
                onClick={() => {
                  logout();
                  navigate('/');
                }}
                title="Sign out"
                className="flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200 dark:border-white/10 text-slate-500 hover:text-rose-500 transition cursor-pointer"
              >
                <LogOut className="h-4 w-4" />
              </button>
            </div>
          ) : (
            <div className="flex items-center gap-2">
              <Link
                to="/login"
                className="rounded-xl px-3 py-2 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-white/6 transition"
              >
                {isJp ? 'ログイン' : 'Sign In'}
              </Link>
              <Link
                to="/signup"
                className="rounded-xl bg-indigo-600 hover:bg-indigo-700 px-3.5 sm:px-4 py-2 text-xs font-bold text-white shadow-xs transition"
              >
                {isJp ? '無料で始める' : 'Get Started'}
              </Link>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
