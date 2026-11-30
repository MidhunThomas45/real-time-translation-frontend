import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowLeft,
  ArrowRight,
  Check,
  ChevronDown,
  Copy,
  Globe,
  Mic,
  MicOff,
  Users,
  Video,
  VideoOff,
  Volume2,
} from 'lucide-react';
import { toast } from 'sonner';
import { AuroraWaveVisualizer } from '@/components/common/AuroraWaveVisualizer';
import { cn } from '@/lib/cn';
import { useWorkspaceStore } from '@/store/useWorkspaceStore';
import type { JapaneseRegister, VoiceItem } from '@/types/api';
import {
  MEETING_LANGUAGES,
  type MeetingJoinConfig,
  type MeetingRoom,
} from '@/types/meeting';

interface PreJoinGreenRoomProps {
  room: MeetingRoom;
  defaultName: string;
  voices: VoiceItem[];
  onJoin: (config: MeetingJoinConfig) => void;
}

export function PreJoinGreenRoom({
  room,
  defaultName,
  voices,
  onJoin,
}: PreJoinGreenRoomProps) {
  const { myLanguage, setMyLanguage, ttsVoice: storedVoice } = useWorkspaceStore();

  const [displayName, setDisplayName] = useState(defaultName || '');
  const [language, setLanguage] = useState(myLanguage || 'en');
  const [ttsVoice, setTtsVoice] = useState(storedVoice || 'Kore');
  const [registerStyle, setRegisterStyle] = useState<JapaneseRegister>(
    room.registerStyle || 'polite',
  );
  const [autoTts, setAutoTts] = useState(true);
  const [micMuted, setMicMuted] = useState(false);
  const [camEnabled, setCamEnabled] = useState(true);
  const [showAdvanced, setShowAdvanced] = useState(false);
  const [previewLevel, setPreviewLevel] = useState(0);
  const [copied, setCopied] = useState(false);

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);

  const shareUrl = `${window.location.origin}/meet/${room.roomCode}`;

  useEffect(() => {
    let cancelled = false;
    let audioCtx: AudioContext | null = null;
    let rafId = 0;

    const startPreview = async () => {
      streamRef.current?.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
      if (!camEnabled && micMuted) {
        setPreviewLevel(0);
        return;
      }
      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          video: camEnabled ? { width: { ideal: 1280 }, height: { ideal: 720 } } : false,
          audio: !micMuted,
        });
        if (cancelled) {
          stream.getTracks().forEach((t) => t.stop());
          return;
        }
        streamRef.current = stream;
        if (videoRef.current && camEnabled) {
          videoRef.current.srcObject = stream;
        }

        if (!micMuted && stream.getAudioTracks().length > 0) {
          const AudioCtx =
            window.AudioContext ||
            (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
          audioCtx = new AudioCtx();
          const src = audioCtx.createMediaStreamSource(stream);
          const analyser = audioCtx.createAnalyser();
          analyser.fftSize = 64;
          src.connect(analyser);
          const data = new Uint8Array(analyser.frequencyBinCount);
          const tick = () => {
            if (cancelled) return;
            analyser.getByteFrequencyData(data);
            const avg = data.reduce((a, b) => a + b, 0) / Math.max(1, data.length);
            setPreviewLevel(Math.min(1, (avg / 255) * 1.8));
            rafId = requestAnimationFrame(tick);
          };
          rafId = requestAnimationFrame(tick);
        } else {
          setPreviewLevel(0);
        }
      } catch {
        setCamEnabled(false);
      }
    };

    void startPreview();

    return () => {
      cancelled = true;
      cancelAnimationFrame(rafId);
      audioCtx?.close().catch(() => undefined);
      streamRef.current?.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    };
  }, [camEnabled, micMuted]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    streamRef.current?.getTracks().forEach((t) => t.stop());
    streamRef.current = null;
    setMyLanguage(language);
    onJoin({
      displayName: displayName.trim() || 'Participant',
      language,
      ttsVoice,
      registerStyle,
      autoTts,
      initialMicMuted: micMuted,
      initialCamEnabled: camEnabled,
    });
  };

  return (
    <div className="mx-auto max-w-5xl py-2 sm:py-6 space-y-4">
      {/* Top Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <Link
            to="/"
            className="rounded-xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#111622] p-2 hover:bg-slate-50 dark:hover:bg-white/5"
          >
            <ArrowLeft className="h-4 w-4" />
          </Link>
          <div>
            <h1 className="text-base font-bold font-jp">{room.title}</h1>
            <div className="flex items-center gap-2 text-xs text-slate-500">
              <span className="font-mono-code font-semibold text-indigo-600 dark:text-indigo-400">
                {room.roomCode}
              </span>
              {room.activeParticipants.length > 0 && (
                <span className="inline-flex items-center gap-1 text-emerald-600 dark:text-emerald-400 font-semibold">
                  <Users className="h-3.5 w-3.5" />
                  {room.activeParticipants.length} in call
                </span>
              )}
            </div>
          </div>
        </div>

        <button
          type="button"
          onClick={() => {
            navigator.clipboard.writeText(shareUrl);
            setCopied(true);
            toast.success('Copied shareable meeting link!');
            setTimeout(() => setCopied(false), 1800);
          }}
          className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#111622] px-3.5 py-2 text-xs font-semibold hover:bg-slate-50 dark:hover:bg-white/5 cursor-pointer"
        >
          {copied ? <Check className="h-3.5 w-3.5 text-emerald-500" /> : <Copy className="h-3.5 w-3.5" />}
          <span>{copied ? 'Link Copied' : 'Copy Invite Link'}</span>
        </button>
      </div>

      {/* Main Split: Camera Preview | Single-Language Join Card */}
      <form onSubmit={handleSubmit} className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
        {/* LEFT: Video Preview */}
        <div className="lg:col-span-7 app-panel rounded-2xl p-4 flex flex-col justify-between">
          <div className="relative aspect-video w-full overflow-hidden rounded-xl bg-slate-950 flex items-center justify-center">
            {camEnabled ? (
              <video
                ref={videoRef}
                autoPlay
                playsInline
                muted
                className="h-full w-full object-cover scale-x-[-1]"
              />
            ) : (
              <div className="flex flex-col items-center gap-2.5 text-white">
                <div className="flex h-20 w-20 items-center justify-center rounded-full bg-indigo-600 text-2xl font-bold">
                  {(displayName || 'U').trim().charAt(0).toUpperCase()}
                </div>
                <span className="text-xs text-slate-400">Camera Off</span>
              </div>
            )}

            <div className="absolute bottom-3 left-1/2 -translate-x-1/2 flex items-center gap-2.5 rounded-full bg-black/75 backdrop-blur-md px-3.5 py-2 border border-white/10">
              <button
                type="button"
                onClick={() => setMicMuted(!micMuted)}
                className={cn(
                  'flex h-10 w-10 items-center justify-center rounded-full transition cursor-pointer',
                  micMuted ? 'bg-rose-600 text-white' : 'bg-white/15 text-white hover:bg-white/25',
                )}
              >
                {micMuted ? <MicOff className="h-4 w-4" /> : <Mic className="h-4 w-4" />}
              </button>

              <button
                type="button"
                onClick={() => setCamEnabled(!camEnabled)}
                className={cn(
                  'flex h-10 w-10 items-center justify-center rounded-full transition cursor-pointer',
                  !camEnabled ? 'bg-rose-600 text-white' : 'bg-white/15 text-white hover:bg-white/25',
                )}
              >
                {camEnabled ? <Video className="h-4 w-4" /> : <VideoOff className="h-4 w-4" />}
              </button>
            </div>
          </div>

          <div className="mt-3">
            <AuroraWaveVisualizer
              active={!micMuted && previewLevel > 0.03}
              audioLevel={previewLevel}
              height={42}
            />
          </div>
        </div>

        {/* RIGHT: Clean Single-Language Setup */}
        <div className="lg:col-span-5 app-panel rounded-2xl p-6 flex flex-col justify-between space-y-5">
          <div className="space-y-4">
            <div>
              <h2 className="text-lg font-bold">Ready to join?</h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Choose your name and your language — AI handles the rest automatically.
              </p>
            </div>

            <div>
              <label className="block text-xs font-semibold mb-1.5">Your Name</label>
              <input
                required
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                placeholder="Enter your display name…"
                className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#161D2E] px-3.5 py-2.5 text-sm font-medium focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>

            {/* ONE SINGLE LANGUAGE DROPDOWN */}
            <div className="rounded-xl border border-indigo-200 dark:border-indigo-500/30 bg-indigo-50/50 dark:bg-indigo-950/20 p-4 space-y-2">
              <label className="flex items-center gap-1.5 text-xs font-bold text-indigo-700 dark:text-indigo-300">
                <Globe className="h-4 w-4" />
                My Language
              </label>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                Speak in this language and hear/read all other participants in this language:
              </p>
              <select
                value={language}
                onChange={(e) => setLanguage(e.target.value)}
                className="w-full rounded-xl border border-indigo-200 dark:border-slate-700 bg-white dark:bg-[#0F1420] px-3.5 py-2.5 text-sm font-bold cursor-pointer focus:outline-none focus:ring-2 focus:ring-indigo-500"
              >
                {MEETING_LANGUAGES.map((l) => (
                  <option key={l.code} value={l.code}>
                    {l.name} ({l.native})
                  </option>
                ))}
              </select>
            </div>

            {/* Optional Collapsible Voice Settings */}
            <div>
              <button
                type="button"
                onClick={() => setShowAdvanced(!showAdvanced)}
                className="inline-flex items-center gap-1 text-xs font-semibold text-slate-500 hover:text-slate-800 dark:hover:text-slate-200 cursor-pointer"
              >
                <span>Voice & Tone Options</span>
                <ChevronDown
                  className={cn('h-3.5 w-3.5 transition-transform', showAdvanced && 'rotate-180')}
                />
              </button>

              {showAdvanced && (
                <div className="mt-2.5 space-y-2.5 rounded-xl border border-slate-200 dark:border-white/10 p-3">
                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="block text-[11px] text-slate-500 mb-1">AI Voice</label>
                      <select
                        value={ttsVoice}
                        onChange={(e) => setTtsVoice(e.target.value)}
                        className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0F1420] px-2.5 py-1.5 text-xs"
                      >
                        {(voices.length > 0
                          ? voices
                          : [
                              { id: 'Kore', displayName: 'Kore' },
                              { id: 'Puck', displayName: 'Puck' },
                              { id: 'ja-jp-advisor-2', displayName: 'JP Native (F)' },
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
                      <label className="block text-[11px] text-slate-500 mb-1">Register</label>
                      <select
                        value={registerStyle}
                        onChange={(e) => setRegisterStyle(e.target.value as JapaneseRegister)}
                        className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0F1420] px-2.5 py-1.5 text-xs"
                      >
                        <option value="polite">Polite (丁寧)</option>
                        <option value="keigo">Keigo (敬語)</option>
                        <option value="casual">Casual (日常)</option>
                        <option value="literal">Literal (直訳)</option>
                      </select>
                    </div>
                  </div>

                  <label className="flex items-center gap-2 text-xs cursor-pointer pt-1">
                    <input
                      type="checkbox"
                      checked={autoTts}
                      onChange={(e) => setAutoTts(e.target.checked)}
                    />
                    <Volume2 className="h-3.5 w-3.5 text-indigo-500" />
                    <span>Auto-play translated voice audio</span>
                  </label>
                </div>
              )}
            </div>
          </div>

          <button
            type="submit"
            className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 py-3 text-sm font-bold text-white shadow-md shadow-indigo-500/20 transition cursor-pointer"
          >
            <span>Join Meeting</span>
            <ArrowRight className="h-4 w-4" />
          </button>
        </div>
      </form>
    </div>
  );
}
