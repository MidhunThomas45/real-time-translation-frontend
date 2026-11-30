import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  ArrowRight,
  ArrowUpRight,
  AudioLines,
  BookOpenText,
  Check,
  Copy,
  Globe,
  Languages,
  Link2,
  Plus,
  Search,
  Users,
  Video,
  X,
} from 'lucide-react';
import { toast } from 'sonner';
import { cn } from '@/lib/cn';
import { extractRoomCode, meetingService } from '@/services/meetingService';
import { sessionService } from '@/services/sessionService';
import { useAuthStore } from '@/store/useAuthStore';
import { useWorkspaceStore } from '@/store/useWorkspaceStore';
import { formatLangDisplay, MEETING_LANGUAGES } from '@/types/meeting';

export function MeetingsHomePage() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const user = useAuthStore((s) => s.user);
  const { myLanguage, setMyLanguage, ttsVoice } = useWorkspaceStore();
  const isJp = myLanguage === 'ja';

  const [joinCodeInput, setJoinCodeInput] = useState('');
  const [roomFilter, setRoomFilter] = useState<'all' | 'live'>('all');
  const [searchText, setSearchText] = useState('');
  const [newModalOpen, setNewModalOpen] = useState(false);
  const [customTitle, setCustomTitle] = useState('');
  const [copiedCode, setCopiedCode] = useState<string | null>(null);

  const { data: meetingsData, isLoading } = useQuery({
    queryKey: ['meetings'],
    queryFn: () => meetingService.listMeetings(25),
    refetchInterval: 12000,
  });

  const { data: sessionsData } = useQuery({
    queryKey: ['sessions', 'summary-count'],
    queryFn: () => sessionService.listSessions({ limit: 20 }),
    staleTime: 30000,
  });

  const createMeetingMut = useMutation({
    mutationFn: (opts?: { title?: string; copyOnly?: boolean }) =>
      meetingService.createMeeting({
        title:
          opts?.title?.trim() ||
          (isJp
            ? `${user?.username || 'ホスト'}のミーティング`
            : `${user?.username || 'Host'}'s Meeting`),
        hostName: user?.username || 'Host',
        language: myLanguage,
      }),
    onSuccess: (room, vars) => {
      queryClient.invalidateQueries({ queryKey: ['meetings'] });
      const link = `${window.location.origin}/meet/${room.roomCode}`;
      navigator.clipboard.writeText(link).catch(() => undefined);
      setNewModalOpen(false);
      setCustomTitle('');
      if (vars?.copyOnly) {
        toast.success(isJp ? `招待リンクをコピーしました: ${room.roomCode}` : `Invite link copied: ${room.roomCode}`);
      } else {
        toast.success(isJp ? '会議リンクをコピーしました' : 'Meeting link copied — ready to join');
        navigate(`/meet/${room.roomCode}`);
      }
    },
    onError: (err) => toast.error(err instanceof Error ? err.message : 'Could not create meeting'),
  });

  const allMeetings = meetingsData?.meetings || [];
  const liveRoomsCount = allMeetings.filter((m) => (m.activeParticipants?.length || 0) > 0).length;

  const filteredMeetings = allMeetings.filter((m) => {
    if (roomFilter === 'live' && (m.activeParticipants?.length || 0) === 0) return false;
    if (searchText.trim()) {
      const q = searchText.toLowerCase();
      return m.title.toLowerCase().includes(q) || m.roomCode.toLowerCase().includes(q);
    }
    return true;
  });

  const handleJoinSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const code = extractRoomCode(joinCodeInput);
    if (!code) return;
    navigate(`/meet/${code}`);
  };

  const firstName = (user?.username || 'there').split(' ')[0];

  return (
    <div className="space-y-7 font-jp">
      {/* 1. CLEAN EXECUTIVE HEADER */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">
            {isJp ? `こんにちは、${firstName}さん` : `Welcome back, ${firstName}`}
          </h1>
          <p className="mt-1 text-xs sm:text-sm text-slate-500 dark:text-slate-400">
            {isJp
              ? '会議リンクを作成して共有するだけ。各自の選んだ言語でリアルタイムに通話できます。'
              : 'Start an instant room or paste an invite code — everyone speaks and hears in their own language.'}
          </p>
        </div>

        <div className="flex items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={() => setNewModalOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#121722] px-3.5 py-2.5 text-xs font-semibold hover:bg-slate-50 dark:hover:bg-white/[0.04] transition cursor-pointer"
          >
            <Link2 className="h-3.5 w-3.5 text-slate-500" />
            <span>{isJp ? 'リンクのみ作成' : 'Schedule Link'}</span>
          </button>

          <button
            type="button"
            disabled={createMeetingMut.isPending}
            onClick={() => createMeetingMut.mutate({ copyOnly: false })}
            className="inline-flex items-center gap-2 rounded-xl bg-slate-900 text-white hover:bg-indigo-600 dark:bg-white dark:text-slate-950 dark:hover:bg-indigo-400 px-4 py-2.5 text-xs font-bold shadow-xs transition cursor-pointer"
          >
            <Plus className="h-4 w-4" />
            <span>{isJp ? '新しい会議を開始' : 'New Meeting'}</span>
          </button>
        </div>
      </div>

      {/* 2. UNIFIED COMMAND BAR: INLINE JOIN + MY SINGLE LANGUAGE */}
      <div className="app-panel rounded-2xl p-3 sm:p-4 flex flex-col lg:flex-row items-stretch lg:items-center gap-3">
        {/* Inline Join Form */}
        <form onSubmit={handleJoinSubmit} className="flex flex-1 items-center gap-2">
          <div className="relative flex-1">
            <Video className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
            <input
              value={joinCodeInput}
              onChange={(e) => setJoinCodeInput(e.target.value)}
              placeholder={
                isJp
                  ? '会議コード (例: kze-jpna-mth) または招待リンクを貼り付け…'
                  : 'Paste meeting link or enter room code (e.g. kze-jpna-mth)…'
              }
              className="w-full rounded-xl border border-slate-200/90 dark:border-white/10 bg-slate-50/70 dark:bg-[#151A26] pl-10 pr-3.5 py-2.5 text-xs sm:text-sm font-mono-code focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>
          <button
            type="submit"
            disabled={!extractRoomCode(joinCodeInput)}
            className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 px-4 py-2.5 text-xs font-bold text-white transition cursor-pointer disabled:opacity-35 shrink-0"
          >
            <span>{isJp ? '参加する' : 'Join Room'}</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </form>

        <div className="hidden lg:block h-7 w-px bg-slate-200 dark:bg-white/10" />

        {/* Single My Language Selector */}
        <div className="flex items-center justify-between sm:justify-start gap-2.5 rounded-xl border border-slate-200/80 dark:border-white/10 bg-slate-50/70 dark:bg-[#151A26] px-3.5 py-2">
          <div className="flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400 shrink-0">
            <Globe className="h-3.5 w-3.5 text-indigo-500" />
            <span>{isJp ? '自分の言語:' : 'My Language:'}</span>
          </div>
          <select
            value={myLanguage}
            onChange={(e) => setMyLanguage(e.target.value)}
            className="bg-transparent text-xs font-bold text-slate-900 dark:text-white cursor-pointer focus:outline-none"
          >
            {MEETING_LANGUAGES.map((l) => (
              <option key={l.code} value={l.code} className="bg-white dark:bg-slate-900">
                {l.name} ({l.native})
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* 3. MINIMALIST METRIC STRIP */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
        <div className="app-panel rounded-2xl p-4 flex items-center justify-between">
          <div>
            <div className="text-xs text-slate-500 dark:text-slate-400">
              {isJp ? '作成済み会議ルーム' : 'Meeting Rooms'}
            </div>
            <div className="mt-1 flex items-baseline gap-2">
              <span className="text-2xl font-bold tracking-tight">{allMeetings.length}</span>
              {liveRoomsCount > 0 && (
                <span className="text-xs font-semibold text-emerald-600 dark:text-emerald-400">
                  · {liveRoomsCount} {isJp ? '通話中' : 'live now'}
                </span>
              )}
            </div>
          </div>
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-slate-100 dark:bg-white/[0.05] text-slate-600 dark:text-slate-300">
            <Video className="h-4 w-4" />
          </div>
        </div>

        <Link
          to="/sessions"
          className="app-panel rounded-2xl p-4 flex items-center justify-between hover:border-slate-300 dark:hover:border-white/20 transition group"
        >
          <div>
            <div className="text-xs text-slate-500 dark:text-slate-400">
              {isJp ? '保存された議事録・記録' : 'Saved Transcripts & Notes'}
            </div>
            <div className="mt-1 text-2xl font-bold tracking-tight">
              {sessionsData?.count ?? 0}
            </div>
          </div>
          <ArrowUpRight className="h-4 w-4 text-slate-400 group-hover:text-slate-900 dark:group-hover:text-white transition" />
        </Link>

        <Link
          to="/voices"
          className="app-panel rounded-2xl p-4 flex items-center justify-between hover:border-slate-300 dark:hover:border-white/20 transition group"
        >
          <div className="min-w-0">
            <div className="text-xs text-slate-500 dark:text-slate-400">
              {isJp ? '現在の通訳プロファイル' : 'Interpreter Profile'}
            </div>
            <div className="mt-1 text-sm font-bold truncate">
              {formatLangDisplay(myLanguage)} · {ttsVoice}
            </div>
          </div>
          <ArrowUpRight className="h-4 w-4 text-slate-400 group-hover:text-slate-900 dark:group-hover:text-white transition shrink-0" />
        </Link>
      </div>

      {/* 4. CLEAN MEETINGS LIST PANEL */}
      <div className="app-panel rounded-2xl overflow-hidden">
        {/* Table Toolbar */}
        <div className="flex flex-wrap items-center justify-between gap-3 px-5 py-3.5 border-b border-slate-200/70 dark:border-white/[0.06]">
          <div className="flex items-center gap-1 rounded-lg bg-slate-100/80 dark:bg-[#161B28] p-0.5 text-xs font-semibold">
            <button
              type="button"
              onClick={() => setRoomFilter('all')}
              className={cn(
                'rounded-md px-3 py-1 transition cursor-pointer',
                roomFilter === 'all'
                  ? 'bg-white text-slate-900 shadow-2xs dark:bg-slate-800 dark:text-white'
                  : 'text-slate-500 dark:text-slate-400',
              )}
            >
              {isJp ? 'すべて' : 'All Rooms'} ({allMeetings.length})
            </button>
            <button
              type="button"
              onClick={() => setRoomFilter('live')}
              className={cn(
                'rounded-md px-3 py-1 transition cursor-pointer',
                roomFilter === 'live'
                  ? 'bg-white text-slate-900 shadow-2xs dark:bg-slate-800 dark:text-white'
                  : 'text-slate-500 dark:text-slate-400',
              )}
            >
              {isJp ? 'アクティブ' : 'Live Now'} ({liveRoomsCount})
            </button>
          </div>

          <div className="relative w-full sm:w-56">
            <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-400" />
            <input
              value={searchText}
              onChange={(e) => setSearchText(e.target.value)}
              placeholder={isJp ? 'ルームを検索…' : 'Filter rooms…'}
              className="w-full rounded-lg border border-slate-200/80 dark:border-white/10 bg-transparent pl-8 pr-3 py-1.5 text-xs focus:outline-none focus:border-indigo-500"
            />
          </div>
        </div>

        {/* Rows */}
        {isLoading ? (
          <div className="py-14 text-center text-xs text-slate-400">
            {isJp ? '読み込み中…' : 'Loading rooms…'}
          </div>
        ) : filteredMeetings.length === 0 ? (
          <div className="py-14 px-4 text-center space-y-3">
            <p className="text-sm font-semibold text-slate-700 dark:text-slate-200">
              {isJp ? '会議ルームがまだありません' : 'No meeting rooms yet'}
            </p>
            <p className="text-xs text-slate-400 max-w-sm mx-auto">
              {isJp
                ? '「新しい会議を開始」をクリックすると、すぐに共有可能なリンクが発行されます。'
                : 'Create a meeting room to get a shareable link you can send to anyone.'}
            </p>
            <button
              type="button"
              onClick={() => createMeetingMut.mutate({ copyOnly: false })}
              className="inline-flex items-center gap-1.5 rounded-xl bg-slate-900 text-white dark:bg-white dark:text-slate-950 px-4 py-2 text-xs font-bold cursor-pointer"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>{isJp ? '最初の会議を作成' : 'Create First Meeting'}</span>
            </button>
          </div>
        ) : (
          <div className="divide-y divide-slate-200/60 dark:divide-white/[0.05]">
            {filteredMeetings.map((m) => {
              const shareUrl = `${window.location.origin}/meet/${m.roomCode}`;
              const liveCount = m.activeParticipants?.length || 0;
              const isCopied = copiedCode === m.roomCode;

              return (
                <div
                  key={m.id}
                  className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 px-5 py-3.5 hover:bg-slate-50/70 dark:hover:bg-white/[0.02] transition"
                >
                  <div className="flex items-start sm:items-center gap-3 min-w-0">
                    <span
                      className={cn(
                        'mt-1.5 sm:mt-0 h-2 w-2 rounded-full shrink-0',
                        liveCount > 0 ? 'bg-emerald-500 animate-pulse' : 'bg-slate-300 dark:bg-slate-600',
                      )}
                    />
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-sm font-semibold truncate">{m.title}</span>
                        <code className="rounded-md bg-slate-100 dark:bg-white/[0.06] px-2 py-0.5 text-[11px] font-mono-code text-slate-600 dark:text-slate-300">
                          {m.roomCode}
                        </code>
                        {liveCount > 0 && (
                          <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/12 px-2 py-0.5 text-[10px] font-semibold text-emerald-600 dark:text-emerald-400">
                            <Users className="h-3 w-3" />
                            {liveCount} {isJp ? '参加中' : 'in call'}
                          </span>
                        )}
                      </div>
                      <div className="mt-0.5 text-[11px] text-slate-400">
                        {new Date(m.createdAt).toLocaleString()}
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0 self-end sm:self-auto">
                    <button
                      type="button"
                      onClick={() => {
                        navigator.clipboard.writeText(shareUrl);
                        setCopiedCode(m.roomCode);
                        toast.success(isJp ? 'リンクをコピーしました' : 'Invite link copied');
                        setTimeout(() => setCopiedCode(null), 1600);
                      }}
                      className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200/90 dark:border-white/10 px-3 py-1.5 text-xs font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-white/[0.05] transition cursor-pointer"
                    >
                      {isCopied ? (
                        <Check className="h-3.5 w-3.5 text-emerald-500" />
                      ) : (
                        <Copy className="h-3.5 w-3.5" />
                      )}
                      <span>{isCopied ? (isJp ? 'コピー済' : 'Copied') : isJp ? 'リンクをコピー' : 'Copy Link'}</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => navigate(`/meet/${m.roomCode}`)}
                      className="inline-flex items-center gap-1.5 rounded-xl bg-slate-900 text-white hover:bg-indigo-600 dark:bg-white dark:text-slate-950 dark:hover:bg-indigo-400 px-3.5 py-1.5 text-xs font-semibold transition cursor-pointer"
                    >
                      <span>{isJp ? '入室' : 'Join'}</span>
                      <ArrowRight className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* 5. SUBTLE WORKSPACE SHORTCUTS */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5">
        {[
          {
            to: '/studio',
            icon: Languages,
            title: isJp ? 'クイック音声・テキスト翻訳' : 'Quick Voice & Text Studio',
            desc: isJp ? '1対1の対面会話や文章の即時翻訳に' : 'Instant side-by-side EN ⇄ JP translation pad',
          },
          {
            to: '/voices',
            icon: AudioLines,
            title: isJp ? 'AI通訳ボイスの変更・作成' : 'Customize Interpreter Voice',
            desc: isJp ? '自然な日本語・英語音声の試聴と作成' : 'Preview neural voices or design a custom persona',
          },
          {
            to: '/glossary',
            icon: BookOpenText,
            title: isJp ? '専門用語・固有名詞の登録' : 'Domain Glossary Rules',
            desc: isJp ? '社内用語や人名の認識精度を向上' : 'Pin product names, readings, and terminology',
          },
        ].map(({ to, icon: Icon, title, desc }) => (
          <Link
            key={to}
            to={to}
            className="app-panel rounded-2xl p-4 flex items-start justify-between gap-3 hover:border-slate-300 dark:hover:border-white/20 transition group"
          >
            <div className="flex items-start gap-3">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-slate-100 dark:bg-white/[0.05] text-slate-700 dark:text-slate-300">
                <Icon className="h-4 w-4" />
              </div>
              <div>
                <div className="text-xs font-bold">{title}</div>
                <div className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">{desc}</div>
              </div>
            </div>
            <ArrowUpRight className="h-4 w-4 text-slate-400 group-hover:text-slate-900 dark:group-hover:text-white transition shrink-0" />
          </Link>
        ))}
      </div>

      {/* CREATE SCHEDULED LINK MODAL */}
      {newModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-xs p-4">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              createMeetingMut.mutate({ title: customTitle, copyOnly: true });
            }}
            className="app-panel w-full max-w-md rounded-2xl p-6 space-y-4 shadow-2xl"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold">
                {isJp ? '共有用会議リンクを作成' : 'Create Shareable Meeting Link'}
              </h3>
              <button
                type="button"
                onClick={() => setNewModalOpen(false)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 dark:hover:bg-white/6 cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div>
              <label className="block text-xs font-semibold mb-1.5">
                {isJp ? '会議タイトル' : 'Meeting Title'}
              </label>
              <input
                autoFocus
                value={customTitle}
                onChange={(e) => setCustomTitle(e.target.value)}
                placeholder={isJp ? '例: 東京チーム定例会' : 'e.g. Tokyo Product Review'}
                className="w-full rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-[#151A26] px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="submit"
                disabled={createMeetingMut.isPending}
                className="rounded-xl border border-slate-200 dark:border-white/10 px-4 py-2 text-xs font-semibold hover:bg-slate-100 dark:hover:bg-white/6 cursor-pointer"
              >
                {isJp ? 'リンクをコピーのみ' : 'Copy Link Only'}
              </button>
              <button
                type="button"
                onClick={() => createMeetingMut.mutate({ title: customTitle, copyOnly: false })}
                disabled={createMeetingMut.isPending}
                className="rounded-xl bg-slate-900 text-white dark:bg-white dark:text-slate-950 px-4 py-2 text-xs font-bold cursor-pointer"
              >
                {isJp ? '作成して入室' : 'Create & Join'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
