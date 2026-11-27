import { Check, CheckCircle2, Clock, FileText, GitBranch, ListTodo, Sparkles, Tag } from 'lucide-react';
import { formatTimecode } from '@/lib/japanese';
import type { MeetingNotes, VoiceGuess } from '@/types/api';

interface NotesPanelProps {
  notes?: MeetingNotes | null;
  voiceGuesses?: Record<string, VoiceGuess>;
  isGenerating?: boolean;
  onGenerate?: (finalNotes: boolean) => void;
  onJumpToTime?: (seconds: number) => void;
  readOnly?: boolean;
}

export function NotesPanel({
  notes,
  voiceGuesses = {},
  isGenerating = false,
  onGenerate,
  onJumpToTime,
  readOnly = false,
}: NotesPanelProps) {
  const guessEntries = Object.entries(voiceGuesses);

  return (
    <div className="flex h-full flex-col">
      {!readOnly && onGenerate && (
        <div className="flex items-center justify-between gap-2 pb-3 mb-3 border-b border-slate-200/70 dark:border-white/8">
          <div>
            <h3 className="text-sm font-semibold flex items-center gap-1.5">
              <Sparkles className="h-4 w-4 text-indigo-500" />
              AI Meeting Intelligence
            </h3>
            <p className="text-[11px] text-slate-500 dark:text-slate-400">
              {notes ? `${notes.covered} utterances analyzed${notes.final ? ' · Final' : ' · Live'}` : 'Summaries, fishbone diagrams & action items'}
            </p>
          </div>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              disabled={isGenerating}
              onClick={() => onGenerate(false)}
              className="rounded-xl px-2.5 py-1.5 text-xs font-semibold bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 transition cursor-pointer disabled:opacity-50"
            >
              {isGenerating ? 'Analyzing…' : 'Refresh'}
            </button>
            <button
              type="button"
              disabled={isGenerating}
              onClick={() => onGenerate(true)}
              className="rounded-xl px-2.5 py-1.5 text-xs font-semibold bg-slate-900 text-white hover:bg-indigo-600 dark:bg-white dark:text-slate-950 transition cursor-pointer disabled:opacity-50"
            >
              Final Notes
            </button>
          </div>
        </div>
      )}

      {!notes ? (
        <div className="flex flex-1 flex-col items-center justify-center py-12 text-center">
          <FileText className="h-8 w-8 text-slate-300 dark:text-slate-600 mb-2" />
          <p className="text-sm font-medium text-slate-600 dark:text-slate-300">
            No meeting notes yet
          </p>
          <p className="mt-1 max-w-xs text-xs text-slate-400 dark:text-slate-500">
            Notes automatically update every 6 bilingual utterances, or click Refresh anytime.
          </p>
        </div>
      ) : (
        <div className="space-y-4 overflow-y-auto pr-1">
          {/* Executive Summary */}
          {notes.summary && (
            <div className="rounded-2xl bg-slate-50/90 dark:bg-slate-900/60 border border-slate-200/70 dark:border-white/8 p-3.5">
              <div className="text-[11px] font-bold uppercase tracking-wider text-indigo-600 dark:text-indigo-400 mb-1">
                Executive Summary
              </div>
              <p className="text-xs leading-relaxed text-slate-700 dark:text-slate-200 font-jp">
                {notes.summary}
              </p>
            </div>
          )}

          {/* Topics + Fishbone Cause/Structure Diagrams */}
          {notes.topics.length > 0 && (
            <div className="space-y-2.5">
              <div className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                Key Topics & Fishbone Analysis
              </div>
              {notes.topics.map((topic, idx) => (
                <div
                  key={idx}
                  className="rounded-2xl border border-slate-200/80 dark:border-white/8 bg-white/60 dark:bg-slate-900/40 p-3.5 space-y-2"
                >
                  <div className="flex items-center justify-between gap-2">
                    <h4 className="text-xs font-semibold font-jp">{topic.title}</h4>
                    <button
                      type="button"
                      onClick={() => onJumpToTime?.(topic.start)}
                      className="inline-flex items-center gap-1 rounded-full bg-slate-100 dark:bg-slate-800 px-2 py-0.5 text-[10px] font-mono-code text-slate-600 dark:text-slate-300 hover:text-indigo-600 cursor-pointer"
                    >
                      <Clock className="h-2.5 w-2.5" />
                      {formatTimecode(topic.start)}
                    </button>
                  </div>
                  {topic.summary && (
                    <p className="text-xs text-slate-600 dark:text-slate-300 font-jp">{topic.summary}</p>
                  )}
                  {topic.points.length > 0 && (
                    <ul className="space-y-1 pl-3 text-xs text-slate-600 dark:text-slate-300 list-disc">
                      {topic.points.map((pt, pIdx) => (
                        <li key={pIdx} className="font-jp">{pt}</li>
                      ))}
                    </ul>
                  )}

                  {/* Visual Fishbone Diagram */}
                  {topic.fishbone && topic.fishbone.branches.length > 0 && (
                    <div className="mt-2 rounded-xl bg-indigo-50/60 dark:bg-indigo-950/25 border border-indigo-200/60 dark:border-indigo-800/40 p-3">
                      <div className="flex items-center gap-1.5 text-[11px] font-semibold text-indigo-700 dark:text-indigo-300 mb-2">
                        <GitBranch className="h-3.5 w-3.5" />
                        <span className="font-jp">{topic.fishbone.question}</span>
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 relative">
                        {topic.fishbone.branches.map((b, bIdx) => (
                          <div
                            key={bIdx}
                            className="rounded-lg bg-white/90 dark:bg-slate-900/80 border border-indigo-100 dark:border-indigo-900/50 px-2.5 py-1.5"
                          >
                            <div className="text-[11px] font-semibold text-slate-800 dark:text-slate-100 font-jp">
                              {b.label}
                            </div>
                            {b.detail && (
                              <div className="text-[10px] text-slate-500 dark:text-slate-400 font-jp mt-0.5">
                                {b.detail}
                              </div>
                            )}
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}

          {/* Conclusions & Action Items Bento Pair */}
          {notes.conclusions.length > 0 && (
            <div className="space-y-1.5">
              <div className="flex items-center gap-1 text-[11px] font-bold uppercase tracking-wider text-emerald-600 dark:text-emerald-400">
                <CheckCircle2 className="h-3.5 w-3.5" />
                Conclusions
              </div>
              {notes.conclusions.map((c, i) => (
                <div
                  key={i}
                  className="flex items-start gap-2 rounded-xl bg-emerald-50/60 dark:bg-emerald-950/25 border border-emerald-200/60 dark:border-emerald-900/40 p-2.5 text-xs font-jp"
                >
                  <Check className="h-3.5 w-3.5 text-emerald-600 shrink-0 mt-0.5" />
                  <span>{c.text}</span>
                </div>
              ))}
            </div>
          )}

          {notes.todos.length > 0 && (
            <div className="space-y-1.5">
              <div className="flex items-center gap-1 text-[11px] font-bold uppercase tracking-wider text-amber-600 dark:text-amber-400">
                <ListTodo className="h-3.5 w-3.5" />
                Action Items
              </div>
              {notes.todos.map((todo, i) => (
                <div
                  key={i}
                  className="flex items-center justify-between gap-2 rounded-xl border border-slate-200/80 dark:border-white/8 bg-white/60 dark:bg-slate-900/40 p-2.5 text-xs"
                >
                  <span className="font-jp">{todo.text}</span>
                  {todo.owner && (
                    <span className="shrink-0 rounded-full bg-indigo-500/10 px-2 py-0.5 text-[10px] font-semibold text-indigo-600 dark:text-indigo-300">
                      @{todo.owner}
                    </span>
                  )}
                </div>
              ))}
            </div>
          )}

          {/* Discovered Glossary Terms */}
          {notes.terms.length > 0 && (
            <div className="space-y-1.5">
              <div className="flex items-center gap-1 text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                <Tag className="h-3.5 w-3.5" />
                Detected Domain Terms
              </div>
              <div className="flex flex-wrap gap-1.5">
                {notes.terms.map((t, i) => (
                  <span
                    key={i}
                    title={t.note || undefined}
                    className="inline-flex items-center gap-1 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-2.5 py-1 text-[11px] font-jp"
                  >
                    <strong className="font-semibold">{t.name}</strong>
                    {t.translation && <span className="text-slate-500">→ {t.translation}</span>}
                  </span>
                ))}
              </div>
            </div>
          )}

          {/* Speaker Guesses */}
          {guessEntries.length > 0 && (
            <div className="rounded-2xl border border-slate-200/70 dark:border-white/8 p-3 text-xs space-y-1">
              <div className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                Speaker Identification
              </div>
              {guessEntries.map(([voiceKey, g]) => (
                <div key={voiceKey} className="flex items-center justify-between text-xs">
                  <span className="font-medium">Speaker #{voiceKey}: {g.name}</span>
                  <span className="text-[11px] text-slate-400 truncate max-w-[180px]">{g.evidence}</span>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
