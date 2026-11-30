import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  Activity,
  Ban,
  CheckCircle2,
  Copy,
  Database,
  ExternalLink,
  FileText,
  Plus,
  RefreshCw,
  Save,
  Search,
  Settings,
  ShieldCheck,
  StopCircle,
  Trash2,
  UserPlus,
  Users,
  Video,
  X,
  Zap,
} from 'lucide-react';
import { toast } from 'sonner';
import { cn } from '@/lib/cn';
import { adminService } from '@/services/adminService';
import { useAuthStore } from '@/store/useAuthStore';
import type { JapaneseRegister, PlatformSettings } from '@/types/api';
import { formatLangDisplay, MEETING_LANGUAGES } from '@/types/meeting';

type AdminTab = 'overview' | 'users' | 'meetings' | 'logs';

export function AdminDashboardPage() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const currentUser = useAuthStore((s) => s.user);

  const [tab, setTab] = useState<AdminTab>('overview');
  const [userSearch, setUserSearch] = useState('');
  const [createUserOpen, setCreateUserOpen] = useState(false);

  // New user form
  const [newUsername, setNewUsername] = useState('');
  const [newEmail, setNewEmail] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [newLang, setNewLang] = useState('en');
  const [newRole, setNewRole] = useState<'user' | 'admin'>('user');

  // Platform settings draft
  const [settingsDraft, setSettingsDraft] = useState<PlatformSettings | null>(null);

  const overviewQuery = useQuery({
    queryKey: ['admin', 'overview'],
    queryFn: adminService.getOverview,
    refetchInterval: 15000,
  });

  useEffect(() => {
    if (overviewQuery.data?.platformSettings && !settingsDraft) {
      setSettingsDraft(overviewQuery.data.platformSettings);
    }
  }, [overviewQuery.data, settingsDraft]);

  const usersQuery = useQuery({
    queryKey: ['admin', 'users', userSearch],
    queryFn: () => adminService.listUsers(userSearch),
    enabled: tab === 'users' || tab === 'overview',
  });

  const meetingsQuery = useQuery({
    queryKey: ['admin', 'meetings'],
    queryFn: adminService.listAllMeetings,
    enabled: tab === 'meetings' || tab === 'overview',
    refetchInterval: 10000,
  });

  const sessionsQuery = useQuery({
    queryKey: ['admin', 'sessions'],
    queryFn: adminService.listAllSessions,
    enabled: tab === 'logs',
  });

  const logsQuery = useQuery({
    queryKey: ['admin', 'logs'],
    queryFn: () => adminService.listLogs(80),
    enabled: tab === 'logs',
  });

  const createUserMut = useMutation({
    mutationFn: adminService.createUser,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin'] });
      setCreateUserOpen(false);
      setNewUsername('');
      setNewEmail('');
      setNewPassword('');
      toast.success('User created');
    },
    onError: (err) => toast.error(err instanceof Error ? err.message : 'Failed to create user'),
  });

  const updateUserMut = useMutation({
    mutationFn: ({ id, patch }: { id: string; patch: Parameters<typeof adminService.updateUser>[1] }) =>
      adminService.updateUser(id, patch),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin'] });
      toast.success('User updated');
    },
    onError: (err) => toast.error(err instanceof Error ? err.message : 'Update failed'),
  });

  const deleteUserMut = useMutation({
    mutationFn: adminService.deleteUser,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin'] });
      toast.success('User deleted');
    },
    onError: (err) => toast.error(err instanceof Error ? err.message : 'Delete failed'),
  });

  const saveSettingsMut = useMutation({
    mutationFn: adminService.updateSettings,
    onSuccess: (saved) => {
      setSettingsDraft(saved);
      queryClient.invalidateQueries({ queryKey: ['admin', 'overview'] });
      toast.success('Platform settings saved');
    },
    onError: (err) => toast.error(err instanceof Error ? err.message : 'Failed to save settings'),
  });

  const metrics = overviewQuery.data?.metrics;
  const sys = overviewQuery.data?.system;

  return (
    <div className="space-y-5">
      {/* Header & Refresh */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <ShieldCheck className="h-5 w-5 text-amber-500" />
            <h1 className="text-xl font-bold tracking-tight">Admin Control Console</h1>
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Centralized management for users, roles, live multilingual rooms, audit logs, and AI settings.
          </p>
        </div>

        <button
          type="button"
          onClick={() => queryClient.invalidateQueries({ queryKey: ['admin'] })}
          className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#111622] px-3.5 py-2 text-xs font-semibold hover:bg-slate-50 dark:hover:bg-white/5 cursor-pointer"
        >
          <RefreshCw className="h-3.5 w-3.5" />
          Refresh Data
        </button>
      </div>

      {/* Navigation Tabs */}
      <div className="flex flex-wrap items-center gap-1.5 border-b border-slate-200 dark:border-white/10 pb-2.5">
        {(
          [
            { id: 'overview', label: 'Overview & Settings', icon: Activity },
            { id: 'users', label: 'Users & Roles', icon: Users },
            { id: 'meetings', label: 'Live & All Meetings', icon: Video },
            { id: 'logs', label: 'Sessions & Audit Logs', icon: FileText },
          ] as const
        ).map(({ id, label, icon: Icon }) => (
          <button
            key={id}
            type="button"
            onClick={() => setTab(id)}
            className={cn(
              'inline-flex items-center gap-2 rounded-xl px-3.5 py-2 text-xs font-semibold transition cursor-pointer',
              tab === id
                ? 'bg-indigo-600 text-white'
                : 'text-slate-600 dark:text-slate-300 hover:bg-slate-200/60 dark:hover:bg-white/6',
            )}
          >
            <Icon className="h-3.5 w-3.5" />
            <span>{label}</span>
          </button>
        ))}
      </div>

      {/* TAB 1: OVERVIEW & GLOBAL SETTINGS */}
      {tab === 'overview' && (
        <div className="space-y-5">
          {/* KPI Cards */}
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
            {[
              { label: 'Total Users', value: metrics?.totalUsers ?? '—', sub: `${metrics?.adminUsers ?? 0} admins` },
              { label: 'Live Rooms', value: metrics?.activeLiveRooms ?? 0, sub: `${metrics?.liveParticipants ?? 0} in call now`, highlight: true },
              { label: 'All Meetings', value: metrics?.totalMeetings ?? '—', sub: 'Created links' },
              { label: 'Sessions', value: metrics?.totalSessions ?? '—', sub: 'Saved records' },
              { label: 'Translations', value: metrics?.totalTranslations ?? '—', sub: `${metrics?.avgLatencyMs ?? 0}ms avg` },
              { label: 'Glossary Rules', value: metrics?.totalGlossaryTerms ?? '—', sub: `${metrics?.totalShares ?? 0} share links` },
            ].map((card) => (
              <div
                key={card.label}
                className={cn(
                  'app-panel rounded-2xl p-4',
                  card.highlight && 'border-emerald-500/40',
                )}
              >
                <div className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                  {card.label}
                </div>
                <div className="mt-1 text-2xl font-bold">{card.value}</div>
                <div className="mt-0.5 text-[11px] text-slate-400">{card.sub}</div>
              </div>
            ))}
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
            {/* Global Platform Defaults Form */}
            {settingsDraft && (
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  saveSettingsMut.mutate(settingsDraft);
                }}
                className="lg:col-span-7 app-panel rounded-2xl p-5 space-y-4"
              >
                <div className="flex items-center gap-2 border-b border-slate-200 dark:border-white/10 pb-3">
                  <Settings className="h-4 w-4 text-indigo-500" />
                  <h2 className="text-sm font-bold">Global Platform Defaults</h2>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  <div>
                    <label className="block text-xs font-semibold mb-1">Default User Language</label>
                    <select
                      value={settingsDraft.defaultLanguage}
                      onChange={(e) =>
                        setSettingsDraft({ ...settingsDraft, defaultLanguage: e.target.value })
                      }
                      className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#161D2E] px-3 py-2 text-xs font-semibold"
                    >
                      {MEETING_LANGUAGES.map((l) => (
                        <option key={l.code} value={l.code}>
                          {l.name} ({l.native})
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold mb-1">Default Interpreter Voice</label>
                    <select
                      value={settingsDraft.defaultVoice}
                      onChange={(e) =>
                        setSettingsDraft({ ...settingsDraft, defaultVoice: e.target.value })
                      }
                      className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#161D2E] px-3 py-2 text-xs font-semibold"
                    >
                      {['Kore', 'Puck', 'ja-jp-advisor-2', 'Aoede', 'Charon', 'Zephyr'].map((v) => (
                        <option key={v} value={v}>
                          {v}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold mb-1">Default Speech Register</label>
                    <select
                      value={settingsDraft.defaultRegister}
                      onChange={(e) =>
                        setSettingsDraft({
                          ...settingsDraft,
                          defaultRegister: e.target.value as JapaneseRegister,
                        })
                      }
                      className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#161D2E] px-3 py-2 text-xs font-semibold"
                    >
                      <option value="polite">Polite (丁寧)</option>
                      <option value="keigo">Business Keigo (敬語)</option>
                      <option value="casual">Casual (日常)</option>
                      <option value="literal">Literal (直訳)</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold mb-1">
                      Auto-Notes Utterance Interval
                    </label>
                    <input
                      type="number"
                      min={2}
                      max={30}
                      value={settingsDraft.autoNotesInterval}
                      onChange={(e) =>
                        setSettingsDraft({
                          ...settingsDraft,
                          autoNotesInterval: Number(e.target.value) || 6,
                        })
                      }
                      className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#161D2E] px-3 py-2 text-xs font-semibold"
                    />
                  </div>
                </div>

                <label className="flex items-center gap-2 text-xs font-medium cursor-pointer">
                  <input
                    type="checkbox"
                    checked={settingsDraft.allowGuestJoin}
                    onChange={(e) =>
                      setSettingsDraft({ ...settingsDraft, allowGuestJoin: e.target.checked })
                    }
                  />
                  <span>Allow external guests with a meeting link to join without signing in</span>
                </label>

                <button
                  type="submit"
                  disabled={saveSettingsMut.isPending}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 px-4 py-2 text-xs font-bold text-white cursor-pointer"
                >
                  <Save className="h-3.5 w-3.5" />
                  {saveSettingsMut.isPending ? 'Saving…' : 'Save Platform Settings'}
                </button>
              </form>
            )}

            {/* Infrastructure & Gemini Engine Diagnostics */}
            <div className="lg:col-span-5 app-panel rounded-2xl p-5 space-y-3.5">
              <div className="flex items-center gap-2 border-b border-slate-200 dark:border-white/10 pb-3">
                <Database className="h-4 w-4 text-emerald-500" />
                <h2 className="text-sm font-bold">Infrastructure & AI Models</h2>
              </div>

              <div className="space-y-2.5 text-xs">
                <div className="flex items-center justify-between rounded-xl bg-slate-50 dark:bg-[#161D2E] px-3.5 py-2.5">
                  <span className="text-slate-500">Database Engine</span>
                  <span className="font-semibold text-emerald-600 dark:text-emerald-400">
                    {sys?.database?.ok ? `Online (${sys.database.backend})` : 'Disconnected'}
                  </span>
                </div>
                <div className="flex items-center justify-between rounded-xl bg-slate-50 dark:bg-[#161D2E] px-3.5 py-2.5">
                  <span className="text-slate-500">Fast Translation Model</span>
                  <code className="font-mono-code font-semibold">{sys?.models?.fastModel || '—'}</code>
                </div>
                <div className="flex items-center justify-between rounded-xl bg-slate-50 dark:bg-[#161D2E] px-3.5 py-2.5">
                  <span className="text-slate-500">Audio ASR Model</span>
                  <code className="font-mono-code font-semibold">{sys?.models?.audioModel || '—'}</code>
                </div>
                <div className="flex items-center justify-between rounded-xl bg-slate-50 dark:bg-[#161D2E] px-3.5 py-2.5">
                  <span className="text-slate-500">Neural TTS Model</span>
                  <code className="font-mono-code font-semibold">{sys?.models?.ttsModel || '—'}</code>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: USERS & ROLES */}
      {tab === 'users' && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="app-panel flex flex-1 max-w-md items-center gap-2 rounded-xl px-3.5 py-2">
              <Search className="h-4 w-4 text-slate-400" />
              <input
                value={userSearch}
                onChange={(e) => setUserSearch(e.target.value)}
                placeholder="Search users by username or email…"
                className="flex-1 bg-transparent text-xs focus:outline-none"
              />
            </div>

            <button
              type="button"
              onClick={() => setCreateUserOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 px-4 py-2 text-xs font-bold text-white cursor-pointer"
            >
              <UserPlus className="h-3.5 w-3.5" />
              Add User
            </button>
          </div>

          <div className="app-panel rounded-2xl overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-slate-200 dark:border-white/10 text-[11px] uppercase text-slate-400">
                <tr>
                  <th className="px-4 py-3">User</th>
                  <th className="px-4 py-3">Language</th>
                  <th className="px-4 py-3">Role</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3">Created</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200/70 dark:divide-white/6">
                {(usersQuery.data || []).map((u) => {
                  const isSelf = u.id === currentUser?.id;
                  return (
                    <tr key={u.id} className="hover:bg-slate-50/70 dark:hover:bg-white/[0.02]">
                      <td className="px-4 py-3">
                        <div className="font-semibold text-slate-900 dark:text-white">
                          {u.username} {isSelf && <span className="text-indigo-500">(You)</span>}
                        </div>
                        <div className="text-[11px] text-slate-400">{u.email}</div>
                      </td>
                      <td className="px-4 py-3 font-medium">
                        {formatLangDisplay(u.preferredLanguage)}
                      </td>
                      <td className="px-4 py-3">
                        <select
                          disabled={isSelf}
                          value={u.role}
                          onChange={(e) =>
                            updateUserMut.mutate({
                              id: u.id,
                              patch: { role: e.target.value as 'admin' | 'user' },
                            })
                          }
                          className="rounded-lg border border-slate-200 dark:border-slate-700 bg-transparent px-2 py-1 text-xs font-semibold disabled:opacity-50"
                        >
                          <option value="user" className="bg-white dark:bg-slate-900">Member</option>
                          <option value="admin" className="bg-white dark:bg-slate-900">Admin</option>
                        </select>
                      </td>
                      <td className="px-4 py-3">
                        <span
                          className={cn(
                            'inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-bold',
                            u.isActive
                              ? 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400'
                              : 'bg-rose-500/15 text-rose-600 dark:text-rose-400',
                          )}
                        >
                          {u.isActive ? (
                            <>
                              <CheckCircle2 className="h-3 w-3" /> Active
                            </>
                          ) : (
                            <>
                              <Ban className="h-3 w-3" /> Suspended
                            </>
                          )}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-slate-400">
                        {new Date(u.createdAt).toLocaleDateString()}
                      </td>
                      <td className="px-4 py-3 text-right space-x-1">
                        {!isSelf && (
                          <>
                            <button
                              type="button"
                              onClick={() =>
                                updateUserMut.mutate({
                                  id: u.id,
                                  patch: { isActive: !u.isActive },
                                })
                              }
                              className="rounded-lg border border-slate-200 dark:border-slate-700 px-2.5 py-1 text-[11px] font-semibold hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                            >
                              {u.isActive ? 'Suspend' : 'Activate'}
                            </button>
                            <button
                              type="button"
                              onClick={() => deleteUserMut.mutate(u.id)}
                              className="rounded-lg p-1.5 text-rose-500 hover:bg-rose-500/10 cursor-pointer align-middle"
                              title="Delete user"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 3: ALL MEETINGS & LIVE ROOM MODERATION */}
      {tab === 'meetings' && (
        <div className="app-panel rounded-2xl divide-y divide-slate-200/70 dark:divide-white/6">
          {(meetingsQuery.data?.meetings || []).length === 0 ? (
            <div className="p-10 text-center text-xs text-slate-400">No meetings found.</div>
          ) : (
            (meetingsQuery.data?.meetings || []).map((m) => {
              const livePeople = m.activeParticipants || [];
              return (
                <div
                  key={m.id}
                  className="p-4 sm:px-5 flex flex-wrap items-center justify-between gap-3"
                >
                  <div className="space-y-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-bold font-jp truncate">{m.title}</span>
                      <code className="rounded bg-slate-100 dark:bg-white/8 px-2 py-0.5 text-[11px] font-mono-code text-indigo-600 dark:text-indigo-400">
                        {m.roomCode}
                      </code>
                      {livePeople.length > 0 ? (
                        <span className="rounded-full bg-emerald-500/15 px-2 py-0.5 text-[10px] font-bold text-emerald-600 dark:text-emerald-400">
                          {livePeople.length} Live Now
                        </span>
                      ) : !m.active ? (
                        <span className="rounded-full bg-slate-200 dark:bg-white/10 px-2 py-0.5 text-[10px] text-slate-500">
                          Ended
                        </span>
                      ) : null}
                    </div>

                    <div className="text-xs text-slate-400">
                      Host: {m.hostName} · Utterances: {m.utteranceCount} · Created{' '}
                      {new Date(m.createdAt).toLocaleString()}
                    </div>

                    {livePeople.length > 0 && (
                      <div className="flex flex-wrap gap-1.5 pt-1">
                        {livePeople.map((p) => (
                          <span
                            key={p.participantId}
                            className="rounded-lg bg-indigo-500/10 px-2 py-0.5 text-[11px] font-semibold text-indigo-700 dark:text-indigo-300"
                          >
                            {p.displayName} ({formatLangDisplay(p.language)})
                          </span>
                        ))}
                      </div>
                    )}
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => {
                        navigator.clipboard.writeText(`${window.location.origin}/meet/${m.roomCode}`);
                        toast.success('Copied meeting link');
                      }}
                      className="rounded-lg border border-slate-200 dark:border-slate-700 p-2 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                      title="Copy invite link"
                    >
                      <Copy className="h-3.5 w-3.5" />
                    </button>

                    <button
                      type="button"
                      onClick={() => navigate(`/meet/${m.roomCode}`)}
                      className="inline-flex items-center gap-1 rounded-lg bg-indigo-600 px-3 py-1.5 text-xs font-semibold text-white cursor-pointer"
                    >
                      <ExternalLink className="h-3.5 w-3.5" />
                      Join
                    </button>

                    {m.active && (
                      <button
                        type="button"
                        onClick={async () => {
                          await adminService.forceEndMeeting(m.roomCode);
                          queryClient.invalidateQueries({ queryKey: ['admin'] });
                          toast.success('Ended meeting room');
                        }}
                        className="inline-flex items-center gap-1 rounded-lg bg-amber-500/15 text-amber-700 dark:text-amber-300 px-2.5 py-1.5 text-xs font-semibold cursor-pointer"
                      >
                        <StopCircle className="h-3.5 w-3.5" />
                        Force End
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={async () => {
                        await adminService.deleteMeeting(m.roomCode);
                        queryClient.invalidateQueries({ queryKey: ['admin'] });
                        toast.success('Deleted meeting room');
                      }}
                      className="rounded-lg p-2 text-rose-500 hover:bg-rose-500/10 cursor-pointer"
                      title="Delete room"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              );
            })
          )}
        </div>
      )}

      {/* TAB 4: ALL SESSIONS & TRANSLATION AUDIT LOGS */}
      {tab === 'logs' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          {/* Translation Audit Logs */}
          <div className="lg:col-span-7 app-panel rounded-2xl overflow-hidden">
            <div className="flex items-center justify-between px-5 py-3.5 border-b border-slate-200 dark:border-white/10">
              <div className="flex items-center gap-2 text-sm font-bold">
                <Zap className="h-4 w-4 text-indigo-500" />
                <span>Translation Latency Audit Logs</span>
              </div>
              <button
                type="button"
                onClick={async () => {
                  await adminService.clearLogs();
                  queryClient.invalidateQueries({ queryKey: ['admin'] });
                  toast.success('Cleared translation logs');
                }}
                className="text-xs font-semibold text-rose-500 hover:underline cursor-pointer"
              >
                Clear Logs
              </button>
            </div>

            <div className="divide-y divide-slate-200/70 dark:divide-white/6 max-h-[480px] overflow-y-auto">
              {(logsQuery.data?.logs || []).length === 0 ? (
                <div className="p-8 text-center text-xs text-slate-400">No translation logs recorded yet.</div>
              ) : (
                (logsQuery.data?.logs || []).map((lg, idx) => (
                  <div key={idx} className="px-5 py-3 space-y-1 text-xs">
                    <div className="flex items-center justify-between text-[11px] text-slate-400">
                      <span className="font-semibold uppercase text-indigo-600 dark:text-indigo-400">
                        {lg.detectedSourceLang} → {lg.targetLang}
                      </span>
                      <span className="font-mono-code">{Math.round(lg.latencyMs)}ms</span>
                    </div>
                    <p className="text-slate-600 dark:text-slate-300 font-jp">{lg.sourceText}</p>
                    <p className="font-semibold text-slate-900 dark:text-white font-jp">
                      → {lg.translatedText}
                    </p>
                  </div>
                ))
              )}
            </div>
          </div>

          {/* All Recorded Sessions */}
          <div className="lg:col-span-5 app-panel rounded-2xl overflow-hidden">
            <div className="px-5 py-3.5 border-b border-slate-200 dark:border-white/10 text-sm font-bold">
              All Recorded Sessions ({sessionsQuery.data?.count || 0})
            </div>
            <div className="divide-y divide-slate-200/70 dark:divide-white/6 max-h-[480px] overflow-y-auto">
              {(sessionsQuery.data?.sessions || []).map((s) => (
                <div
                  key={s.id}
                  className="px-5 py-3 flex items-center justify-between gap-2 text-xs"
                >
                  <div className="min-w-0">
                    <button
                      type="button"
                      onClick={() => navigate(`/sessions/${s.id}`)}
                      className="font-semibold hover:text-indigo-500 truncate block text-left cursor-pointer"
                    >
                      {s.title}
                    </button>
                    <span className="text-[11px] text-slate-400">
                      {s.lineCount} lines · {new Date(s.startedAt).toLocaleDateString()}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={async () => {
                      await adminService.deleteSession(s.id);
                      queryClient.invalidateQueries({ queryKey: ['admin'] });
                      toast.success('Session deleted');
                    }}
                    className="rounded-lg p-1.5 text-rose-500 hover:bg-rose-500/10 cursor-pointer"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* CREATE USER MODAL */}
      {createUserOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-xs p-4">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              createUserMut.mutate({
                username: newUsername.trim(),
                email: newEmail.trim().toLowerCase(),
                password: newPassword,
                preferredLanguage: newLang,
                role: newRole,
              });
            }}
            className="app-panel w-full max-w-md rounded-2xl p-6 space-y-3.5 shadow-2xl"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold">Create User Account</h3>
              <button
                type="button"
                onClick={() => setCreateUserOpen(false)}
                className="rounded-lg p-1 text-slate-400"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div>
              <label className="block text-xs font-semibold mb-1">Username</label>
              <input
                required
                minLength={2}
                value={newUsername}
                onChange={(e) => setNewUsername(e.target.value)}
                className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#161D2E] px-3 py-2 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold mb-1">Email (Unique)</label>
              <input
                required
                type="email"
                value={newEmail}
                onChange={(e) => setNewEmail(e.target.value)}
                className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#161D2E] px-3 py-2 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold mb-1">Password (min 6 chars)</label>
              <input
                required
                type="password"
                minLength={6}
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#161D2E] px-3 py-2 text-sm"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold mb-1">Language</label>
                <select
                  value={newLang}
                  onChange={(e) => setNewLang(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#161D2E] px-3 py-2 text-xs font-semibold"
                >
                  {MEETING_LANGUAGES.map((l) => (
                    <option key={l.code} value={l.code}>
                      {l.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold mb-1">Role</label>
                <select
                  value={newRole}
                  onChange={(e) => setNewRole(e.target.value as 'user' | 'admin')}
                  className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#161D2E] px-3 py-2 text-xs font-semibold"
                >
                  <option value="user">Member</option>
                  <option value="admin">Admin</option>
                </select>
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setCreateUserOpen(false)}
                className="rounded-xl px-4 py-2 text-xs font-semibold text-slate-500"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={createUserMut.isPending}
                className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2 text-xs font-bold text-white cursor-pointer"
              >
                <Plus className="h-3.5 w-3.5" />
                Create User
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
