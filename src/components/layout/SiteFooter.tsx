import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { Globe, ShieldCheck } from 'lucide-react';
import { healthService } from '@/services/healthService';
import { useAuthStore } from '@/store/useAuthStore';
import { useWorkspaceStore } from '@/store/useWorkspaceStore';

export function SiteFooter({ compact = false }: { compact?: boolean }) {
  const user = useAuthStore((s) => s.user);
  const isJp = useWorkspaceStore((s) => s.myLanguage === 'ja');

  const { data: health, isError } = useQuery({
    queryKey: ['health'],
    queryFn: healthService.getHealth,
    staleTime: 30000,
    retry: 1,
  });

  const online = !isError && health?.status === 'ok';

  if (compact) {
    return (
      <footer className="mt-10 border-t border-slate-200/80 dark:border-white/8 pt-4 pb-2 flex flex-wrap items-center justify-between gap-3 text-xs text-slate-400 font-jp">
        <div className="flex items-center gap-2">
          <span className="font-semibold text-slate-600 dark:text-slate-300">J⇄E Easy</span>
          <span>·</span>
          <span>
            {isJp
              ? 'AIリアルタイム日英音声・ビデオ通訳プラットフォーム'
              : 'Real-Time AI Japanese ⇄ English Voice & Video Platform'}
          </span>
        </div>
        <div className="flex items-center gap-4">
          <Link to="/" className="hover:text-indigo-500">
            {isJp ? 'ホーム' : 'Home'}
          </Link>
          <Link to="/meetings" className="hover:text-indigo-500">
            {isJp ? '会議' : 'Meetings'}
          </Link>
          <Link to="/voices" className="hover:text-indigo-500">
            {isJp ? 'AI音声' : 'Voices'}
          </Link>
          <Link to="/glossary" className="hover:text-indigo-500">
            {isJp ? '用語集' : 'Glossary'}
          </Link>
        </div>
      </footer>
    );
  }

  return (
    <footer className="border-t border-slate-200/80 dark:border-white/8 bg-white dark:bg-[#0B0F17] text-slate-600 dark:text-slate-400 font-jp">
      <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6">
        <div className="grid grid-cols-1 gap-8 md:grid-cols-2 lg:grid-cols-5">
          {/* Brand Column */}
          <div className="lg:col-span-2 space-y-3.5">
            <div className="flex items-center gap-2.5">
              <div className="flex h-9 px-2.5 items-center justify-center rounded-xl bg-indigo-600 text-white font-extrabold text-xs tracking-tight">
                J⇄E
              </div>
              <span className="text-base font-bold text-slate-900 dark:text-white">
                J⇄E Easy
              </span>
            </div>
            <p className="max-w-sm text-xs leading-relaxed text-slate-500 dark:text-slate-400">
              {isJp
                ? 'Google Gemini搭載のリアルタイム音声・ビデオ通訳プラットフォーム。自分の言語を1つ選ぶだけで、相手の言葉があなたの言語の音声と字幕で自然に届きます。'
                : 'Real-time voice and video meetings powered by Google Gemini. Select only your own language — speech transcription, translation, and neural voice playback happen automatically.'}
            </p>
            <div className="inline-flex items-center gap-2 rounded-full border border-slate-200 dark:border-white/10 px-3 py-1 text-xs">
              <span
                className={`h-2 w-2 rounded-full ${
                  online ? 'bg-emerald-500' : 'bg-amber-500'
                }`}
              />
              <span>
                {online
                  ? isJp
                    ? 'AI翻訳システム正常稼働中'
                    : 'All AI Translation Systems Operational'
                  : isJp
                    ? 'バックエンド接続中…'
                    : 'Backend Connecting…'}
              </span>
            </div>
          </div>

          {/* Product Column */}
          <div className="space-y-2.5 text-xs">
            <h4 className="font-bold uppercase tracking-wider text-slate-900 dark:text-white text-[11px]">
              {isJp ? 'プラットフォーム' : 'Platform'}
            </h4>
            <ul className="space-y-2">
              <li>
                <Link to="/meetings" className="hover:text-indigo-500">
                  {isJp ? '会議ダッシュボード' : 'Meetings Dashboard'}
                </Link>
              </li>
              <li>
                <Link to="/studio" className="hover:text-indigo-500">
                  {isJp ? 'クイック音声翻訳' : 'Quick Voice Translator'}
                </Link>
              </li>
              <li>
                <Link to="/voices" className="hover:text-indigo-500">
                  {isJp ? 'AI音声＆ボイスデザイン' : 'AI Voices & Voice Design'}
                </Link>
              </li>
              <li>
                <Link to="/sessions" className="hover:text-indigo-500">
                  {isJp ? '会議録画＆AI議事録' : 'Recordings & AI Notes'}
                </Link>
              </li>
            </ul>
          </div>

          {/* Workspace & Control Column */}
          <div className="space-y-2.5 text-xs">
            <h4 className="font-bold uppercase tracking-wider text-slate-900 dark:text-white text-[11px]">
              {isJp ? 'ワークスペース' : 'Workspace'}
            </h4>
            <ul className="space-y-2">
              <li>
                <Link to="/glossary" className="hover:text-indigo-500">
                  {isJp ? 'カスタム専門用語集' : 'Custom Domain Glossary'}
                </Link>
              </li>
              {user?.role === 'admin' && (
                <li>
                  <Link
                    to="/admin"
                    className="inline-flex items-center gap-1 text-amber-600 dark:text-amber-400 font-semibold hover:underline"
                  >
                    <ShieldCheck className="h-3.5 w-3.5" />
                    {isJp ? '管理者コンソール' : 'Admin Control Console'}
                  </Link>
                </li>
              )}
              {!user ? (
                <>
                  <li>
                    <Link to="/login" className="hover:text-indigo-500">
                      {isJp ? 'ログイン' : 'Sign In'}
                    </Link>
                  </li>
                  <li>
                    <Link to="/signup" className="hover:text-indigo-500">
                      {isJp ? '無料アカウント作成' : 'Create Account'}
                    </Link>
                  </li>
                </>
              ) : (
                <li>
                  <span className="text-slate-400">
                    {isJp ? `ログイン中: ${user.username}` : `Signed in as ${user.username}`}
                  </span>
                </li>
              )}
            </ul>
          </div>

          {/* Languages Column (EN & JP Primary) */}
          <div className="space-y-2.5 text-xs">
            <h4 className="font-bold uppercase tracking-wider text-slate-900 dark:text-white text-[11px] flex items-center gap-1.5">
              <Globe className="h-3.5 w-3.5 text-indigo-500" />
              {isJp ? '対応言語' : 'Languages'}
            </h4>
            <p className="leading-relaxed text-slate-500 dark:text-slate-400">
              {isJp
                ? '日本語 (Japanese) ⇄ 英語 (English) を中心に、丁寧語・ビジネス敬語・ふりがな・ローマ字へ完全対応。'
                : 'Built for seamless English ⇄ 日本語 (Japanese) communication with Furigana, Romaji, and Polite/Keigo speech registers.'}
            </p>
          </div>
        </div>

        <div className="mt-10 border-t border-slate-200/80 dark:border-white/8 pt-6 flex flex-wrap items-center justify-between gap-4 text-xs text-slate-400">
          <p>
            © {new Date().getFullYear()} J⇄E Easy.{' '}
            {isJp
              ? 'FastAPI・MongoDB・WebRTC・Google Geminiで構築。'
              : 'Built with FastAPI, MongoDB, WebRTC & Google Gemini.'}
          </p>
          <p className="font-mono-code text-[11px]">
            {isJp ? '日英リアルタイム自動通訳 v2.0' : 'Japanese ⇄ English Auto-Routing v2.0'}
          </p>
        </div>
      </div>
    </footer>
  );
}
