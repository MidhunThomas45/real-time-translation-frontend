import { useState } from 'react';
import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import {
  AudioLines,
  BookOpenText,
  Languages,
  LogOut,
  MessagesSquare,
  Moon,
  Sun,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { healthService } from '@/services/healthService';
import { useAuthStore } from '@/store/useAuthStore';
import { useWorkspaceStore } from '@/store/useWorkspaceStore';
import { SystemStatusModal } from './SystemStatusModal';
import { cn } from '@/lib/cn';

const NAV_ITEMS = [
  { to: '/', label: 'Voice Studio', jp: '音声翻訳', icon: Languages, end: true },
  { to: '/sessions', label: 'Live Sessions', jp: '会議記録', icon: MessagesSquare, end: false },
  { to: '/voices', label: 'Voices', jp: 'AI音声', icon: AudioLines, end: false },
  { to: '/glossary', label: 'Glossary', jp: '用語集', icon: BookOpenText, end: false },
];

export function AppShell() {
  const navigate = useNavigate();
  const { theme, toggleTheme, autoSpeak, setAutoSpeak } = useWorkspaceStore();
  const { user, logout } = useAuthStore();
  const [statusOpen, setStatusOpen] = useState(false);

  const { data: health, isError } = useQuery({
    queryKey: ['health'],
    queryFn: healthService.getHealth,
    refetchInterval: 30000,
    retry: 1,
  });

  const backendOnline = !isError && health?.status === 'ok';

  return (
    <div className="relative min-h-screen flex flex-col bg-[#F8FAFC] dark:bg-[#070B14] text-slate-900 dark:text-slate-100 transition-colors">
      {/* Subtle Ambient Aurora Mesh */}
      <div className="pointer-events-none fixed inset-0 overflow-hidden z-0">
        <div className="animate-aurora absolute -top-36 left-[12%] h-[380px] w-[520px] rounded-full bg-indigo-400/12 dark:bg-indigo-500/14 blur-3xl" />
        <div className="animate-aurora-delayed absolute top-24 right-[8%] h-[340px] w-[460px] rounded-full bg-teal-400/10 dark:bg-emerald-500/12 blur-3xl" />
        <div className="animate-aurora absolute bottom-[-120px] left-[35%] h-[320px] w-[520px] rounded-full bg-rose-400/8 dark:bg-purple-500/12 blur-3xl" />
      </div>

      {/* Minimalist Glassmorphic Top Header */}
      <header className="sticky top-0 z-30 border-b border-slate-200/70 dark:border-white/8 bg-white/78 dark:bg-[#0B1120]/78 backdrop-blur-xl">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-3 px-4 py-3 sm:px-6">
          {/* Brand */}
          <NavLink to="/" className="flex items-center gap-2.5 group">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-slate-900 text-white dark:bg-white dark:text-slate-950 font-bold text-sm shadow-xs group-hover:scale-105 transition">
              蟬
            </div>
            <div className="leading-tight">
              <div className="flex items-center gap-1.5">
                <span className="text-sm font-bold tracking-tight">Cicada</span>
                <span className="rounded-md bg-indigo-500/10 px-1.5 py-0.5 text-[10px] font-semibold text-indigo-600 dark:text-indigo-300">
                  EN ⇄ JP
                </span>
              </div>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 hidden sm:block">
                Real-Time Voice Translation & Interpreting
              </p>
            </div>
          </NavLink>

          {/* Center Bento Nav Pills */}
          <nav className="flex items-center gap-1 rounded-full p-1 glass-pill">
            {NAV_ITEMS.map(({ to, label, jp, icon: Icon, end }) => (
              <NavLink
                key={to}
                to={to}
                end={end}
                className={({ isActive }) =>
                  cn(
                    'flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-semibold transition-all',
                    isActive
                      ? 'bg-slate-900 text-white shadow-xs dark:bg-white dark:text-slate-950'
                      : 'text-slate-600 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white',
                  )
                }
              >
                <Icon className="h-3.5 w-3.5" />
                <span>{label}</span>
                <span className="hidden lg:inline text-[10px] opacity-65 font-jp">{jp}</span>
              </NavLink>
            ))}
          </nav>

          {/* Right Controls: Status, Auto-TTS, High-Contrast Light/Dark Toggle */}
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setStatusOpen(true)}
              className="hidden md:inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-medium glass-pill hover:border-slate-300 dark:hover:border-slate-700 transition cursor-pointer"
              title="Inspect live Backend, MongoDB & Gemini AI status"
            >
              <span
                className={cn(
                  'h-2 w-2 rounded-full',
                  backendOnline ? 'bg-emerald-500' : 'bg-amber-500 animate-pulse',
                )}
              />
              <span>{backendOnline ? 'Gemini Live' : 'Connecting'}</span>
            </button>

            <button
              type="button"
              onClick={() => setAutoSpeak(!autoSpeak)}
              title={autoSpeak ? 'Auto voice playback ON' : 'Auto voice playback muted'}
              className={cn(
                'flex h-9 w-9 items-center justify-center rounded-full glass-pill transition cursor-pointer',
                autoSpeak
                  ? 'text-indigo-600 dark:text-indigo-300'
                  : 'text-slate-400 dark:text-slate-500',
              )}
            >
              {autoSpeak ? <Volume2 className="h-4 w-4" /> : <VolumeX className="h-4 w-4" />}
            </button>

            <button
              type="button"
              onClick={toggleTheme}
              title={
                theme === 'light'
                  ? 'Switch to Dark Mode (low-light comfort)'
                  : 'Switch to High-Contrast White Mode (outdoor readability)'
              }
              className="flex h-9 items-center gap-1.5 rounded-full px-3 glass-pill text-xs font-semibold hover:scale-[1.02] transition cursor-pointer"
            >
              {theme === 'light' ? (
                <>
                  <Sun className="h-4 w-4 text-amber-500" />
                  <span className="hidden sm:inline">Light</span>
                </>
              ) : (
                <>
                  <Moon className="h-4 w-4 text-indigo-300" />
                  <span className="hidden sm:inline">Dark</span>
                </>
              )}
            </button>

            {user && (
              <div className="flex items-center gap-1.5 rounded-full pl-1.5 pr-2 py-1 glass-pill">
                <div
                  title={`${user.username} (${user.email})`}
                  className="flex h-6 w-6 items-center justify-center rounded-full bg-indigo-600 text-[11px] font-bold text-white uppercase"
                >
                  {user.username.charAt(0)}
                </div>
                <span
                  title={user.email}
                  className="hidden xl:inline max-w-[110px] truncate text-xs font-semibold"
                >
                  {user.username}
                </span>
                <button
                  type="button"
                  onClick={() => {
                    logout();
                    navigate('/login');
                  }}
                  title="Sign out"
                  className="rounded-full p-1 text-slate-400 hover:text-rose-500 transition cursor-pointer"
                >
                  <LogOut className="h-3.5 w-3.5" />
                </button>
              </div>
            )}
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="relative z-10 flex-1 mx-auto w-full max-w-7xl px-4 py-5 sm:px-6">
        <Outlet />
      </main>

      <SystemStatusModal open={statusOpen} onClose={() => setStatusOpen(false)} />
    </div>
  );
}
