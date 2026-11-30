import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { AlertCircle, Check, Copy, Globe } from 'lucide-react';
import { toast } from 'sonner';
import { LiveCaptionsOverlay } from '@/components/meeting/LiveCaptionsOverlay';
import { MeetingControlDock } from '@/components/meeting/MeetingControlDock';
import { MeetingSideDrawer } from '@/components/meeting/MeetingSideDrawer';
import { ParticipantStageGrid } from '@/components/meeting/ParticipantStageGrid';
import { PreJoinGreenRoom } from '@/components/meeting/PreJoinGreenRoom';
import { useMeetingRoom } from '@/hooks/useMeetingRoom';
import { meetingService } from '@/services/meetingService';
import { voiceService } from '@/services/voiceService';
import { useAuthStore } from '@/store/useAuthStore';
import { useWorkspaceStore } from '@/store/useWorkspaceStore';
import { formatLangDisplay, type MeetingJoinConfig } from '@/types/meeting';

export function MeetingRoomPage() {
  const { roomCode = '' } = useParams<{ roomCode: string }>();
  const navigate = useNavigate();
  const user = useAuthStore((s) => s.user);
  const { myLanguage, ttsVoice: storedVoice } = useWorkspaceStore();

  const [joinConfig, setJoinConfig] = useState<MeetingJoinConfig | null>(null);
  const [captionsOpen, setCaptionsOpen] = useState(true);
  const [drawerOpen, setDrawerOpen] = useState(() => window.innerWidth >= 1024);
  const [copiedHeader, setCopiedHeader] = useState(false);

  const {
    data: room,
    isLoading,
    error,
  } = useQuery({
    queryKey: ['meeting-room', roomCode],
    queryFn: () => meetingService.getMeeting(roomCode),
    enabled: Boolean(roomCode),
    retry: 1,
  });

  const { data: voicesData } = useQuery({
    queryKey: ['voices', 'meeting'],
    queryFn: () => voiceService.listVoices({ includeCatalog: false }),
    staleTime: 60000,
  });

  const fallbackConfig: MeetingJoinConfig = {
    displayName: user?.username || 'Guest',
    language: myLanguage || 'en',
    ttsVoice: storedVoice || 'Kore',
    registerStyle: 'polite',
    autoTts: true,
    initialMicMuted: false,
    initialCamEnabled: true,
  };

  const live = useMeetingRoom({
    roomCode,
    joined: Boolean(joinConfig),
    config: joinConfig || fallbackConfig,
    onMeetingEnded: () => {
      toast.message('This meeting has ended');
      navigate(user ? '/meetings' : '/');
    },
  });

  if (isLoading) {
    return (
      <div className="mx-auto max-w-md py-20 text-center text-sm text-slate-500">
        Connecting to meeting room…
      </div>
    );
  }

  if (error || !room) {
    return (
      <div className="mx-auto max-w-md py-16">
        <div className="app-panel rounded-2xl p-8 text-center space-y-3">
          <AlertCircle className="mx-auto h-9 w-9 text-rose-500" />
          <h1 className="text-base font-bold">Meeting Room Not Found</h1>
          <p className="text-xs text-slate-500">
            Verify that the room code (<code className="font-mono-code">{roomCode}</code>) or invite link is valid.
          </p>
          <Link
            to="/"
            className="inline-block rounded-xl bg-indigo-600 px-5 py-2.5 text-xs font-bold text-white"
          >
            Return to Home
          </Link>
        </div>
      </div>
    );
  }

  if (!joinConfig) {
    return (
      <PreJoinGreenRoom
        room={room}
        defaultName={user?.username || ''}
        voices={voicesData?.featuredVoices || []}
        onJoin={(cfg) => setJoinConfig(cfg)}
      />
    );
  }

  const latestUtterance =
    live.utterances.length > 0 ? live.utterances[live.utterances.length - 1] : null;
  const shareUrl = `${window.location.origin}/meet/${room.roomCode}`;

  return (
    <div className="flex flex-col gap-2.5 h-[calc(100vh-1.5rem)] sm:h-[calc(100vh-2rem)]">
      {/* Compact Top Call Window Header */}
      <div className="app-panel rounded-xl px-3.5 py-2 flex flex-wrap items-center justify-between gap-2 shrink-0">
        <div className="flex items-center gap-2.5 min-w-0">
          <span
            className={`h-2 w-2 rounded-full shrink-0 ${
              live.connected ? 'bg-emerald-500' : 'bg-amber-500 animate-pulse'
            }`}
          />
          <h1 className="text-xs sm:text-sm font-bold font-jp truncate">
            {live.roomTitle || room.title}
          </h1>
          <span className="rounded bg-slate-100 dark:bg-white/8 px-2 py-0.5 text-[11px] font-mono-code text-slate-500">
            {room.roomCode}
          </span>
        </div>

        <div className="flex items-center gap-2 text-xs">
          <span className="hidden md:inline-flex items-center gap-1.5 text-slate-500 dark:text-slate-400">
            <Globe className="h-3.5 w-3.5 text-indigo-500" />
            <span>My Language: <strong>{formatLangDisplay(live.language)}</strong></span>
          </span>

          <button
            type="button"
            onClick={() => {
              navigator.clipboard.writeText(shareUrl);
              setCopiedHeader(true);
              toast.success('Meeting link copied!');
              setTimeout(() => setCopiedHeader(false), 1800);
            }}
            className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white px-2.5 py-1.5 text-xs font-semibold cursor-pointer"
          >
            {copiedHeader ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
            <span>{copiedHeader ? 'Copied' : 'Share Link'}</span>
          </button>
        </div>
      </div>

      {/* Center Video Grid + Collapsible Side Drawer */}
      <div className="flex-1 flex flex-col lg:flex-row gap-3 min-h-0 overflow-hidden">
        <div className="flex-1 flex flex-col justify-between gap-2.5 min-h-0 overflow-y-auto">
          <ParticipantStageGrid
            roomCode={room.roomCode}
            myId={live.myId}
            participants={live.participants}
            localStream={live.localStream}
            remoteStreams={live.remoteStreams}
            localAudioLevel={live.localAudioLevel}
            speakingLevels={live.speakingLevels}
            aiSpeakingSpeakerId={live.aiSpeakingSpeakerId}
            originalAudioVolume={live.originalAudioVolume}
          />

          <LiveCaptionsOverlay
            visible={captionsOpen}
            latestUtterance={latestUtterance}
            partialCaption={live.partialCaption}
            listeningLang={live.language}
          />
        </div>

        <MeetingSideDrawer
          open={drawerOpen}
          roomCode={room.roomCode}
          sessionId={live.sessionId}
          myId={live.myId}
          listeningLang={live.language}
          ttsVoice={live.ttsVoice}
          participants={live.participants}
          utterances={live.utterances}
          onSendSpeechText={live.sendSpeechText}
          onClose={() => setDrawerOpen(false)}
        />
      </div>

      {/* Bottom Desktop Dock */}
      <div className="shrink-0">
        <MeetingControlDock
          roomCode={room.roomCode}
          micMuted={live.micMuted}
          camEnabled={live.camEnabled}
          screenSharing={live.screenSharing}
          captionsOpen={captionsOpen}
          drawerOpen={drawerOpen}
          language={live.language}
          ttsVoice={live.ttsVoice}
          registerStyle={live.registerStyle}
          autoTts={live.autoTts}
          originalAudioVolume={live.originalAudioVolume}
          voices={voicesData?.featuredVoices || []}
          utteranceCount={live.utterances.length}
          onToggleMic={live.toggleMic}
          onToggleCam={live.toggleCamera}
          onToggleScreenShare={live.toggleScreenShare}
          onToggleCaptions={() => setCaptionsOpen(!captionsOpen)}
          onToggleDrawer={() => setDrawerOpen(!drawerOpen)}
          onUpdateLanguages={(patch) => {
            if (patch.language) useWorkspaceStore.getState().setMyLanguage(patch.language);
            live.updateLanguagePreferences(patch);
          }}
          onChangeOriginalVolume={live.setOriginalAudioVolume}
          onLeave={() => navigate(user ? '/meetings' : '/')}
        />
      </div>
    </div>
  );
}
