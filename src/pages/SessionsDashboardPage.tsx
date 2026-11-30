import { useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  ArrowRight,
  Clock,
  FileUp,
  MessagesSquare,
  Plus,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { toast } from 'sonner';
import { sessionService } from '@/services/sessionService';
import { useWorkspaceStore } from '@/store/useWorkspaceStore';
import type { JapaneseRegister } from '@/types/api';

const SESSION_TEMPLATES: Array<{
  title: string;
  desc: string;
  register: JapaneseRegister;
  domain: string;
  targetLang: string;
}> = [
  {
    title: 'Executive Client Meeting (Keigo)',
    desc: 'Refined Japanese honorifics (尊敬語・謙譲語) + executive Fishbone notes',
    register: 'keigo',
    domain: 'business_meeting',
    targetLang: 'ja',
  },
  {
    title: 'Engineering Architecture Standup',
    desc: 'Polite technical Japanese ↔ English with software glossary matching',
    register: 'polite',
    domain: 'engineering',
    targetLang: 'en',
  },
  {
    title: 'Travel & Concierge Live Interpreter',
    desc: 'Fast conversational bidirectional EN ⇄ JP voice & furigana helper',
    register: 'casual',
    domain: 'travel',
    targetLang: 'ja',
  },
];

export function SessionsDashboardPage() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { ttsVoice, japaneseOptions } = useWorkspaceStore();
  const [newTitle, setNewTitle] = useState('');
  const importRef = useRef<HTMLInputElement | null>(null);

  const { data, isLoading } = useQuery({
    queryKey: ['sessions'],
    queryFn: () => sessionService.listSessions({ limit: 50 }),
  });

  const createMut = useMutation({
    mutationFn: sessionService.createSession,
    onSuccess: (created) => {
      queryClient.invalidateQueries({ queryKey: ['sessions'] });
      navigate(`/sessions/${created.id}`);
    },
    onError: (err) => toast.error(err instanceof Error ? err.message : 'Failed to create session'),
  });

  const deleteMut = useMutation({
    mutationFn: sessionService.deleteSession,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['sessions'] });
      toast.success('Session deleted');
    },
  });

  const handleImport = async (file: File) => {
    try {
      const imported = await sessionService.importSession(file);
      queryClient.invalidateQueries({ queryKey: ['sessions'] });
      toast.success(`Imported "${imported.title}"`);
      navigate(`/sessions/${imported.id}`);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Invalid session JSON');
    }
  };

  const sessions = data?.sessions || [];

  return (
    <div className="space-y-6 pb-10">
      {/* Top Bento Hero + Quick Create */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            createMut.mutate({
              title: newTitle.trim() || 'Bilingual EN ↔ JP Session',
              sourceLang: 'auto',
              targetLang: 'ja',
              ttsVoice,
              japaneseOptions,
            });
          }}
          className="bento-card rounded-3xl p-6 lg:col-span-2 flex flex-col justify-between gap-4"
        >
          <div>
            <span className="inline-flex items-center gap-1 rounded-full bg-indigo-500/10 px-2.5 py-0.5 text-[11px] font-semibold text-indigo-600 dark:text-indigo-300">
              Real-Time Bilingual Room
            </span>
            <h1 className="mt-2 text-xl font-bold tracking-tight">
              Live Translation & Interpreting Sessions
            </h1>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              Persistent WebSocket rooms with speaker diarization, live ASR corrections, Kana/Romaji search, and structured AI meeting notes.
            </p>
          </div>

          <div className="flex flex-col sm:flex-row gap-2.5">
            <input
              type="text"
              value={newTitle}
              onChange={(e) => setNewTitle(e.target.value)}
              placeholder="Session title (e.g., Tokyo Product Sync)…"
              className="flex-1 rounded-2xl border border-slate-200 dark:border-slate-700 bg-white/80 dark:bg-slate-900/70 px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
            <button
              type="submit"
              disabled={createMut.isPending}
              className="inline-flex items-center justify-center gap-1.5 rounded-2xl bg-slate-900 px-5 py-2.5 text-xs font-semibold text-white hover:bg-indigo-600 dark:bg-white dark:text-slate-950 transition cursor-pointer"
            >
              <Plus className="h-4 w-4" />
              Start Live Session
            </button>
          </div>
        </form>

        {/* Import Cicada session.json Bento Card */}
        <div className="bento-card rounded-3xl p-6 flex flex-col justify-between">
          <div>
            <h2 className="text-sm font-bold">Import Portable Session</h2>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              Restore any exported J⇄E Easy <code className="font-mono-code">session.json</code> archive directly into MongoDB.
            </p>
          </div>
          <div className="mt-4">
            <input
              ref={importRef}
              type="file"
              accept=".json,application/json"
              className="hidden"
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (f) handleImport(f);
                e.target.value = '';
              }}
            />
            <button
              type="button"
              onClick={() => importRef.current?.click()}
              className="inline-flex w-full items-center justify-center gap-2 rounded-2xl border border-slate-200 dark:border-slate-700 bg-white/70 dark:bg-slate-900/60 px-4 py-2.5 text-xs font-semibold hover:border-indigo-400 transition cursor-pointer"
            >
              <FileUp className="h-4 w-4" />
              Import session.json
            </button>
          </div>
        </div>
      </div>

      {/* Preset Bento Templates */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
        {SESSION_TEMPLATES.map((tpl) => (
          <button
            key={tpl.title}
            type="button"
            onClick={() =>
              createMut.mutate({
                title: tpl.title,
                sourceLang: 'auto',
                targetLang: tpl.targetLang,
                ttsVoice,
                japaneseOptions: {
                  ...japaneseOptions,
                  register_style: tpl.register,
                  domain_context: tpl.domain,
                },
              })
            }
            className="bento-card rounded-3xl p-4 text-left hover:border-indigo-400/60 transition group cursor-pointer"
          >
            <div className="flex items-center justify-between">
              <span className="rounded-full bg-slate-100 dark:bg-slate-800 px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider">
                {tpl.register}
              </span>
              <ArrowRight className="h-4 w-4 text-slate-400 group-hover:translate-x-0.5 group-hover:text-indigo-500 transition" />
            </div>
            <h3 className="mt-2.5 text-sm font-semibold">{tpl.title}</h3>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">{tpl.desc}</p>
          </button>
        ))}
      </div>

      {/* Saved Sessions Bento Grid */}
      <div className="space-y-3">
        <h2 className="text-xs font-bold uppercase tracking-wider text-slate-500">
          Saved Sessions ({sessions.length})
        </h2>

        {isLoading ? (
          <div className="bento-card rounded-3xl p-10 text-center text-sm text-slate-500">
            Loading sessions…
          </div>
        ) : sessions.length === 0 ? (
          <div className="bento-card rounded-3xl p-12 text-center">
            <MessagesSquare className="mx-auto h-8 w-8 text-slate-300 dark:text-slate-600" />
            <p className="mt-2 text-sm font-medium">No recorded sessions yet</p>
            <p className="mt-1 text-xs text-slate-500">
              Start a session above or select a Japanese/English preset template.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {sessions.map((ses) => (
              <div
                key={ses.id}
                onClick={() => navigate(`/sessions/${ses.id}`)}
                className="bento-card rounded-3xl p-5 flex flex-col justify-between gap-3 hover:border-indigo-400/60 transition cursor-pointer"
              >
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2">
                      <span
                        className={`h-2 w-2 rounded-full ${
                          ses.endedAt ? 'bg-slate-400' : 'bg-emerald-500'
                        }`}
                      />
                      <h3 className="text-sm font-bold font-jp">{ses.title}</h3>
                    </div>
                    <div className="mt-1 flex flex-wrap items-center gap-2 text-[11px] text-slate-500">
                      <span className="inline-flex items-center gap-1">
                        <Clock className="h-3 w-3" />
                        {new Date(ses.startedAt).toLocaleString()}
                      </span>
                      <span>· {ses.lineCount} lines</span>
                      <span>· {ses.sourceLang.toUpperCase()} → {ses.targetLang.toUpperCase()}</span>
                      {ses.hasNotes && (
                        <span className="inline-flex items-center gap-1 text-indigo-600 dark:text-indigo-400 font-medium">
                          <Sparkles className="h-3 w-3" />
                          AI Notes
                        </span>
                      )}
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      deleteMut.mutate(ses.id);
                    }}
                    className="rounded-full p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-950/40 cursor-pointer"
                    title="Delete session"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>

                {ses.summaryPreview && (
                  <p className="text-xs text-slate-600 dark:text-slate-300 line-clamp-2 font-jp border-t border-slate-200/60 dark:border-white/6 pt-2.5">
                    {ses.summaryPreview}
                  </p>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
