import { useState } from 'react';
import {
  Captions,
  Copy,
  Globe,
  MessageSquareText,
  Mic,
  MicOff,
  MonitorUp,
  PhoneOff,
  SlidersHorizontal,
  Video,
  VideoOff,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { toast } from 'sonner';
import { cn } from '@/lib/cn';
import type { JapaneseRegister, VoiceItem } from '@/types/api';
import { formatLangShort, MEETING_LANGUAGES } from '@/types/meeting';

interface MeetingControlDockProps {
  roomCode: string;
  micMuted: boolean;
  camEnabled: boolean;
  screenSharing: boolean;
  captionsOpen: boolean;
  drawerOpen: boolean;
  language: string;
  ttsVoice: string;
  registerStyle: JapaneseRegister;
  autoTts: boolean;
  originalAudioVolume: number;
  voices: VoiceItem[];
  utteranceCount: number;
  onToggleMic: () => void;
  onToggleCam: () => void;
  onToggleScreenShare: () => void;
  onToggleCaptions: () => void;
  onToggleDrawer: () => void;
  onUpdateLanguages: (patch: {
    language?: string;
    ttsVoice?: string;
    registerStyle?: JapaneseRegister;
    autoTts?: boolean;
  }) => void;
  onChangeOriginalVolume: (vol: number) => void;
  onLeave: () => void;
}

export function MeetingControlDock({
  roomCode,
  micMuted,
  camEnabled,
  screenSharing,
  captionsOpen,
  drawerOpen,
  language,
  ttsVoice,
  registerStyle,
  autoTts,
  originalAudioVolume,
  voices,
  utteranceCount,
  onToggleMic,
  onToggleCam,
  onToggleScreenShare,
  onToggleCaptions,
  onToggleDrawer,
  onUpdateLanguages,
  onChangeOriginalVolume,
  onLeave,
}: MeetingControlDockProps) {
  const [langPopoverOpen, setLangPopoverOpen] = useState(false);

  const shareUrl = `${window.location.origin}/meet/${roomCode}`;

  return (
    <div className="relative flex items-center justify-center">
      {/* Clean Single-Language Mid-Call Popover */}
      {langPopoverOpen && (
        <div className="app-panel absolute bottom-16 z-40 w-full max-w-sm rounded-2xl p-4 space-y-3.5 shadow-2xl">
          <div className="flex items-center justify-between border-b border-slate-200 dark:border-white/10 pb-2">
            <span className="text-xs font-bold flex items-center gap-1.5">
              <Globe className="h-4 w-4 text-indigo-500" />
              My Language & Voice
            </span>
            <button
              type="button"
              onClick={() => setLangPopoverOpen(false)}
              className="text-xs font-semibold text-indigo-600 dark:text-indigo-400 cursor-pointer"
            >
              Done
            </button>
          </div>

          <div>
            <label className="block text-[11px] font-semibold text-slate-500 mb-1">
              My Language (Speak & Hear)
            </label>
            <select
              value={language}
              onChange={(e) => onUpdateLanguages({ language: e.target.value })}
              className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#161D2E] px-3 py-2 text-xs font-bold"
            >
              {MEETING_LANGUAGES.map((l) => (
                <option key={l.code} value={l.code}>
                  {l.name} ({l.native})
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            <div>
              <label className="block text-[11px] font-semibold text-slate-500 mb-1">
                Interpreter Voice
              </label>
              <select
                value={ttsVoice}
                onChange={(e) => onUpdateLanguages({ ttsVoice: e.target.value })}
                className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0F1420] px-2.5 py-1.5 text-xs"
              >
                {(voices.length > 0
                  ? voices
                  : [
                      { id: 'Kore', displayName: 'Kore' },
                      { id: 'Puck', displayName: 'Puck' },
                      { id: 'ja-jp-advisor-2', displayName: 'JP Advisor (F)' },
                      { id: 'Aoede', displayName: 'Aoede' },
                    ]
                ).map((v) => (
                  <option key={v.id} value={v.id}>
                    {v.displayName}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-[11px] font-semibold text-slate-500 mb-1">Tone</label>
              <select
                value={registerStyle}
                onChange={(e) =>
                  onUpdateLanguages({ registerStyle: e.target.value as JapaneseRegister })
                }
                className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0F1420] px-2.5 py-1.5 text-xs"
              >
                <option value="polite">Polite</option>
                <option value="keigo">Keigo</option>
                <option value="casual">Casual</option>
                <option value="literal">Literal</option>
              </select>
            </div>
          </div>

          <div className="space-y-1.5 pt-1 border-t border-slate-200 dark:border-white/10">
            <div className="flex items-center justify-between text-[11px] text-slate-500">
              <span className="flex items-center gap-1">
                <SlidersHorizontal className="h-3 w-3" />
                Original Peer Audio
              </span>
              <span>{Math.round(originalAudioVolume * 100)}%</span>
            </div>
            <input
              type="range"
              min={0}
              max={1}
              step={0.05}
              value={originalAudioVolume}
              onChange={(e) => onChangeOriginalVolume(Number(e.target.value))}
              className="w-full accent-indigo-600 cursor-pointer"
            />
          </div>
        </div>
      )}

      {/* Zoom Desktop Style Control Bar */}
      <div className="app-panel flex flex-wrap items-center justify-center gap-1.5 sm:gap-2 rounded-2xl px-3 sm:px-4 py-2 shadow-lg">
        <button
          type="button"
          onClick={onToggleMic}
          className={cn(
            'flex items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-semibold transition cursor-pointer',
            micMuted
              ? 'bg-rose-600 text-white hover:bg-rose-700'
              : 'bg-slate-900 text-white dark:bg-white dark:text-slate-950',
          )}
        >
          {micMuted ? <MicOff className="h-4 w-4" /> : <Mic className="h-4 w-4" />}
          <span className="hidden sm:inline">{micMuted ? 'Unmute' : 'Mute'}</span>
        </button>

        <button
          type="button"
          onClick={onToggleCam}
          className={cn(
            'flex items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-semibold transition cursor-pointer',
            camEnabled
              ? 'bg-slate-100 hover:bg-slate-200 dark:bg-white/8 dark:hover:bg-white/14'
              : 'bg-rose-500/15 text-rose-600 dark:text-rose-400',
          )}
        >
          {camEnabled ? <Video className="h-4 w-4" /> : <VideoOff className="h-4 w-4" />}
          <span className="hidden md:inline">{camEnabled ? 'Stop Video' : 'Start Video'}</span>
        </button>

        <button
          type="button"
          onClick={onToggleScreenShare}
          className={cn(
            'hidden sm:flex items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-semibold transition cursor-pointer',
            screenSharing
              ? 'bg-emerald-600 text-white'
              : 'bg-slate-100 hover:bg-slate-200 dark:bg-white/8 dark:hover:bg-white/14',
          )}
        >
          <MonitorUp className="h-4 w-4" />
          <span className="hidden lg:inline">Share Screen</span>
        </button>

        {/* SINGLE UNIFIED MY LANGUAGE PILL */}
        <button
          type="button"
          onClick={() => setLangPopoverOpen(!langPopoverOpen)}
          className={cn(
            'flex items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-bold border transition cursor-pointer',
            langPopoverOpen
              ? 'bg-indigo-600 text-white border-indigo-600'
              : 'bg-indigo-500/10 text-indigo-700 dark:text-indigo-300 border-indigo-500/30 hover:bg-indigo-500/20',
          )}
          title="Change your meeting language"
        >
          <Globe className="h-3.5 w-3.5" />
          <span>{formatLangShort(language)}</span>
        </button>

        <button
          type="button"
          onClick={() => onUpdateLanguages({ autoTts: !autoTts })}
          className={cn(
            'flex h-9 w-9 items-center justify-center rounded-xl transition cursor-pointer',
            autoTts
              ? 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400'
              : 'bg-slate-100 text-slate-400 dark:bg-white/8',
          )}
          title={autoTts ? 'AI Voice ON' : 'AI Voice Muted'}
        >
          {autoTts ? <Volume2 className="h-4 w-4" /> : <VolumeX className="h-4 w-4" />}
        </button>

        <button
          type="button"
          onClick={onToggleCaptions}
          className={cn(
            'flex h-9 w-9 items-center justify-center rounded-xl transition cursor-pointer',
            captionsOpen
              ? 'bg-indigo-600 text-white'
              : 'bg-slate-100 dark:bg-white/8',
          )}
          title="Live Subtitles"
        >
          <Captions className="h-4 w-4" />
        </button>

        <button
          type="button"
          onClick={() => {
            navigator.clipboard.writeText(shareUrl);
            toast.success('Invite link copied!');
          }}
          className="hidden sm:inline-flex items-center gap-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-white/8 dark:hover:bg-white/14 px-3 py-2 text-xs font-semibold cursor-pointer"
        >
          <Copy className="h-3.5 w-3.5" />
          <span>Invite</span>
        </button>

        <button
          type="button"
          onClick={onToggleDrawer}
          className={cn(
            'flex items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-semibold transition cursor-pointer',
            drawerOpen
              ? 'bg-indigo-600 text-white'
              : 'bg-slate-100 hover:bg-slate-200 dark:bg-white/8 dark:hover:bg-white/14',
          )}
        >
          <MessageSquareText className="h-4 w-4" />
          <span className="hidden md:inline">Chat & AI</span>
          {utteranceCount > 0 && (
            <span className="rounded-full bg-black/20 dark:bg-white/20 px-1.5 text-[10px]">
              {utteranceCount}
            </span>
          )}
        </button>

        <button
          type="button"
          onClick={onLeave}
          className="inline-flex items-center gap-1.5 rounded-xl bg-rose-600 hover:bg-rose-700 px-3.5 py-2 text-xs font-bold text-white transition cursor-pointer"
        >
          <PhoneOff className="h-4 w-4" />
          <span className="hidden sm:inline">Leave</span>
        </button>
      </div>
    </div>
  );
}
