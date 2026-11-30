import { Sparkles } from 'lucide-react';
import { FuriganaText } from '@/components/common/FuriganaText';
import type { MeetingUtteranceItem, PartialCaptionEvent } from '@/types/meeting';

interface LiveCaptionsOverlayProps {
  visible: boolean;
  latestUtterance?: MeetingUtteranceItem | null;
  partialCaption?: PartialCaptionEvent | null;
  listeningLang: string;
}

export function LiveCaptionsOverlay({
  visible,
  latestUtterance,
  partialCaption,
  listeningLang,
}: LiveCaptionsOverlayProps) {
  if (!visible) return null;
  if (!partialCaption && !latestUtterance) return null;

  return (
    <div className="pointer-events-none mx-auto w-full max-w-3xl px-2">
      <div className="rounded-2xl bg-slate-950/82 backdrop-blur-xl border border-white/12 px-5 py-3 text-white shadow-2xl space-y-1">
        {partialCaption ? (
          <>
            <div className="flex items-center gap-1.5 text-[11px] font-semibold text-indigo-300">
              <Sparkles className="h-3 w-3 animate-spin" />
              <span>{partialCaption.speakerName} (Speaking…)</span>
            </div>
            <p className="text-sm sm:text-base font-medium font-jp">{partialCaption.text}</p>
          </>
        ) : latestUtterance ? (
          <>
            <div className="flex items-center justify-between text-[11px] text-slate-400">
              <span className="font-semibold text-indigo-300">
                {latestUtterance.speakerName} ({latestUtterance.detectedLang.toUpperCase()} →{' '}
                {(latestUtterance.targetLang || listeningLang).toUpperCase()})
              </span>
              {latestUtterance.originalText !== latestUtterance.translatedText && (
                <span className="truncate max-w-[55%] opacity-80 font-jp">
                  {latestUtterance.originalText}
                </span>
              )}
            </div>
            <div className="text-base sm:text-lg font-semibold leading-snug text-white font-jp">
              <FuriganaText
                text={latestUtterance.translatedText || latestUtterance.originalText}
                furigana={latestUtterance.jaMeta?.furigana}
                showFurigana
              />
            </div>
            {latestUtterance.jaMeta?.romaji && (
              <div className="text-[11px] font-mono-code text-indigo-200/80">
                {latestUtterance.jaMeta.romaji}
              </div>
            )}
          </>
        ) : null}
      </div>
    </div>
  );
}
