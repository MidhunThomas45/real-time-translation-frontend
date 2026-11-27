import { useQuery } from '@tanstack/react-query';
import { Activity, CheckCircle2, Database, RefreshCw, Sparkles, X, AlertTriangle } from 'lucide-react';
import { healthService } from '@/services/healthService';

interface SystemStatusModalProps {
  open: boolean;
  onClose: () => void;
}

export function SystemStatusModal({ open, onClose }: SystemStatusModalProps) {
  const { data, isLoading, isFetching, refetch, error } = useQuery({
    queryKey: ['ai-check'],
    queryFn: healthService.getAiCheck,
    enabled: open,
    staleTime: 15000,
  });

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/45 backdrop-blur-xs p-4">
      <div className="bento-card w-full max-w-lg rounded-3xl p-6">
        <div className="flex items-center justify-between border-b border-slate-200/80 dark:border-slate-800 pb-4">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-500/10 text-indigo-600 dark:text-indigo-400">
              <Activity className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-base font-semibold">Live System & Gemini AI Diagnostics</h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Real-time verification via <code className="font-mono-code">/api/v1/health/ai-check</code>
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-full p-1.5 text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="mt-5 space-y-3">
          {isLoading ? (
            <div className="py-8 text-center text-sm text-slate-500">
              Running live MongoDB & Gemini translation probe…
            </div>
          ) : error ? (
            <div className="rounded-2xl border border-rose-200 bg-rose-50/80 dark:border-rose-900/60 dark:bg-rose-950/40 p-4 text-sm text-rose-700 dark:text-rose-300">
              <div className="flex items-center gap-2 font-semibold">
                <AlertTriangle className="h-4 w-4" />
                Backend Unreachable
              </div>
              <p className="mt-1 text-xs opacity-90">
                Ensure the FastAPI server is running on <code className="font-mono-code">http://localhost:8000</code>.
              </p>
            </div>
          ) : (
            <>
              <div className="flex items-center justify-between rounded-2xl border border-slate-200/80 dark:border-slate-800 p-4">
                <div className="flex items-center gap-3">
                  <Database className="h-5 w-5 text-emerald-600 dark:text-emerald-400" />
                  <div>
                    <div className="text-sm font-semibold">MongoDB Persistence</div>
                    <div className="text-xs text-slate-500 dark:text-slate-400">
                      Mode: {data?.database?.mode || 'connected'} {data?.database?.db ? `· DB: ${data.database.db}` : ''}
                    </div>
                  </div>
                </div>
                <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/10 px-2.5 py-1 text-xs font-semibold text-emerald-700 dark:text-emerald-300">
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  {data?.database?.ok ? 'Online' : 'Degraded'}
                </span>
              </div>

              <div className="flex items-center justify-between rounded-2xl border border-slate-200/80 dark:border-slate-800 p-4">
                <div className="flex items-center gap-3">
                  <Sparkles className="h-5 w-5 text-indigo-600 dark:text-indigo-400" />
                  <div>
                    <div className="text-sm font-semibold">Google Gemini Engine</div>
                    <div className="text-xs text-slate-500 dark:text-slate-400">
                      {data?.gemini?.model ? `Model: ${data.gemini.model}` : 'Translation & Multimodal ASR'}
                      {typeof data?.gemini?.latencyMs === 'number' ? ` · ${Math.round(data.gemini.latencyMs)} ms` : ''}
                    </div>
                  </div>
                </div>
                <span
                  className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-semibold ${
                    data?.gemini?.ok
                      ? 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-300'
                      : 'bg-amber-500/10 text-amber-700 dark:text-amber-300'
                  }`}
                >
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  {data?.gemini?.ok ? 'Ready' : 'Check Key'}
                </span>
              </div>
            </>
          )}
        </div>

        <div className="mt-5 flex items-center justify-between pt-2">
          <span className="text-xs text-slate-500 dark:text-slate-400">
            Primary Pair: {(data?.primaryLanguages || ['ja', 'en']).join(' ↔ ').toUpperCase()}
          </span>
          <button
            type="button"
            onClick={() => refetch()}
            disabled={isFetching}
            className="inline-flex items-center gap-1.5 rounded-xl bg-slate-900 px-3.5 py-2 text-xs font-semibold text-white hover:bg-slate-800 dark:bg-white dark:text-slate-950 dark:hover:bg-slate-200 transition cursor-pointer"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${isFetching ? 'animate-spin' : ''}`} />
            Re-verify
          </button>
        </div>
      </div>
    </div>
  );
}
