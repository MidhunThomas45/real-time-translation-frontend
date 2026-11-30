import { useEffect, useRef, useState } from 'react';
import {
  Copy,
  MessageSquare,
  Send,
  Sparkles,
  Users,
  Volume2,
  X,
} from 'lucide-react';
import { toast } from 'sonner';
import { FuriganaText } from '@/components/common/FuriganaText';
import { NotesPanel } from '@/components/session/NotesPanel';
import { playBase64Audio } from '@/lib/audio';
import { cn } from '@/lib/cn';
import { sessionService } from '@/services/sessionService';
import { voiceService } from '@/services/voiceService';
import type { MeetingNotes } from '@/types/api';
import {
  formatLangDisplay,
  type MeetingUtteranceItem,
  type ParticipantPresence,
} from '@/types/meeting';

interface MeetingSideDrawerProps {
  open: boolean;
  roomCode: string;
  sessionId: string | null;
  myId: string;
  listeningLang: string;
  ttsVoice: string;
  participants: ParticipantPresence[];
  utterances: MeetingUtteranceItem[];
  onSendSpeechText: (text: string) => void;
  onClose: () => void;
}

export function MeetingSideDrawer({
  open,
  roomCode,
  sessionId,
  myId,
  listeningLang,
  ttsVoice,
  participants,
  utterances,
  onSendSpeechText,
  onClose,
}: MeetingSideDrawerProps) {
  const [tab, setTab] = useState<'transcript' | 'people' | 'notes'>('transcript');
  const [chatInput, setChatInput] = useState('');
  const [notes, setNotes] = useState<MeetingNotes | null>(null);
  const [generatingNotes, setGeneratingNotes] = useState(false);
  const bottomRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (tab === 'transcript') {
      bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [utterances.length, tab]);

  if (!open) return null;

  const shareUrl = `${window.location.origin}/meet/${roomCode}`;

  const handleReplay = async (u: MeetingUtteranceItem) => {
    if (u.tts?.audioBase64) {
      await playBase64Audio(u.tts.audioBase64, u.tts.mimeType).catch(() => undefined);
      return;
    }
    const text = u.translatedText || u.originalText;
    try {
      const res = await voiceService.previewVoice({
        voice: ttsVoice || 'Kore',
        language: u.targetLang || listeningLang,
        text,
      });
      if (res.audioBase64) {
        await playBase64Audio(res.audioBase64, res.mimeType);
      }
    } catch {
      toast.error('Voice replay unavailable');
    }
  };

  const handleGenerateNotes = async (finalNotes: boolean) => {
    if (!sessionId) return;
    setGeneratingNotes(true);
    try {
      const saved = await sessionService.generateNotes(sessionId, {
        language: listeningLang,
        final: finalNotes,
      });
      setNotes(saved);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Add a few utterances before generating notes');
    } finally {
      setGeneratingNotes(false);
    }
  };

  return (
    <aside className="bento-card w-full lg:w-[370px] xl:w-[400px] shrink-0 rounded-3xl p-4 flex flex-col h-[540px] lg:h-auto">
      {/* Top Tabs */}
      <div className="flex items-center justify-between gap-2 pb-3 border-b border-slate-200/70 dark:border-white/10">
        <div className="flex items-center gap-1 rounded-full p-1 glass-pill text-xs">
          <button
            type="button"
            onClick={() => setTab('transcript')}
            className={cn(
              'inline-flex items-center gap-1 rounded-full px-2.5 py-1 font-semibold cursor-pointer',
              tab === 'transcript'
                ? 'bg-slate-900 text-white dark:bg-white dark:text-slate-950'
                : 'text-slate-500',
            )}
          >
            <MessageSquare className="h-3.5 w-3.5" />
            Live Feed
          </button>
          <button
            type="button"
            onClick={() => setTab('people')}
            className={cn(
              'inline-flex items-center gap-1 rounded-full px-2.5 py-1 font-semibold cursor-pointer',
              tab === 'people'
                ? 'bg-slate-900 text-white dark:bg-white dark:text-slate-950'
                : 'text-slate-500',
            )}
          >
            <Users className="h-3.5 w-3.5" />
            People ({participants.length})
          </button>
          <button
            type="button"
            onClick={() => setTab('notes')}
            className={cn(
              'inline-flex items-center gap-1 rounded-full px-2.5 py-1 font-semibold cursor-pointer',
              tab === 'notes'
                ? 'bg-slate-900 text-white dark:bg-white dark:text-slate-950'
                : 'text-slate-500',
            )}
          >
            <Sparkles className="h-3.5 w-3.5" />
            AI Notes
          </button>
        </div>

        <button
          type="button"
          onClick={onClose}
          className="rounded-full p-1 text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      {/* TAB 1: Live Translated Utterance Feed + Speak-by-Typing Composer */}
      {tab === 'transcript' && (
        <div className="flex-1 flex flex-col min-h-0 pt-3">
          <div className="flex-1 overflow-y-auto space-y-2.5 pr-1">
            {utterances.length === 0 ? (
              <div className="py-12 text-center text-xs text-slate-400 space-y-1">
                <p className="font-semibold text-slate-600 dark:text-slate-300">
                  Live Multilingual Transcript
                </p>
                <p>
                  Start speaking or send a message below — everyone hears & reads in their own chosen language.
                </p>
              </div>
            ) : (
              utterances.map((u) => {
                const mine = u.speakerId === myId;
                return (
                  <div
                    key={u.id}
                    className={cn(
                      'rounded-2xl border p-3 text-xs space-y-1',
                      mine
                        ? 'border-indigo-200/80 dark:border-indigo-800/40 bg-indigo-50/40 dark:bg-indigo-950/25'
                        : 'border-slate-200/80 dark:border-white/8 bg-white/70 dark:bg-slate-900/50',
                    )}
                  >
                    <div className="flex items-center justify-between text-[10px] text-slate-400">
                      <span className="font-bold text-slate-700 dark:text-slate-200">
                        {u.speakerName} {mine ? '(You)' : ''} · {u.detectedLang.toUpperCase()} →{' '}
                        {(u.targetLang || listeningLang).toUpperCase()}
                      </span>
                      <button
                        type="button"
                        onClick={() => handleReplay(u)}
                        className="rounded p-0.5 hover:text-indigo-500 cursor-pointer"
                        title="Play translated speech"
                      >
                        <Volume2 className="h-3.5 w-3.5" />
                      </button>
                    </div>

                    <p className="text-sm font-semibold text-slate-900 dark:text-white font-jp leading-snug">
                      <FuriganaText
                        text={u.translatedText || u.originalText}
                        furigana={u.jaMeta?.furigana}
                      />
                    </p>

                    {u.originalText !== (u.translatedText || u.originalText) && (
                      <p className="text-[11px] text-slate-500 dark:text-slate-400 font-jp">
                        Original: {u.originalText}
                      </p>
                    )}
                  </div>
                );
              })
            )}
            <div ref={bottomRef} />
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!chatInput.trim()) return;
              onSendSpeechText(chatInput.trim());
              setChatInput('');
            }}
            className="mt-3 flex items-center gap-1.5 pt-2.5 border-t border-slate-200/70 dark:border-white/10"
          >
            <input
              value={chatInput}
              onChange={(e) => setChatInput(e.target.value)}
              placeholder="Type to translate & speak to room…"
              className="flex-1 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-xs font-jp focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
            <button
              type="submit"
              disabled={!chatInput.trim()}
              className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-600 text-white hover:bg-indigo-700 transition cursor-pointer disabled:opacity-40"
              title="Translate & broadcast to all participants"
            >
              <Send className="h-3.5 w-3.5" />
            </button>
          </form>
        </div>
      )}

      {/* TAB 2: Participants & Language Bridges */}
      {tab === 'people' && (
        <div className="flex-1 overflow-y-auto pt-3 space-y-3">
          <div className="rounded-2xl bg-indigo-500/10 border border-indigo-400/25 p-3 space-y-2">
            <div className="text-xs font-bold text-indigo-700 dark:text-indigo-300">
              Invite Others to This Meeting
            </div>
            <div className="text-[11px] font-mono-code truncate text-slate-600 dark:text-slate-300">
              {shareUrl}
            </div>
            <button
              type="button"
              onClick={() => {
                navigator.clipboard.writeText(shareUrl);
                toast.success('Copied invite link!');
              }}
              className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-3 py-1.5 text-xs font-semibold text-white cursor-pointer"
            >
              <Copy className="h-3 w-3" />
              Copy Link
            </button>
          </div>

          <div className="space-y-2">
            {participants.map((p) => (
              <div
                key={p.participantId}
                className="flex items-center justify-between gap-2 rounded-2xl border border-slate-200/80 dark:border-white/8 p-3"
              >
                <div className="min-w-0">
                  <div className="text-xs font-bold truncate">
                    {p.displayName} {p.participantId === myId ? '(You)' : ''}
                  </div>
                  <div className="mt-0.5 flex items-center gap-1.5 text-[11px] text-indigo-600 dark:text-indigo-400 font-medium">
                    <span>Language: {formatLangDisplay(p.language || p.listeningLang)}</span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB 3: Live AI Meeting Notes */}
      {tab === 'notes' && (
        <div className="flex-1 min-h-0 pt-3 overflow-y-auto">
          <NotesPanel
            notes={notes}
            isGenerating={generatingNotes}
            onGenerate={handleGenerateNotes}
          />
        </div>
      )}
    </aside>
  );
}
