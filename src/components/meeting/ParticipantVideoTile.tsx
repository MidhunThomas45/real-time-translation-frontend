import { useEffect, useRef } from 'react';
import { Globe, Mic, MicOff, MonitorUp, Volume2 } from 'lucide-react';
import { cn } from '@/lib/cn';
import { formatLangDisplay, type ParticipantPresence } from '@/types/meeting';

interface ParticipantVideoTileProps {
  participant: ParticipantPresence;
  isMe: boolean;
  stream?: MediaStream | null;
  speakingLevel?: number;
  isAiInterpretingThisSpeaker?: boolean;
  audioVolume?: number;
}

export function ParticipantVideoTile({
  participant,
  isMe,
  stream,
  speakingLevel = 0,
  isAiInterpretingThisSpeaker = false,
  audioVolume = 0.12,
}: ParticipantVideoTileProps) {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);

  const hasLiveVideo =
    Boolean(stream && stream.getVideoTracks().some((t) => t.readyState === 'live' && t.enabled)) &&
    (participant.camEnabled || participant.screenSharing);

  useEffect(() => {
    if (videoRef.current && stream) {
      videoRef.current.srcObject = stream;
    }
    if (!isMe && audioRef.current && stream) {
      audioRef.current.srcObject = stream;
      audioRef.current.volume = Math.max(0, Math.min(1, audioVolume));
    }
  }, [stream, isMe, hasLiveVideo, audioVolume]);

  useEffect(() => {
    if (!isMe && audioRef.current) {
      audioRef.current.volume = isAiInterpretingThisSpeaker
        ? Math.min(0.05, audioVolume)
        : Math.max(0, Math.min(1, audioVolume));
    }
  }, [isMe, audioVolume, isAiInterpretingThisSpeaker]);

  const activeSpeaking = participant.isSpeaking || speakingLevel > 0.08;

  return (
    <div
      className={cn(
        'relative overflow-hidden rounded-3xl bg-slate-900 border transition-all duration-300 flex items-center justify-center min-h-[220px] h-full select-none',
        isAiInterpretingThisSpeaker
          ? 'border-emerald-400 ring-2 ring-emerald-400/45 shadow-lg shadow-emerald-500/20'
          : activeSpeaking
            ? 'border-indigo-400 ring-2 ring-indigo-500/45 shadow-lg shadow-indigo-500/20'
            : 'border-slate-200/20 dark:border-white/10',
      )}
    >
      {/* Hidden audio element for remote WebRTC stream (ducked automatically during AI TTS!) */}
      {!isMe && <audio ref={audioRef} autoPlay playsInline />}

      {hasLiveVideo ? (
        <video
          ref={videoRef}
          autoPlay
          playsInline
          muted
          className={cn(
            'h-full w-full object-cover',
            isMe && !participant.screenSharing && 'scale-x-[-1]',
          )}
        />
      ) : (
        /* AI Aurora Orb Avatar when camera is off */
        <div className="relative flex flex-col items-center justify-center">
          {activeSpeaking && (
            <span
              className="pointer-events-none absolute h-28 w-28 rounded-full bg-indigo-500/25 blur-xl transition-transform duration-150"
              style={{ transform: `scale(${1 + Math.min(0.6, speakingLevel)})` }}
            />
          )}
          <div
            className={cn(
              'relative flex h-20 w-20 sm:h-24 sm:w-24 items-center justify-center rounded-full text-2xl sm:text-3xl font-bold text-white shadow-xl transition-transform duration-200',
              isMe
                ? 'bg-gradient-to-br from-indigo-500 via-purple-500 to-cyan-400'
                : 'bg-gradient-to-br from-emerald-500 via-teal-500 to-indigo-500',
              activeSpeaking && 'scale-105',
            )}
          >
            {participant.displayName.charAt(0).toUpperCase()}
          </div>
        </div>
      )}

      {/* Top-Right Single Unified Language Pill */}
      <div className="absolute top-3 right-3 flex items-center gap-1.5 rounded-full bg-black/70 backdrop-blur-md px-3 py-1 text-[11px] font-semibold text-white border border-white/10">
        <Globe className="h-3 w-3 text-indigo-400" />
        <span>{formatLangDisplay(participant.language || participant.listeningLang)}</span>
      </div>

      {/* Top-Left Screen Share or AI Interpreter Active Badge */}
      {participant.screenSharing ? (
        <div className="absolute top-3 left-3 inline-flex items-center gap-1.5 rounded-full bg-indigo-600/90 px-2.5 py-1 text-[11px] font-semibold text-white">
          <MonitorUp className="h-3 w-3" />
          Presenting
        </div>
      ) : isAiInterpretingThisSpeaker ? (
        <div className="absolute top-3 left-3 inline-flex items-center gap-1.5 rounded-full bg-emerald-600/90 px-2.5 py-1 text-[11px] font-semibold text-white animate-pulse">
          <Volume2 className="h-3 w-3" />
          AI Interpreting…
        </div>
      ) : null}

      {/* Bottom Nameplate + Mic Status */}
      <div className="absolute bottom-3 left-3 right-3 flex items-center justify-between gap-2">
        <div className="inline-flex items-center gap-2 rounded-full bg-slate-950/75 backdrop-blur-md px-3 py-1.5 text-xs font-semibold text-white border border-white/10 max-w-[80%]">
          <span className="truncate">
            {participant.displayName} {isMe ? '(You)' : ''}
          </span>
        </div>

        <div
          className={cn(
            'flex h-8 w-8 items-center justify-center rounded-full backdrop-blur-md border',
            participant.micMuted
              ? 'bg-rose-600/90 border-rose-400/30 text-white'
              : activeSpeaking
                ? 'bg-emerald-500/90 border-emerald-300/40 text-white'
                : 'bg-slate-950/70 border-white/10 text-slate-200',
          )}
        >
          {participant.micMuted ? <MicOff className="h-3.5 w-3.5" /> : <Mic className="h-3.5 w-3.5" />}
        </div>
      </div>
    </div>
  );
}
