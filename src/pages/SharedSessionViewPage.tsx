import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { Lock, ShieldAlert } from 'lucide-react';
import { FuriganaText } from '@/components/common/FuriganaText';
import { NotesPanel } from '@/components/session/NotesPanel';
import { formatTimecode } from '@/lib/japanese';
import { shareService } from '@/services/shareService';
import type { ShareReadResponse } from '@/types/api';

export function SharedSessionViewPage() {
  const { shareId } = useParams<{ shareId: string }>();
  const [data, setData] = useState<ShareReadResponse | null>(null);
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!shareId) return;
    setLoading(true);
    shareService
      .readShare(shareId)
      .then((res) => {
        setData(res);
        setError(null);
      })
      .catch((err) => {
        setError(err instanceof Error ? err.message : 'Unable to load shared link');
      })
      .finally(() => setLoading(false));
  }, [shareId]);

  const handleUnlock = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!shareId || !password) return;
    setError(null);
    try {
      const unlocked = await shareService.unlockShare(shareId, password);
      setData(unlocked);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Incorrect password');
    }
  };

  if (loading) {
    return (
      <div className="mx-auto max-w-xl py-20 text-center text-sm text-slate-500">
        Loading shared bilingual record…
      </div>
    );
  }

  if (error && !data) {
    return (
      <div className="mx-auto max-w-md py-16">
        <div className="bento-card rounded-3xl p-8 text-center space-y-3">
          <ShieldAlert className="mx-auto h-8 w-8 text-rose-500" />
          <h1 className="text-base font-bold">Shared Link Unavailable</h1>
          <p className="text-xs text-slate-500">{error}</p>
          <Link
            to="/"
            className="inline-block rounded-xl bg-slate-900 px-4 py-2 text-xs font-semibold text-white dark:bg-white dark:text-slate-950"
          >
            Go to Cicada Studio
          </Link>
        </div>
      </div>
    );
  }

  if (data?.status === 'password_required') {
    return (
      <div className="mx-auto max-w-md py-16">
        <form onSubmit={handleUnlock} className="bento-card rounded-3xl p-7 space-y-4">
          <div className="flex items-center gap-2.5">
            <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-indigo-500/10 text-indigo-600">
              <Lock className="h-5 w-5" />
            </div>
            <div>
              <h1 className="text-base font-bold">Password-Protected Session</h1>
              <p className="text-xs text-slate-500">Enter the password to view this bilingual record.</p>
            </div>
          </div>

          {error && <p className="text-xs font-medium text-rose-500">{error}</p>}

          <input
            type="password"
            required
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="Password…"
            className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3.5 py-2.5 text-sm focus:outline-none"
          />

          <button
            type="submit"
            className="w-full rounded-xl bg-slate-900 py-2.5 text-xs font-semibold text-white hover:bg-indigo-600 dark:bg-white dark:text-slate-950 transition cursor-pointer"
          >
            Unlock Shared Record
          </button>
        </form>
      </div>
    );
  }

  const record = data?.record;
  if (!record) return null;

  return (
    <div className="space-y-5 pb-12">
      <div className="bento-card rounded-3xl p-6 flex flex-wrap items-center justify-between gap-3">
        <div>
          <span className="rounded-full bg-indigo-500/10 px-2.5 py-0.5 text-[11px] font-semibold text-indigo-600 dark:text-indigo-300">
            Shared Read-Only Snapshot ({data.scope})
          </span>
          <h1 className="mt-2 text-xl font-bold font-jp">{record.title}</h1>
          <p className="text-xs text-slate-500">
            Views: {data.views || 1} · Expires {data.expiresAt ? new Date(data.expiresAt).toLocaleDateString() : '—'}
          </p>
        </div>
        <Link
          to="/"
          className="rounded-full px-4 py-2 text-xs font-semibold glass-pill"
        >
          Open Cicada Studio
        </Link>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {data.scope === 'full' && (
          <div className="lg:col-span-7 bento-card rounded-3xl p-5 space-y-3 max-h-[680px] overflow-y-auto">
            <h2 className="text-xs font-bold uppercase tracking-wider text-slate-500">
              Bilingual Transcript ({record.lines.length})
            </h2>
            {record.lines.map((l) => (
              <div
                key={l.id}
                className="rounded-2xl border border-slate-200/75 dark:border-white/8 p-3.5 space-y-1.5"
              >
                <div className="text-[10px] font-mono-code text-slate-400">
                  {formatTimecode(l.t)} · {l.srcLang.toUpperCase()} → {l.dstLang.toUpperCase()}
                </div>
                <p className="text-xs font-medium font-jp">
                  <FuriganaText text={l.shown} furigana={l.jaMeta?.furigana} />
                </p>
                {l.dst && (
                  <p className="text-xs text-indigo-600 dark:text-indigo-300 font-jp">{l.dst}</p>
                )}
              </div>
            ))}
          </div>
        )}

        <div className={data.scope === 'full' ? 'lg:col-span-5 bento-card rounded-3xl p-5' : 'lg:col-span-12 bento-card rounded-3xl p-6'}>
          <NotesPanel notes={record.notes} voiceGuesses={record.voiceGuesses} readOnly />
        </div>
      </div>
    </div>
  );
}
