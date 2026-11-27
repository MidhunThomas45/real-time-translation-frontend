import { useState } from 'react';
import { Wand2, X } from 'lucide-react';
import type { TranscriptLine } from '@/types/api';

interface FixModalProps {
  line: TranscriptLine | null;
  onClose: () => void;
  onSubmit: (params: {
    lineId?: string;
    from: string;
    to: string;
    applyAll: boolean;
    retranslate: boolean;
  }) => Promise<void>;
}

export function FixModal({ line, onClose, onSubmit }: FixModalProps) {
  const [fromText, setFromText] = useState(line?.shown || '');
  const [toText, setToText] = useState(line?.shown || '');
  const [applyAll, setApplyAll] = useState(true);
  const [retranslate, setRetranslate] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  if (!line) return null;

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!fromText.trim() || !toText.trim() || fromText === toText) return;
    setSubmitting(true);
    try {
      await onSubmit({
        lineId: line.id,
        from: fromText.trim(),
        to: toText.trim(),
        applyAll,
        retranslate,
      });
      onClose();
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/45 backdrop-blur-xs p-4">
      <form onSubmit={handleSave} className="bento-card w-full max-w-md rounded-3xl p-6 space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Wand2 className="h-4 w-4 text-indigo-500" />
            <h3 className="text-sm font-semibold">Live ASR Term Correction</h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-full p-1 text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <p className="text-xs text-slate-500 dark:text-slate-400">
          Fix a misheard word or name. Confirmed fixes automatically train your Japanese/English Glossary.
        </p>

        <div className="space-y-3">
          <div>
            <label className="block text-xs font-medium mb-1">Misheard Phrase (From)</label>
            <input
              type="text"
              value={fromText}
              onChange={(e) => setFromText(e.target.value)}
              className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm font-jp focus:outline-none focus:ring-2 focus:ring-indigo-500"
              required
            />
          </div>

          <div>
            <label className="block text-xs font-medium mb-1">Correct Term (To)</label>
            <input
              type="text"
              value={toText}
              onChange={(e) => setToText(e.target.value)}
              className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm font-jp focus:outline-none focus:ring-2 focus:ring-indigo-500"
              required
            />
          </div>

          <label className="flex items-center gap-2 text-xs cursor-pointer">
            <input
              type="checkbox"
              checked={applyAll}
              onChange={(e) => setApplyAll(e.target.checked)}
              className="rounded border-slate-300 text-indigo-600"
            />
            <span>Batch-fix all matching lines in this session & add to Glossary</span>
          </label>

          <label className="flex items-center gap-2 text-xs cursor-pointer">
            <input
              type="checkbox"
              checked={retranslate}
              onChange={(e) => setRetranslate(e.target.checked)}
              className="rounded border-slate-300 text-indigo-600"
            />
            <span>Re-translate corrected utterances with Gemini</span>
          </label>
        </div>

        <div className="flex justify-end gap-2 pt-2">
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl px-3.5 py-2 text-xs font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={submitting || !fromText.trim() || !toText.trim() || fromText === toText}
            className="rounded-xl bg-slate-900 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-600 dark:bg-white dark:text-slate-950 transition cursor-pointer disabled:opacity-50"
          >
            {submitting ? 'Applying…' : 'Apply Fix'}
          </button>
        </div>
      </form>
    </div>
  );
}
