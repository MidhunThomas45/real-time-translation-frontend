import { Copy, Users } from 'lucide-react';
import { toast } from 'sonner';
import { ParticipantVideoTile } from './ParticipantVideoTile';
import { cn } from '@/lib/cn';
import type { ParticipantPresence } from '@/types/meeting';

interface ParticipantStageGridProps {
  roomCode: string;
  myId: string;
  participants: ParticipantPresence[];
  localStream: MediaStream | null;
  remoteStreams: Record<string, MediaStream>;
  localAudioLevel: number;
  speakingLevels: Record<string, number>;
  aiSpeakingSpeakerId: string | null;
  originalAudioVolume: number;
}

export function ParticipantStageGrid({
  roomCode,
  myId,
  participants,
  localStream,
  remoteStreams,
  localAudioLevel,
  speakingLevels,
  aiSpeakingSpeakerId,
  originalAudioVolume,
}: ParticipantStageGridProps) {
  const count = participants.length;
  const shareUrl = `${window.location.origin}/meet/${roomCode}`;

  const gridCols =
    count <= 1
      ? 'grid-cols-1'
      : count === 2
        ? 'grid-cols-1 md:grid-cols-2'
        : count <= 4
          ? 'grid-cols-1 sm:grid-cols-2'
          : 'grid-cols-1 sm:grid-cols-2 xl:grid-cols-3';

  return (
    <div className="relative flex-1 flex flex-col gap-3 min-h-[420px]">
      <div className={cn('grid gap-3.5 flex-1 auto-rows-fr', gridCols)}>
        {participants.map((p) => {
          const isMe = p.participantId === myId;
          return (
            <ParticipantVideoTile
              key={p.participantId}
              participant={p}
              isMe={isMe}
              stream={isMe ? localStream : remoteStreams[p.participantId]}
              speakingLevel={isMe ? localAudioLevel : speakingLevels[p.participantId] || 0}
              isAiInterpretingThisSpeaker={aiSpeakingSpeakerId === p.participantId}
              audioVolume={originalAudioVolume}
            />
          );
        })}
      </div>

      {/* Helpful Invite Prompt when user is alone waiting for others to join */}
      {count === 1 && (
        <div className="bento-card rounded-2xl px-4 py-3 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 text-xs">
            <Users className="h-4 w-4 text-indigo-500 shrink-0" />
            <span>
              <strong>Waiting for others to join?</strong> Share your meeting link — each person chooses the language they speak & hear.
            </span>
          </div>
          <button
            type="button"
            onClick={() => {
              navigator.clipboard.writeText(shareUrl);
              toast.success('Copied meeting link to clipboard!');
            }}
            className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 px-3 py-1.5 text-xs font-semibold text-white transition cursor-pointer"
          >
            <Copy className="h-3.5 w-3.5" />
            Copy {roomCode} Link
          </button>
        </div>
      )}
    </div>
  );
}
