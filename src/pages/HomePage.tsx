import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  AudioLines,
  BookOpenCheck,
  FileSpreadsheet,
  Globe,
  Link2,
  ShieldCheck,
  Sparkles,
  Video,
} from 'lucide-react';
import { toast } from 'sonner';
import { SiteFooter } from '@/components/layout/SiteFooter';
import { SiteNavbar } from '@/components/layout/SiteNavbar';
import { extractRoomCode, meetingService } from '@/services/meetingService';
import { useAuthStore } from '@/store/useAuthStore';
import { useWorkspaceStore } from '@/store/useWorkspaceStore';

export function HomePage() {
  const navigate = useNavigate();
  const user = useAuthStore((s) => s.user);
  const myLanguage = useWorkspaceStore((s) => s.myLanguage);
  const isJp = myLanguage === 'ja';

  const [joinInput, setJoinInput] = useState('');
  const [creating, setCreating] = useState(false);

  const handleStartInstantMeeting = async () => {
    if (!user) {
      navigate('/signup');
      return;
    }
    setCreating(true);
    try {
      const room = await meetingService.createMeeting({
        title: `${user.username}'s Meeting`,
        hostName: user.username,
        language: myLanguage,
      });
      const link = `${window.location.origin}/meet/${room.roomCode}`;
      await navigator.clipboard.writeText(link).catch(() => undefined);
      toast.success(isJp ? '会議リンクをコピーしました' : 'Meeting created & invite link copied!');
      navigate(`/meet/${room.roomCode}`);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Could not create meeting');
    } finally {
      setCreating(false);
    }
  };

  const handleJoin = (e: React.FormEvent) => {
    e.preventDefault();
    const code = extractRoomCode(joinInput);
    if (!code) return;
    navigate(`/meet/${code}`);
  };

  const features = isJp
    ? [
        {
          icon: Globe,
          title: '1言語を選ぶだけのシンプル設計',
          desc: '各参加者は自分が話し、聞きたい言語を1つ選ぶだけ。バックエンドAIが全員へリアルタイムに通訳します。',
        },
        {
          icon: Video,
          title: 'WebRTCビデオ＆画面共有',
          desc: '共有リンクを送るだけで、ブラウザからすぐにビデオ通話と画面共有に参加できます。',
        },
        {
          icon: AudioLines,
          title: '自然なAI音声読み上げ',
          desc: '日本語・英語を含む16言語のニューラル音声で、相手の言葉を自然な声で再生します。',
        },
        {
          icon: BookOpenCheck,
          title: '日本語・英語の高精度対応',
          desc: '漢字のふりがな表示、ローマ字、丁寧語・ビジネス敬語の切り替え、専門用語集に対応。',
        },
        {
          icon: FileSpreadsheet,
          title: 'AI議事録＆要約自動生成',
          desc: '会議の要点、決定事項、ToDo、特性要因図（フィッシュボーン）を自動で整理します。',
        },
        {
          icon: ShieldCheck,
          title: '管理者コンソール完備',
          desc: 'ユーザー権限（管理者・一般）、アクティブな会議室、翻訳ログ、全体設定を一元管理。',
        },
      ]
    : [
        {
          icon: Globe,
          title: 'One-Language Simplicity',
          desc: 'Each participant selects only their own language. Speak naturally — the backend routes translations & voice audio to everyone else automatically.',
        },
        {
          icon: Video,
          title: 'WebRTC Video & Screen Share',
          desc: 'Share an instant /meet/xxx-xxxx-xxx link. Teammates and guests join with live camera, screen sharing, and smart original-audio ducking.',
        },
        {
          icon: AudioLines,
          title: 'Gemini Neural Voice Output',
          desc: 'Low-latency neural speech synthesis in native Japanese, English, and 14 global languages — plus custom Voice Design personas.',
        },
        {
          icon: BookOpenCheck,
          title: 'Japanese ↔ English Mastery',
          desc: 'Built-in Kanji Furigana, Hepburn Romaji, polite/Keigo business register steering, and custom domain glossaries.',
        },
        {
          icon: FileSpreadsheet,
          title: 'AI Notes & Fishbone Diagrams',
          desc: 'Automatically summarizes multi-speaker calls into executive summaries, action items, key terms, and visual Fishbone diagrams.',
        },
        {
          icon: ShieldCheck,
          title: 'Enterprise Admin Console',
          desc: 'Full administrative control over user roles (Admin / Member), live active meeting rooms, translation latency logs, and global defaults.',
        },
      ];

  return (
    <div className="min-h-screen flex flex-col bg-[#F6F8FC] dark:bg-[#090D16] text-slate-900 dark:text-slate-100">
      {/* Simple Clean Navbar */}
      <SiteNavbar />

      {/* PLAIN-TEXT CENTERED HERO SECTION (No Right-Side Card) */}
      <section className="relative overflow-hidden border-b border-slate-200/70 dark:border-white/8">
        <div
          className="pointer-events-none absolute inset-0 opacity-70 dark:opacity-100"
          style={{
            background:
              'radial-gradient(ellipse 60% 45% at 50% 20%, rgba(79,70,229,0.12), transparent 70%)',
          }}
        />

        <div className="relative mx-auto max-w-4xl px-4 py-20 sm:px-6 sm:py-28 text-center space-y-7">
          <div className="inline-flex items-center gap-2 rounded-full border border-indigo-500/25 bg-indigo-500/10 px-4 py-1.5 text-xs font-semibold text-indigo-700 dark:text-indigo-300">
            <Sparkles className="h-3.5 w-3.5" />
            <span>
              {isJp
                ? 'AIリアルタイム多言語オンライン会議'
                : 'Real-Time AI Multilingual Video & Voice Meetings'}
            </span>
          </div>

          <h1 className="text-4xl sm:text-6xl font-extrabold tracking-tight leading-[1.12] font-jp">
            {isJp ? (
              <>
                自分の言葉で話すだけ。
                <br />
                <span className="bg-gradient-to-r from-indigo-600 via-violet-500 to-emerald-500 bg-clip-text text-transparent">
                  相手には相手の言語で届く。
                </span>
              </>
            ) : (
              <>
                Speak your language.{' '}
                <span className="bg-gradient-to-r from-indigo-600 via-violet-500 to-emerald-500 bg-clip-text text-transparent">
                  Everyone hears theirs.
                </span>
              </>
            )}
          </h1>

          <p className="mx-auto max-w-2xl text-sm sm:text-lg text-slate-600 dark:text-slate-300 leading-relaxed font-jp">
            {isJp
              ? 'ワンクリックで会議リンクを作成し、共有するだけ。各参加者が自分の言語を1つ選べば、J⇄E EasyのAIが音声と字幕をリアルタイムで自動通訳します。'
              : 'Create a shareable meeting link in one click. Every participant picks only their own language, and J⇄E Easy automatically translates live speech and captions for everyone in real time.'}
          </p>

          {/* Centered Actions: Get Started / New Meeting + Join Input */}
          <div className="mx-auto flex max-w-xl flex-col sm:flex-row items-stretch sm:items-center justify-center gap-3 pt-2">
            <button
              type="button"
              disabled={creating}
              onClick={handleStartInstantMeeting}
              className="inline-flex items-center justify-center gap-2 rounded-2xl bg-indigo-600 hover:bg-indigo-700 px-6 py-3.5 text-sm font-bold text-white shadow-lg shadow-indigo-600/25 transition cursor-pointer shrink-0"
            >
              <Video className="h-4 w-4" />
              <span>
                {creating
                  ? isJp
                    ? '作成中…'
                    : 'Creating…'
                  : user
                    ? isJp
                      ? '新しい会議を開始'
                      : 'New Instant Meeting'
                    : isJp
                      ? '無料で始める'
                      : 'Get Started'}
              </span>
            </button>

            <form onSubmit={handleJoin} className="flex flex-1 items-center gap-2">
              <div className="relative flex-1">
                <Link2 className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                <input
                  value={joinInput}
                  onChange={(e) => setJoinInput(e.target.value)}
                  placeholder={isJp ? '会議コードまたはリンクを入力…' : 'Enter code or paste link…'}
                  className="w-full rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#111622] pl-10 pr-3.5 py-3.5 text-xs sm:text-sm font-mono-code focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>
              <button
                type="submit"
                disabled={!extractRoomCode(joinInput)}
                className="rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#111622] hover:border-indigo-500 px-4 py-3.5 text-xs sm:text-sm font-bold transition cursor-pointer disabled:opacity-40"
              >
                {isJp ? '参加' : 'Join'}
              </button>
            </form>
          </div>
        </div>
      </section>

      {/* HOW IT WORKS — 3 SIMPLE STEPS */}
      <section className="mx-auto max-w-6xl px-4 py-14 sm:px-6">
        <div className="text-center max-w-2xl mx-auto mb-10">
          <h2 className="text-2xl sm:text-3xl font-bold tracking-tight font-jp">
            {isJp ? '3ステップですぐに通訳会議' : 'How J⇄E Easy Works'}
          </h2>
          <p className="mt-2 text-xs sm:text-sm text-slate-500 dark:text-slate-400 font-jp">
            {isJp
              ? '複雑な設定は不要。リンクを共有するだけですぐに会話が始まります。'
              : 'No complex dual-language setup — just share a link and talk naturally.'}
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          {(isJp
            ? [
                {
                  step: '01',
                  title: '自分の言語を1つ選択',
                  desc: '日本語・英語など、自分が話し聞きたい言語を1つだけ選びます。',
                },
                {
                  step: '02',
                  title: '会議リンクを共有',
                  desc: '発行された /meet/xxx-xxxx-xxx リンクをチームや取引先に送ります。',
                },
                {
                  step: '03',
                  title: 'リアルタイム自動通訳',
                  desc: 'バックエンドAIが各参加者の選んだ言語へ音声と字幕を同時に届けます。',
                },
              ]
            : [
                {
                  step: '01',
                  title: 'Choose Only Your Language',
                  desc: 'Select English, 日本語, or any of 16 languages once. No confusing source/target pairs.',
                },
                {
                  step: '02',
                  title: 'Share One Meeting Link',
                  desc: 'Copy your /meet/xxx-xxxx-xxx link and send it to anyone on desktop or mobile.',
                },
                {
                  step: '03',
                  title: 'Speak & Hear Automatically',
                  desc: 'Our backend transcribes each speaker and delivers real-time neural voice & captions in each listener’s language.',
                },
              ]
          ).map((s) => (
            <div key={s.step} className="app-panel rounded-2xl p-6 space-y-2.5">
              <span className="inline-block rounded-lg bg-indigo-600/10 text-indigo-600 dark:text-indigo-400 px-2.5 py-1 text-xs font-mono-code font-bold">
                STEP {s.step}
              </span>
              <h3 className="text-base font-bold font-jp">{s.title}</h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed font-jp">
                {s.desc}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* PLATFORM FEATURES GRID */}
      <section className="border-t border-slate-200/70 dark:border-white/8 bg-white/60 dark:bg-[#0D121D]/60 py-14">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <div className="flex flex-wrap items-end justify-between gap-4 mb-8">
            <div>
              <h2 className="text-2xl font-bold tracking-tight font-jp">
                {isJp ? '主な機能' : 'Everything built in for global teams'}
              </h2>
              <p className="mt-1 text-xs sm:text-sm text-slate-500 dark:text-slate-400 font-jp">
                {isJp
                  ? '日常の打ち合わせからエグゼクティブ会議まで対応。'
                  : 'Designed for daily standups, client calls, and international collaboration.'}
              </p>
            </div>
            <Link
              to={user ? '/meetings' : '/signup'}
              className="inline-flex items-center gap-1.5 text-xs font-bold text-indigo-600 dark:text-indigo-400 hover:underline"
            >
              <span>{user ? (isJp ? 'ワークスペースを開く' : 'Open Workspace') : isJp ? 'アカウント作成' : 'Create Free Account'}</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {features.map(({ icon: Icon, title, desc }) => (
              <div key={title} className="app-panel rounded-2xl p-5 space-y-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-600/10 text-indigo-600 dark:text-indigo-400">
                  <Icon className="h-5 w-5" />
                </div>
                <h3 className="text-sm font-bold font-jp">{title}</h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed font-jp">
                  {desc}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* FOOTER */}
      <div className="mt-auto">
        <SiteFooter />
      </div>
    </div>
  );
}
