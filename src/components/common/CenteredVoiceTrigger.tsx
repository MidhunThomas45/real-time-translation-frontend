import { ArrowLeftRight, Mic, Radio, Square, Volume2 } from 'lucide-react';
import { AuroraWaveVisualizer } from './AuroraWaveVisualizer';
import { formatTimecode } from '@/lib/japanese';
import { cn } from '@/lib/cn';

interface CenteredVoiceTriggerProps {
  isRecording: boolean;
  isSpeaking?: boolean;
  isProcessing?: boolean;
  audioLevel: number;
  spectrum: number[];
  durationSec: number;
  modeLabel?: string;
  onToggleRecord: () => void;
  onSwapDirection?: () => void;
  directionBadge?: string;
}

export function CenteredVoiceTrigger({
  isRecording,
  isSpeaking = false,
  isProcessing = false,
  audioLevel,
  spectrum,
  durationSec,
  modeLabel = 'Tap to Speak · Auto EN ⇄ JP',
  onToggleRecord,
  onSwapDirection,
  directionBadge = 'EN ⇄ 日本語',
}: CenteredVoiceTriggerProps) {
  return (
    <div className="relative flex flex-col items-center justify-center py-2">
      {/* Glassmorphic Aurora Pod */}
      <div className="bento-card relative flex flex-col items-center rounded-3xl px-6 py-4 w-full max-w-md overflow-hidden">
        {/* Background Aurora Glow */}
        <div
          className={cn(
            'pointer-events-none absolute inset-0 transition-opacity duration-500',
            isRecording || isSpeaking ? 'opacity-100' : 'opacity-35',
          )}
          style={{
            background:
              'radial-gradient(circle at 50% 50%, rgba(99,102,241,0.18), rgba(16,185,129,0.10) 45%, transparent 75%)',
          }}
        />

        {/* Top status chip + Swap */}
        <div className="relative z-10 flex w-full items-center justify-between text-xs mb-1">
          <span className="inline-flex items-center gap-1.5 font-medium text-slate-600 dark:text-slate-300">
            {isRecording ? (
              <>
                <span className="h-2 w-2 rounded-full bg-rose-500 animate-ping" />
                <span className="text-rose-600 dark:text-rose-400 font-semibold">
                  Listening · {formatTimecode(durationSec)}
                </span>
              </>
            ) : isSpeaking ? (
              <>
                <Volume2 className="h-3.5 w-3.5 text-emerald-500 animate-pulse" />
                <span className="text-emerald-600 dark:text-emerald-400 font-semibold">
                  Speaking Neural Voice…
                </span>
              </>
            ) : isProcessing ? (
              <>
                <Radio className="h-3.5 w-3.5 text-indigo-500 animate-spin" />
                <span className="text-indigo-600 dark:text-indigo-400 font-semibold">
                  Gemini Translating…
                </span>
              </>
            ) : (
              <span>{modeLabel}</span>
            )}
          </span>

          {onSwapDirection && (
            <button
              type="button"
              onClick={onSwapDirection}
              className="inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-semibold bg-slate-100 hover:bg-slate-200 text-slate-700 dark:bg-slate-800 dark:hover:bg-slate-700 dark:text-slate-200 transition cursor-pointer"
              title="Swap primary translation direction"
            >
              <ArrowLeftRight className="h-3 w-3" />
              {directionBadge}
            </button>
          )}
        </div>

        {/* Live Aurora Wave + Prominent Centered Voice Button */}
        <div className="relative z-10 flex w-full items-center justify-center my-1">
          <AuroraWaveVisualizer
            active={isRecording}
            speaking={isSpeaking}
            audioLevel={audioLevel}
            spectrum={spectrum}
            height={78}
          />

          <button
            type="button"
            onClick={onToggleRecord}
            disabled={isProcessing}
            aria-label={isRecording ? 'Stop voice capture' : 'Start voice capture'}
            className={cn(
              'absolute flex h-16 w-16 items-center justify-center rounded-full transition-all duration-300 cursor-pointer focus:outline-none focus-visible:ring-4 focus-visible:ring-indigo-500/40',
              isRecording
                ? 'bg-rose-600 text-white shadow-xl shadow-rose-500/35 scale-105 hover:bg-rose-700'
                : 'bg-slate-900 text-white shadow-xl shadow-slate-900/20 hover:scale-105 hover:bg-indigo-600 dark:bg-white dark:text-slate-950 dark:shadow-indigo-500/20 dark:hover:bg-indigo-400',
              isProcessing && 'opacity-60 cursor-wait',
            )}
          >
            {/* Dynamic voice level halo ring */}
            {isRecording && (
              <span
                className="pointer-events-none absolute inset-0 rounded-full border-2 border-rose-400/70 transition-transform duration-75"
                style={{
                  transform: `scale(${1 + Math.min(0.45, audioLevel * 0.55)})`,
                }}
              />
            )}
            {isRecording ? (
              <Square className="h-6 w-6 fill-current" />
            ) : (
              <Mic className="h-7 w-7" />
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
