import { useState } from 'react';
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import {
  AudioLines,
  BookOpenText,
  Globe,
  Languages,
  LogOut,
  Menu,
  MessagesSquare,
  Moon,
  PanelLeftClose,
  PanelLeftOpen,
  ShieldCheck,
  Sun,
  Video,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { authService } from '@/services/authService';
import { healthService } from '@/services/healthService';
import { useAuthStore } from '@/store/useAuthStore';
import { useWorkspaceStore } from '@/store/useWorkspaceStore';
import { MEETING_LANGUAGES } from '@/types/meeting';
import { SystemStatusModal } from './SystemStatusModal';
import { cn } from '@/lib/cn';

const WORKSPACE_NAV = [
  { to: '/meetings', en: 'Meetings', ja: '会議ルーム', icon: Video, end: true },
  { to: '/sessions', en: 'Recordings', ja: '録画・議事録', icon: MessagesSquare, end: false },
  { to: '/studio', en: 'Quick Translate', ja: 'クイック翻訳', icon: Languages, end: false },
  { to: '/voices', en: 'AI Voices', ja: 'AI音声', icon: AudioLines, end: false },
  { to: '/glossary', en: 'Glossary', ja: '専門用語集', icon: BookOpenText, end: false },
];

export function AppShell() {
  const navigate = useNavigate();
  const location = useLocation();
  const {
    theme,
    toggleTheme,
    sidebarCollapsed,
    setSidebarCollapsed,
    myLanguage,
    setMyLanguage,
    autoSpeak,
    setAutoSpeak,
  } = useWorkspaceStore();
  const { user, setUser, logout } = useAuthStore();

  const [statusOpen, setStatusOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const isInMeetingCall = location.pathname.startsWith('/meet/');
  const isJp = myLanguage === 'ja';
  const isAdmin = user?.role === 'admin';

  const { data: health, isError } = useQuery({
    queryKey: ['health'],
    queryFn: healthService.getHealth,
    refetchInterval: 30000,
    retry: 1,
  });

  const backendOnline = !isError && health?.status === 'ok';

  const handleLanguageChange = (langCode: string) => {
    setMyLanguage(langCode);
    if (user) {
      authService
        .updateMe({ preferredLanguage: langCode })
        .then((u) => setUser(u))
        .catch(() => undefined);
    }
  };

  const currentSectionTitle = (() => {
    if (location.pathname.startsWith('/admin')) return isJp ? '管理者コンソール' : 'Admin Console';
    const match = WORKSPACE_NAV.find((n) =>
      n.end ? location.pathname === n.to : location.pathname.startsWith(n.to),
    );
    return match ? (isJp ? match.ja : match.en) : 'J⇄E Easy';
  })();

  return (
    <div className="flex h-screen w-screen overflow-hidden bg-[#F8FAFC] dark:bg-[#090C12] text-slate-900 dark:text-slate-100">
      {/* DESKTOP SIDEBAR */}
      {!isInMeetingCall && (
        <aside
          className={cn(
            'hidden md:flex flex-col justify-between border-r border-slate-200/80 dark:border-white/[0.07] bg-white dark:bg-[#0D1119] transition-all duration-200 shrink-0 select-none',
            sidebarCollapsed ? 'w-[68px]' : 'w-[240px]',
          )}
        >
          <div>
            {/* Brand Row */}
            <div className="flex h-14 items-center justify-between px-4 border-b border-slate-200/70 dark:border-white/[0.06]">
              <NavLink to="/meetings" className="flex items-center gap-2.5 overflow-hidden">
                <div className="flex h-8 px-2 shrink-0 items-center justify-center rounded-lg bg-slate-900 text-white dark:bg-white dark:text-slate-950 font-extrabold text-[11px] tracking-tight">
                  J⇄E
                </div>
                {!sidebarCollapsed && (
                  <span className="text-sm font-bold tracking-tight truncate">J⇄E Easy</span>
                )}
              </NavLink>

              <button
                type="button"
                onClick={() => setSidebarCollapsed(!sidebarCollapsed)}
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 dark:hover:bg-white/6 cursor-pointer"
                title={sidebarCollapsed ? 'Expand' : 'Collapse'}
              >
                {sidebarCollapsed ? (
                  <PanelLeftOpen className="h-4 w-4" />
                ) : (
                  <PanelLeftClose className="h-4 w-4" />
                )}
              </button>
            </div>

            {/* Clean Monochrome Navigation */}
            <div className="p-2.5 space-y-0.5">
              {WORKSPACE_NAV.map(({ to, en, ja, icon: Icon, end }) => {
                const label = isJp ? ja : en;
                return (
                  <NavLink
                    key={to}
                    to={to}
                    end={end}
                    title={sidebarCollapsed ? label : undefined}
                    className={({ isActive }) =>
                      cn(
                        'flex items-center gap-3 rounded-xl px-3 py-2 text-[13px] font-medium transition-all font-jp',
                        isActive
                          ? 'bg-slate-900 text-white dark:bg-white dark:text-slate-950 font-semibold shadow-2xs'
                          : 'text-slate-600 hover:bg-slate-100/90 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-white/[0.05] dark:hover:text-white',
                        sidebarCollapsed && 'justify-center px-0',
                      )
                    }
                  >
                    <Icon className="h-4 w-4 shrink-0" />
                    {!sidebarCollapsed && <span className="truncate">{label}</span>}
                  </NavLink>
                );
              })}

              {isAdmin && (
                <div className="pt-3 mt-3 border-t border-slate-200/70 dark:border-white/[0.06]">
                  <NavLink
                    to="/admin"
                    title={sidebarCollapsed ? 'Admin Console' : undefined}
                    className={({ isActive }) =>
                      cn(
                        'flex items-center gap-3 rounded-xl px-3 py-2 text-[13px] font-medium transition-all font-jp',
                        isActive
                          ? 'bg-slate-900 text-white dark:bg-white dark:text-slate-950 font-semibold'
                          : 'text-slate-600 hover:bg-slate-100/90 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-white/[0.05] dark:hover:text-white',
                        sidebarCollapsed && 'justify-center px-0',
                      )
                    }
                  >
                    <ShieldCheck className="h-4 w-4 shrink-0" />
                    {!sidebarCollapsed && (
                      <span className="truncate">{isJp ? '管理者設定' : 'Admin Console'}</span>
                    )}
                  </NavLink>
                </div>
              )}
            </div>
          </div>

          {/* Sidebar Footer: My Language + Minimal User Profile */}
          <div className="p-3 space-y-3 border-t border-slate-200/70 dark:border-white/[0.06]">
            {!sidebarCollapsed && (
              <div className="space-y-1">
                <label className="flex items-center gap-1.5 px-1 text-[11px] font-medium text-slate-400">
                  <Globe className="h-3 w-3" />
                  <span>{isJp ? '使用言語' : 'My Language'}</span>
                </label>
                <select
                  value={myLanguage}
                  onChange={(e) => handleLanguageChange(e.target.value)}
                  className="w-full rounded-xl border border-slate-200/90 dark:border-white/10 bg-slate-50 dark:bg-[#141925] px-2.5 py-1.5 text-xs font-semibold cursor-pointer focus:outline-none"
                >
                  {MEETING_LANGUAGES.map((l) => (
                    <option key={l.code} value={l.code}>
                      {l.name} ({l.native})
                    </option>
                  ))}
                </select>
              </div>
            )}

            {user ? (
              <div
                className={cn(
                  'flex items-center justify-between gap-2 pt-1',
                  sidebarCollapsed && 'flex-col',
                )}
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-slate-200 dark:bg-slate-800 text-xs font-bold text-slate-700 dark:text-slate-200 uppercase">
                    {user.username.charAt(0)}
                  </div>
                  {!sidebarCollapsed && (
                    <div className="min-w-0">
                      <div className="text-xs font-semibold truncate">{user.username}</div>
                      <div className="text-[11px] text-slate-400 truncate">{user.email}</div>
                    </div>
                  )}
                </div>

                <button
                  type="button"
                  onClick={() => {
                    logout();
                    navigate('/');
                  }}
                  title={isJp ? 'ログアウト' : 'Sign out'}
                  className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-500/10 hover:text-rose-500 cursor-pointer shrink-0"
                >
                  <LogOut className="h-4 w-4" />
                </button>
              </div>
            ) : (
              <NavLink
                to="/login"
                className="flex w-full items-center justify-center rounded-xl bg-slate-900 text-white dark:bg-white dark:text-slate-950 py-2 text-xs font-semibold"
              >
                {sidebarCollapsed ? 'In' : 'Sign In'}
              </NavLink>
            )}
          </div>
        </aside>
      )}

      {/* MAIN CONTENT AREA */}
      <div className="flex flex-1 flex-col min-w-0 h-full overflow-hidden">
        {/* Clean Minimalist Top Bar */}
        {!isInMeetingCall && (
          <header className="flex h-14 shrink-0 items-center justify-between gap-3 border-b border-slate-200/70 dark:border-white/[0.06] bg-white/80 dark:bg-[#0D1119]/80 backdrop-blur-md px-4 sm:px-7">
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => setMobileMenuOpen(true)}
                className="md:hidden rounded-lg p-1.5 text-slate-600 dark:text-slate-300"
              >
                <Menu className="h-5 w-5" />
              </button>

              <h2 className="text-sm font-semibold tracking-tight font-jp">
                {currentSectionTitle}
              </h2>
            </div>

            <div className="flex items-center gap-2">
              {/* Subtle System Status Dot */}
              <button
                type="button"
                onClick={() => setStatusOpen(true)}
                className="hidden sm:inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-xs text-slate-500 hover:bg-slate-100 dark:hover:bg-white/5 transition cursor-pointer"
                title="System Diagnostics"
              >
                <span
                  className={cn(
                    'h-2 w-2 rounded-full',
                    backendOnline ? 'bg-emerald-500' : 'bg-amber-500 animate-pulse',
                  )}
                />
                <span>{backendOnline ? (isJp ? 'オンライン' : 'Online') : 'Connecting'}</span>
              </button>

              {/* Quick EN | 日本語 Segmented Switch */}
              <div className="inline-flex items-center rounded-lg border border-slate-200/90 dark:border-white/10 bg-slate-100/70 dark:bg-[#151A26] p-0.5 text-[11px] font-semibold">
                <button
                  type="button"
                  onClick={() => handleLanguageChange('en')}
                  className={cn(
                    'rounded-md px-2 py-0.5 transition cursor-pointer',
                    !isJp
                      ? 'bg-white text-slate-900 shadow-2xs dark:bg-slate-800 dark:text-white'
                      : 'text-slate-500 dark:text-slate-400',
                  )}
                >
                  EN
                </button>
                <button
                  type="button"
                  onClick={() => handleLanguageChange('ja')}
                  className={cn(
                    'rounded-md px-2 py-0.5 font-jp transition cursor-pointer',
                    isJp
                      ? 'bg-white text-slate-900 shadow-2xs dark:bg-slate-800 dark:text-white'
                      : 'text-slate-500 dark:text-slate-400',
                  )}
                >
                  日本語
                </button>
              </div>

              <button
                type="button"
                onClick={() => setAutoSpeak(!autoSpeak)}
                title={autoSpeak ? 'AI Voice Output ON' : 'AI Voice Output Muted'}
                className={cn(
                  'flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200/90 dark:border-white/10 transition cursor-pointer',
                  autoSpeak ? 'text-slate-900 dark:text-white' : 'text-slate-400',
                )}
              >
                {autoSpeak ? <Volume2 className="h-4 w-4" /> : <VolumeX className="h-4 w-4" />}
              </button>

              <button
                type="button"
                onClick={toggleTheme}
                className="flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200/90 dark:border-white/10 hover:bg-slate-100 dark:hover:bg-white/5 transition cursor-pointer"
                title={theme === 'light' ? 'Dark Mode' : 'Light Mode'}
              >
                {theme === 'light' ? (
                  <Sun className="h-4 w-4 text-amber-500" />
                ) : (
                  <Moon className="h-4 w-4 text-slate-300" />
                )}
              </button>
            </div>
          </header>
        )}

        {/* Workspace Scroll Canvas */}
        <main
          className={cn(
            'flex-1 overflow-y-auto',
            isInMeetingCall ? 'p-2 sm:p-4' : 'px-4 py-6 sm:px-8 sm:py-7 pb-24 md:pb-8',
          )}
        >
          <div className={cn('mx-auto w-full', isInMeetingCall ? 'max-w-[1600px] h-full' : 'max-w-5xl')}>
            <Outlet />
          </div>
        </main>

        {/* MOBILE BOTTOM NAVIGATION */}
        {!isInMeetingCall && (
          <nav className="md:hidden fixed bottom-0 inset-x-0 z-30 flex items-center justify-around border-t border-slate-200 dark:border-white/10 bg-white/95 dark:bg-[#0D1119]/95 backdrop-blur-md py-1.5 px-2">
            {WORKSPACE_NAV.slice(0, 4).map(({ to, en, ja, icon: Icon, end }) => (
              <NavLink
                key={to}
                to={to}
                end={end}
                className={({ isActive }) =>
                  cn(
                    'flex flex-col items-center gap-0.5 rounded-lg px-2.5 py-1 text-[10px] font-medium font-jp',
                    isActive
                      ? 'text-slate-900 dark:text-white font-bold'
                      : 'text-slate-400',
                  )
                }
              >
                <Icon className="h-4 w-4" />
                <span className="truncate max-w-[68px]">{isJp ? ja : en.split(' ')[0]}</span>
              </NavLink>
            ))}
            {isAdmin && (
              <NavLink
                to="/admin"
                className={({ isActive }) =>
                  cn(
                    'flex flex-col items-center gap-0.5 rounded-lg px-2.5 py-1 text-[10px] font-medium',
                    isActive ? 'text-slate-900 dark:text-white font-bold' : 'text-slate-400',
                  )
                }
              >
                <ShieldCheck className="h-4 w-4" />
                <span>{isJp ? '管理' : 'Admin'}</span>
              </NavLink>
            )}
          </nav>
        )}
      </div>

      {/* MOBILE DRAWER */}
      {mobileMenuOpen && (
        <div className="md:hidden fixed inset-0 z-50 flex">
          <div
            className="fixed inset-0 bg-black/50 backdrop-blur-xs"
            onClick={() => setMobileMenuOpen(false)}
          />
          <div className="relative z-10 flex w-72 flex-col justify-between bg-white dark:bg-[#0D1119] p-4 shadow-2xl">
            <div className="space-y-4">
              <div className="flex items-center justify-between border-b border-slate-200 dark:border-white/10 pb-3">
                <div className="flex items-center gap-2">
                  <div className="flex h-8 px-2 items-center justify-center rounded-lg bg-slate-900 text-white dark:bg-white dark:text-slate-950 font-extrabold text-[11px]">
                    J⇄E
                  </div>
                  <span className="font-bold text-sm">J⇄E Easy</span>
                </div>
                <button
                  type="button"
                  onClick={() => setMobileMenuOpen(false)}
                  className="rounded-lg p-1 text-slate-400"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>

              <div className="space-y-1">
                {WORKSPACE_NAV.map(({ to, en, ja, icon: Icon, end }) => (
                  <NavLink
                    key={to}
                    to={to}
                    end={end}
                    onClick={() => setMobileMenuOpen(false)}
                    className={({ isActive }) =>
                      cn(
                        'flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium font-jp',
                        isActive
                          ? 'bg-slate-900 text-white dark:bg-white dark:text-slate-950 font-semibold'
                          : 'text-slate-600 dark:text-slate-300',
                      )
                    }
                  >
                    <Icon className="h-4 w-4" />
                    <span>{isJp ? ja : en}</span>
                  </NavLink>
                ))}
                {isAdmin && (
                  <NavLink
                    to="/admin"
                    onClick={() => setMobileMenuOpen(false)}
                    className={({ isActive }) =>
                      cn(
                        'flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium font-jp',
                        isActive
                          ? 'bg-slate-900 text-white dark:bg-white dark:text-slate-950 font-semibold'
                          : 'text-slate-600 dark:text-slate-300',
                      )
                    }
                  >
                    <ShieldCheck className="h-4 w-4" />
                    <span>{isJp ? '管理者設定' : 'Admin Console'}</span>
                  </NavLink>
                )}
              </div>
            </div>

            {user && (
              <div className="border-t border-slate-200 dark:border-white/10 pt-3 flex items-center justify-between">
                <div className="truncate">
                  <div className="text-xs font-bold">{user.username}</div>
                  <div className="text-[11px] text-slate-400 truncate">{user.email}</div>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    logout();
                    setMobileMenuOpen(false);
                    navigate('/');
                  }}
                  className="rounded-lg p-2 text-rose-500"
                >
                  <LogOut className="h-4 w-4" />
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      <SystemStatusModal open={statusOpen} onClose={() => setStatusOpen(false)} />
    </div>
  );
}
