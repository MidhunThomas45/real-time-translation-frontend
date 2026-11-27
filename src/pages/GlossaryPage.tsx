import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { BookOpenText, Plus, Search, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import { glossaryService } from '@/services/glossaryService';

export function GlossaryPage() {
  const queryClient = useQueryClient();
  const [filter, setFilter] = useState('');

  const [term, setTerm] = useState('');
  const [sourceLang, setSourceLang] = useState<'ja' | 'en'>('ja');
  const [targetLang, setTargetLang] = useState<'en' | 'ja'>('en');
  const [translation, setTranslation] = useState('');
  const [reading, setReading] = useState('');
  const [heardRaw, setHeardRaw] = useState('');
  const [note, setNote] = useState('');

  const { data: entries = [], isLoading } = useQuery({
    queryKey: ['glossary'],
    queryFn: () => glossaryService.listEntries(null, true),
  });

  const createMut = useMutation({
    mutationFn: glossaryService.createEntry,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['glossary'] });
      setTerm('');
      setTranslation('');
      setReading('');
      setHeardRaw('');
      setNote('');
      toast.success('Added vocabulary & ASR rule');
    },
    onError: (err) => toast.error(err instanceof Error ? err.message : 'Failed to save term'),
  });

  const deleteMut = useMutation({
    mutationFn: glossaryService.deleteEntry,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['glossary'] });
      toast.success('Removed glossary entry');
    },
  });

  const filtered = entries.filter((g) => {
    if (!filter.trim()) return true;
    const q = filter.toLowerCase();
    return (
      g.term.toLowerCase().includes(q) ||
      g.translation.toLowerCase().includes(q) ||
      (g.reading || '').toLowerCase().includes(q) ||
      g.heard.some((h) => h.toLowerCase().includes(q))
    );
  });

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 pb-10">
      {/* Left Add Term Bento Card */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (!term.trim()) return;
          createMut.mutate({
            term: term.trim(),
            sourceLang,
            targetLang,
            translation: translation.trim(),
            reading: reading.trim() || undefined,
            heard: heardRaw
              .split(',')
              .map((s) => s.trim())
              .filter(Boolean),
            note: note.trim(),
          });
        }}
        className="bento-card rounded-3xl p-6 lg:col-span-4 space-y-3.5 h-fit"
      >
        <div className="flex items-center gap-2">
          <BookOpenText className="h-4 w-4 text-indigo-500" />
          <h1 className="text-base font-bold">Add EN ↔ JP Term Rule</h1>
        </div>
        <p className="text-xs text-slate-500 dark:text-slate-400">
          Pin proper nouns, product names, Kanji readings, and common speech-recognition mishearings.
        </p>

        <div className="grid grid-cols-2 gap-2">
          <div>
            <label className="block text-[11px] font-medium mb-1">Source</label>
            <select
              value={sourceLang}
              onChange={(e) => {
                const s = e.target.value as 'ja' | 'en';
                setSourceLang(s);
                setTargetLang(s === 'ja' ? 'en' : 'ja');
              }}
              className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-xs"
            >
              <option value="ja">日本語 (ja)</option>
              <option value="en">English (en)</option>
            </select>
          </div>
          <div>
            <label className="block text-[11px] font-medium mb-1">Target</label>
            <select
              value={targetLang}
              onChange={(e) => setTargetLang(e.target.value as 'en' | 'ja')}
              className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-xs"
            >
              <option value="en">English (en)</option>
              <option value="ja">日本語 (ja)</option>
            </select>
          </div>
        </div>

        <div>
          <label className="block text-[11px] font-medium mb-1">Canonical Term *</label>
          <input
            required
            value={term}
            onChange={(e) => setTerm(e.target.value)}
            placeholder="e.g. 新幹線 or CicadaCloud"
            className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-xs font-jp"
          />
        </div>

        <div>
          <label className="block text-[11px] font-medium mb-1">Preferred Translation</label>
          <input
            value={translation}
            onChange={(e) => setTranslation(e.target.value)}
            placeholder="e.g. Shinkansen (Bullet Train)"
            className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-xs font-jp"
          />
        </div>

        <div>
          <label className="block text-[11px] font-medium mb-1">Kana Reading / Pronunciation</label>
          <input
            value={reading}
            onChange={(e) => setReading(e.target.value)}
            placeholder="e.g. しんかんせん"
            className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-xs font-jp"
          />
        </div>

        <div>
          <label className="block text-[11px] font-medium mb-1">
            ASR Mishearings (comma-separated)
          </label>
          <input
            value={heardRaw}
            onChange={(e) => setHeardRaw(e.target.value)}
            placeholder="e.g. シカダクラウド, シケダクラウド"
            className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-xs font-jp"
          />
        </div>

        <div>
          <label className="block text-[11px] font-medium mb-1">Context Note</label>
          <input
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder="Internal platform / executive name"
            className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-xs"
          />
        </div>

        <button
          type="submit"
          disabled={createMut.isPending}
          className="w-full inline-flex items-center justify-center gap-1.5 rounded-2xl bg-slate-900 py-2.5 text-xs font-semibold text-white hover:bg-indigo-600 dark:bg-white dark:text-slate-950 transition cursor-pointer"
        >
          <Plus className="h-4 w-4" />
          Save Glossary Rule
        </button>
      </form>

      {/* Right Glossary Table Bento Card */}
      <div className="lg:col-span-8 space-y-3">
        <div className="bento-card rounded-2xl px-4 py-2.5 flex items-center gap-2">
          <Search className="h-4 w-4 text-slate-400" />
          <input
            value={filter}
            onChange={(e) => setFilter(e.target.value)}
            placeholder="Filter terms, Kana readings, or ASR homophones…"
            className="flex-1 bg-transparent text-xs font-jp focus:outline-none"
          />
          <span className="text-[11px] text-slate-400">{filtered.length} entries</span>
        </div>

        {isLoading ? (
          <div className="bento-card rounded-3xl p-10 text-center text-sm text-slate-500">
            Loading glossary…
          </div>
        ) : filtered.length === 0 ? (
          <div className="bento-card rounded-3xl p-12 text-center text-sm text-slate-500">
            No custom vocabulary entries yet. Add domain terms on the left or confirm live ASR fixes during a session.
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {filtered.map((entry) => (
              <div
                key={entry.id}
                className="bento-card rounded-2xl p-4 flex flex-col justify-between gap-2"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-bold font-jp">{entry.term}</span>
                      {entry.reading && (
                        <span className="text-xs text-indigo-600 dark:text-indigo-300 font-jp">
                          [{entry.reading}]
                        </span>
                      )}
                    </div>
                    {entry.translation && (
                      <div className="text-xs font-medium text-slate-600 dark:text-slate-300 mt-0.5">
                        → {entry.translation} ({entry.targetLang.toUpperCase()})
                      </div>
                    )}
                  </div>

                  <button
                    type="button"
                    onClick={() => deleteMut.mutate(entry.id)}
                    className="rounded-lg p-1 text-slate-400 hover:text-rose-500 cursor-pointer"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>

                {entry.heard.length > 0 && (
                  <div className="flex flex-wrap gap-1 pt-1">
                    {entry.heard.map((h, idx) => (
                      <span
                        key={idx}
                        className="rounded-md bg-amber-500/10 text-amber-700 dark:text-amber-300 px-2 py-0.5 text-[10px] font-jp"
                      >
                        ASR: {h}
                      </span>
                    ))}
                  </div>
                )}

                {entry.note && (
                  <p className="text-[11px] text-slate-400">{entry.note}</p>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
