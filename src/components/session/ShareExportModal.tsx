import { useState } from 'react';
import { Copy, Download, Link2, Lock, Trash2, X } from 'lucide-react';
import { toast } from 'sonner';
import { sessionService } from '@/services/sessionService';
import { shareService } from '@/services/shareService';
import { useWorkspaceStore } from '@/store/useWorkspaceStore';
import type { ExportFormat } from '@/types/api';

interface ShareExportModalProps {
  sessionId: string;
  sessionTitle: string;
  hasNotes: boolean;
  open: boolean;
  onClose: () => void;
}

const EXPORT_OPTIONS: Array<{ format: ExportFormat; label: string; desc: string }> = [
  { format: 'markdown', label: 'Markdown (.md)', desc: 'Notes + bilingual transcript' },
  { format: 'srt', label: 'SubRip (.srt)', desc: 'Bilingual video subtitles' },
  { format: 'vtt', label: 'WebVTT (.vtt)', desc: 'Web player captions' },
  { format: 'cicada', label: 'Session JSON', desc: 'Full portable session archive' },
];

export function ShareExportModal({
  sessionId,
  sessionTitle,
  hasNotes,
  open,
  onClose,
}: ShareExportModalProps) {
  const { savedShares, addSavedShare, removeSavedShare } = useWorkspaceStore();
  const sessionShares = savedShares.filter((s) => s.sessionId === sessionId);

  const [scope, setScope] = useState<'full' | 'notes'>('full');
  const [days, setDays] = useState<7 | 30 | 365>(7);
  const [password, setPassword] = useState('');
  const [creating, setCreating] = useState(false);
  const [bilingualSubs, setBilingualSubs] = useState(true);

  if (!open) return null;

  const handleExport = async (format: ExportFormat) => {
    try {
      await sessionService.exportSession(sessionId, format, bilingualSubs);
      toast.success(`Exported ${format.toUpperCase()} file`);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Export failed');
    }
  };

  const handleCreateShare = async (e: React.FormEvent) => {
    e.preventDefault();
    setCreating(true);
    try {
      const res = await shareService.createShare(sessionId, {
        scope,
        days,
        password: password.trim() ? password.trim() : undefined,
      });
      addSavedShare({
        id: res.id,
        sessionId: res.sessionId,
        scope: res.scope,
        manageToken: res.manageToken,
        expiresAt: res.expiresAt,
        passwordProtected: res.passwordProtected,
      });
      const publicUrl = `${window.location.origin}/s/${res.id}`;
      await navigator.clipboard.writeText(publicUrl).catch(() => undefined);
      setPassword('');
      toast.success('Share link created & copied to clipboard');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Could not create share link');
    } finally {
      setCreating(false);
    }
  };

  const handleRevoke = async (shareId: string, manageToken: string) => {
    try {
      await shareService.revokeShare(shareId, manageToken);
      removeSavedShare(shareId);
      toast.success('Share link revoked');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Revoke failed');
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/45 backdrop-blur-xs p-4">
      <div className="bento-card w-full max-w-xl rounded-3xl p-6 space-y-5 max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between border-b border-slate-200/80 dark:border-white/8 pb-3">
          <div>
            <h3 className="text-base font-semibold">Export & Password-Protected Share</h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 truncate max-w-sm">
              {sessionTitle}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-full p-1.5 text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Export Grid */}
        <div className="space-y-2.5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Download Transcript & Subtitles
            </span>
            <label className="flex items-center gap-1.5 text-xs text-slate-600 dark:text-slate-300 cursor-pointer">
              <input
                type="checkbox"
                checked={bilingualSubs}
                onChange={(e) => setBilingualSubs(e.target.checked)}
              />
              Bilingual SRT/VTT
            </label>
          </div>

          <div className="grid grid-cols-2 gap-2">
            {EXPORT_OPTIONS.map((opt) => (
              <button
                key={opt.format}
                type="button"
                onClick={() => handleExport(opt.format)}
                className="flex items-center justify-between rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-white/70 dark:bg-slate-900/50 p-3 text-left hover:border-indigo-400 transition cursor-pointer"
              >
                <div>
                  <div className="text-xs font-semibold">{opt.label}</div>
                  <div className="text-[11px] text-slate-500">{opt.desc}</div>
                </div>
                <Download className="h-4 w-4 text-slate-400 shrink-0" />
              </button>
            ))}
          </div>
        </div>

        {/* Create Expiring Share Link */}
        <form onSubmit={handleCreateShare} className="space-y-3 border-t border-slate-200/80 dark:border-white/8 pt-4">
          <div className="text-xs font-semibold uppercase tracking-wider text-slate-500">
            Create Expiring Web Link (PBKDF2 Encrypted Gate)
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
            <div>
              <label className="block text-[11px] font-medium mb-1">Scope</label>
              <select
                value={scope}
                onChange={(e) => setScope(e.target.value as 'full' | 'notes')}
                className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-xs"
              >
                <option value="full">Full Session + Notes</option>
                <option value="notes" disabled={!hasNotes}>
                  Notes Only {!hasNotes ? '(Generate first)' : ''}
                </option>
              </select>
            </div>

            <div>
              <label className="block text-[11px] font-medium mb-1">Expires In</label>
              <select
                value={days}
                onChange={(e) => setDays(Number(e.target.value) as 7 | 30 | 365)}
                className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-xs"
              >
                <option value={7}>7 Days</option>
                <option value={30}>30 Days</option>
                <option value={365}>1 Year</option>
              </select>
            </div>

            <div>
              <label className="block text-[11px] font-medium mb-1">Password (Optional)</label>
              <input
                type="password"
                minLength={4}
                placeholder="Min 4 chars…"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-xs"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={creating}
            className="inline-flex items-center gap-1.5 rounded-xl bg-slate-900 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-600 dark:bg-white dark:text-slate-950 transition cursor-pointer disabled:opacity-50"
          >
            <Link2 className="h-3.5 w-3.5" />
            {creating ? 'Creating Link…' : 'Generate Share Link'}
          </button>
        </form>

        {/* Active Links */}
        {sessionShares.length > 0 && (
          <div className="space-y-2 border-t border-slate-200/80 dark:border-white/8 pt-3">
            <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
              Active Links Created on This Device
            </div>
            {sessionShares.map((sh) => {
              const link = `${window.location.origin}/s/${sh.id}`;
              return (
                <div
                  key={sh.id}
                  className="flex items-center justify-between gap-2 rounded-xl border border-slate-200/80 dark:border-slate-800 px-3 py-2 text-xs"
                >
                  <div className="truncate">
                    <div className="flex items-center gap-1.5 font-mono-code text-[11px] truncate">
                      {sh.passwordProtected && <Lock className="h-3 w-3 text-amber-500 shrink-0" />}
                      <span className="truncate">{link}</span>
                    </div>
                    <div className="text-[10px] text-slate-400">
                      Scope: {sh.scope} · Expires {new Date(sh.expiresAt).toLocaleDateString()}
                    </div>
                  </div>
                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      onClick={() => {
                        navigator.clipboard.writeText(link);
                        toast.success('Copied share link');
                      }}
                      className="rounded-lg p-1.5 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                      title="Copy link"
                    >
                      <Copy className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleRevoke(sh.id, sh.manageToken)}
                      className="rounded-lg p-1.5 text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/40 cursor-pointer"
                      title="Revoke link"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
