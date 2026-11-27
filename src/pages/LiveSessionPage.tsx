import { useEffect, useRef, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import {
  ArrowLeft,
  Check,
  Edit3,
  Mic,
  Radio,
  RotateCcw,
  Search,
  Send,
  Share2,
  StopCircle,
  Upload,
  Volume2,
  Wand2,
  X,
} from 'lucide-react';
import { toast } from 'sonner';
import { AuroraWaveVisualizer } from '@/components/common/AuroraWaveVisualizer';
import { FuriganaText } from '@/components/common/FuriganaText';
import { RegisterSelector } from '@/components/common/RegisterSelector';
import { FixModal } from '@/components/session/FixModal';
import { NotesPanel } from '@/components/session/NotesPanel';
import { ShareExportModal } from '@/components/session/ShareExportModal';
import { useAudioRecorder } from '@/hooks/useAudioRecorder';
import { useSessionSocket } from '@/hooks/useSessionSocket';
import { playBase64Audio } from '@/lib/audio';
import { cn } from '@/lib/cn';
import { formatTimecode } from '@/lib/japanese';
import { sessionService } from '@/services/sessionService';
import { translateService } from '@/services/translateService';
import { voiceService } from '@/services/voiceService';
import { useWorkspaceStore } from '@/store/useWorkspaceStore';
import type { SessionRecord, TranscriptLine, TranscriptSearchResponse } from '@/types/api';

export function LiveSessionPage() {
  const { sessionId } = useParams<{ sessionId: string }>();
  const queryClient = useQueryClient();
  const { autoSpeak, showFurigana, showRomaji, highQualityTts } = useWorkspaceStore();

  const [inputText, setInputText] = useState('');
  const [speakerRole, setSpeakerRole] = useState<'them' | 'me'>('them');
  const [micMode, setMicMode] = useState<'room' | 'interpret'>('interpret');
  const [fixTargetLine, setFixTargetLine] = useState<TranscriptLine | null>(null);
  const [shareOpen, setShareOpen] = useState(false);
  const [isGeneratingNotes, setIsGeneratingNotes] = useState(false);
  const [isSpeakingTts, setIsSpeakingTts] = useState(false);

  const [searchQuery, setSearchQuery] = useState('');
  const [searchResult, setSearchResult] = useState<TranscriptSearchResponse | null>(null);
  const [highlightedLineId, setHighlightedLineId] = useState<string | null>(null);
  const [editingTitle, setEditingTitle] = useState(false);
  const [titleDraft, setTitleDraft] = useState('');

  const feedEndRef = useRef<HTMLDivElement | null>(null);
  const partialTimerRef = useRef<number | null>(null);
  const audioFileRef = useRef<HTMLInputElement | null>(null);

  const { data: session, isLoading } = useQuery({
    queryKey: ['session', sessionId],
    queryFn: () => sessionService.getSession(sessionId!),
    enabled: Boolean(sessionId),
  });

  const { data: voicesData } = useQuery({
    queryKey: ['voices', 'session'],
    queryFn: () => voiceService.listVoices({ includeCatalog: false }),
    staleTime: 60000,
  });

  const socket = useSessionSocket({
    sessionId,
    autoPlayTts: autoSpeak,
    onLineAdded: (line) => {
      queryClient.setQueryData<SessionRecord>(['session', sessionId], (old) => {
        if (!old) return old;
        if (old.lines.some((l) => l.id === line.id)) return old;
        return { ...old, lines: [...old.lines, line] };
      });
    },
    onFixesApplied: (updatedLines) => {
      queryClient.setQueryData<SessionRecord>(['session', sessionId], (old) => {
        if (!old) return old;
        const map = new Map(updatedLines.map((u) => [u.id, u]));
        return {
          ...old,
          lines: old.lines.map((l) => map.get(l.id) || l),
        };
      });
    },
    onFixesUndone: () => {
      queryClient.invalidateQueries({ queryKey: ['session', sessionId] });
    },
    onNotesUpdated: (notes) => {
      setIsGeneratingNotes(false);
      queryClient.setQueryData<SessionRecord>(['session', sessionId], (old) =>
        old ? { ...old, notes } : old,
      );
    },
    onSessionUpdated: () => {
      queryClient.invalidateQueries({ queryKey: ['session', sessionId] });
    },
    onSessionEnded: () => {
      queryClient.invalidateQueries({ queryKey: ['session', sessionId] });
    },
  });

  // Continuous PCM16 chunk streaming when micMode === 'room'
  const recorder = useAudioRecorder({
    chunkIntervalMs: 3400,
    onPcmChunk:
      micMode === 'room'
        ? (pcm16) => {
            socket.sendBinaryPcmChunk(pcm16);
          }
        : undefined,
  });

  useEffect(() => {
    feedEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [session?.lines.length, socket.partialSubtitle]);

  const handleToggleMic = async () => {
    if (!session) return;
    if (recorder.isRecording) {
      const captured = await recorder.stopRecording();
      if (micMode === 'interpret' && captured?.pcm16Buffer) {
        const sent = socket.sendHoldToTalk({
          pcm16Buffer: captured.pcm16Buffer,
          sourceLang: session.sourceLang,
          targetLang: session.targetLang,
          voice: session.ttsVoice,
          highQualityTts,
        });
        if (!sent) {
          await sessionService.uploadSessionAudio(session.id, captured.wavBlob, 'me');
          queryClient.invalidateQueries({ queryKey: ['session', sessionId] });
        }
      }
    } else {
      const ok = await recorder.startRecording();
      if (!ok) toast.error('Microphone access is required');
    }
  };

  const handleInputChange = (val: string) => {
    setInputText(val);
    if (partialTimerRef.current) window.clearTimeout(partialTimerRef.current);
    if (!val.trim()) {
      socket.clearPartialSubtitle();
      return;
    }
    partialTimerRef.current = window.setTimeout(() => {
      socket.sendPartialText(val, speakerRole);
    }, 240);
  };

  const handleSendUtterance = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!session || !inputText.trim()) return;
    const text = inputText.trim();
    setInputText('');
    socket.clearPartialSubtitle();

    if (speakerRole === 'me') {
      // Hold-to-talk simultaneous interpreting (translates + speaks neural TTS)
      if (socket.connected) {
        socket.sendHoldToTalk({
          text,
          sourceLang: session.sourceLang,
          targetLang: session.targetLang,
          voice: session.ttsVoice,
          highQualityTts,
        });
      } else {
        const res = await translateService.speakInterpret({
          text,
          sessionId: session.id,
          sourceLang: session.sourceLang,
          targetLang: session.targetLang,
          voice: session.ttsVoice,
          highQualityTts,
          japaneseOptions: session.japaneseOptions,
          synthesizeAudio: autoSpeak,
        });
        queryClient.invalidateQueries({ queryKey: ['session', sessionId] });
        if (autoSpeak && res.tts?.audioBase64) {
          setIsSpeakingTts(true);
          await playBase64Audio(res.tts.audioBase64, res.tts.mimeType).catch(() => undefined);
          setIsSpeakingTts(false);
        }
      }
    } else {
      if (!socket.sendFinalText(text, 'them')) {
        await sessionService.addUtterance(session.id, { text, speaker: 'them' });
        queryClient.invalidateQueries({ queryKey: ['session', sessionId] });
      }
    }
  };

  const handleSpeakLine = async (line: TranscriptLine) => {
    const textToSpeak = line.dst || line.shown;
    const lang = line.dst ? line.dstLang : line.srcLang;
    setIsSpeakingTts(true);
    try {
      const prev = await voiceService.previewVoice({
        voice: session?.ttsVoice || 'Kore',
        language: lang || 'ja',
        text: textToSpeak,
      });
      if (prev.audioBase64) {
        await playBase64Audio(prev.audioBase64, prev.mimeType);
      }
    } catch {
      toast.error('Playback failed');
    } finally {
      setIsSpeakingTts(false);
    }
  };

  const handleRunSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!session || !searchQuery.trim()) {
      setSearchResult(null);
      return;
    }
    try {
      const res = await sessionService.searchTranscript(session.id, searchQuery.trim());
      setSearchResult(res);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Search failed');
    }
  };

  const handleGenerateNotes = async (finalNotes: boolean) => {
    if (!session) return;
    setIsGeneratingNotes(true);
    try {
      const saved = await sessionService.generateNotes(session.id, {
        language: session.notesLang || 'en',
        final: finalNotes,
      });
      queryClient.setQueryData<SessionRecord>(['session', sessionId], (old) =>
        old ? { ...old, notes: saved } : old,
      );
      toast.success(finalNotes ? 'Final meeting notes ready' : 'Live notes updated');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Could not generate notes');
    } finally {
      setIsGeneratingNotes(false);
    }
  };

  if (isLoading || !session) {
    return (
      <div className="bento-card rounded-3xl p-12 text-center text-sm text-slate-500">
        Connecting to bilingual session…
      </div>
    );
  }

  return (
    <div className="space-y-4 pb-6">
      {/* Session Header Bento Bar */}
      <div className="bento-card rounded-3xl px-5 py-3.5 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <Link
            to="/sessions"
            className="rounded-full p-2 hover:bg-slate-100 dark:hover:bg-slate-800 transition"
          >
            <ArrowLeft className="h-4 w-4" />
          </Link>

          <div>
            {editingTitle ? (
              <form
                onSubmit={async (e) => {
                  e.preventDefault();
                  if (titleDraft.trim()) {
                    await sessionService.updateSession(session.id, { title: titleDraft.trim() });
                    queryClient.invalidateQueries({ queryKey: ['session', sessionId] });
                  }
                  setEditingTitle(false);
                }}
                className="flex items-center gap-1.5"
              >
                <input
                  value={titleDraft}
                  onChange={(e) => setTitleDraft(e.target.value)}
                  className="rounded-lg border border-indigo-400 bg-transparent px-2 py-0.5 text-sm font-bold focus:outline-none"
                  autoFocus
                />
                <button type="submit" className="text-emerald-600 cursor-pointer">
                  <Check className="h-4 w-4" />
                </button>
              </form>
            ) : (
              <div className="flex items-center gap-2">
                <h1 className="text-base font-bold font-jp">{session.title}</h1>
                <button
                  type="button"
                  onClick={() => {
                    setTitleDraft(session.title);
                    setEditingTitle(true);
                  }}
                  className="text-slate-400 hover:text-slate-600 cursor-pointer"
                >
                  <Edit3 className="h-3.5 w-3.5" />
                </button>
              </div>
            )}

            <div className="flex items-center gap-2 text-[11px] text-slate-500">
              <span
                className={cn(
                  'inline-flex items-center gap-1 font-medium',
                  socket.connected ? 'text-emerald-600 dark:text-emerald-400' : 'text-amber-500',
                )}
              >
                <span className="h-1.5 w-1.5 rounded-full bg-current" />
                {socket.connected ? 'Live WS' : 'Reconnecting'}
              </span>
              <span>· {session.lines.length} utterances</span>
              {socket.lastLatencyMs && <span>· {Math.round(socket.lastLatencyMs)}ms</span>}
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <RegisterSelector
            compact
            value={session.japaneseOptions.register_style}
            onChange={(reg) => {
              const nextOpts = { ...session.japaneseOptions, register_style: reg };
              if (!socket.sendSessionConfig({ japaneseOptions: nextOpts })) {
                sessionService.updateSession(session.id, { japaneseOptions: nextOpts });
              }
            }}
          />

          <select
            value={session.ttsVoice}
            onChange={(e) => {
              const v = e.target.value;
              if (!socket.sendSessionConfig({ ttsVoice: v })) {
                sessionService.updateSession(session.id, { ttsVoice: v });
              }
            }}
            className="rounded-full px-3 py-1.5 text-xs font-semibold glass-pill bg-transparent cursor-pointer"
          >
            {(voicesData?.featuredVoices || [{ id: 'Kore', displayName: 'Kore' }]).map((v) => (
              <option key={v.id} value={v.id} className="bg-white dark:bg-slate-900">
                Voice: {v.displayName}
              </option>
            ))}
          </select>

          <button
            type="button"
            onClick={async () => {
              await sessionService.undoFix(session.id);
              queryClient.invalidateQueries({ queryKey: ['session', sessionId] });
              toast.message('Undid last ASR correction');
            }}
            className="inline-flex items-center gap-1 rounded-full px-3 py-1.5 text-xs font-semibold glass-pill hover:border-indigo-400 transition cursor-pointer"
            title="Undo last ASR fix"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Undo Fix
          </button>

          <button
            type="button"
            onClick={() => setShareOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-full bg-slate-900 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-indigo-600 dark:bg-white dark:text-slate-950 transition cursor-pointer"
          >
            <Share2 className="h-3.5 w-3.5" />
            Export / Share
          </button>

          {!session.endedAt && (
            <button
              type="button"
              onClick={async () => {
                await sessionService.endSession(session.id, true);
                queryClient.invalidateQueries({ queryKey: ['session', sessionId] });
                toast.success('Session ended & final AI notes generated');
              }}
              className="inline-flex items-center gap-1 rounded-full px-3 py-1.5 text-xs font-semibold text-rose-600 bg-rose-500/10 hover:bg-rose-500/20 transition cursor-pointer"
            >
              <StopCircle className="h-3.5 w-3.5" />
              End
            </button>
          )}
        </div>
      </div>

      {/* Main Split Bento Workspace: Left 8 cols Bilingual Feed + Voice Bar | Right 4 cols AI Notes */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
        {/* LEFT BENTO COLUMN: Kana/Romaji Search + Dual EN/JP Transcript + Voice Trigger */}
        <div className="lg:col-span-8 space-y-4">
          {/* Kana / Romaji / Homophone Search Bar */}
          <form onSubmit={handleRunSearch} className="bento-card rounded-2xl px-4 py-2.5 flex items-center gap-2">
            <Search className="h-4 w-4 text-slate-400 shrink-0" />
            <input
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search transcript by English, Kanji, Kana, Romaji, or ASR homophone…"
              className="flex-1 bg-transparent text-xs font-jp focus:outline-none"
            />
            {searchResult && (
              <button
                type="button"
                onClick={() => {
                  setSearchQuery('');
                  setSearchResult(null);
                }}
                className="text-slate-400 hover:text-slate-600 cursor-pointer"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </form>

          {searchResult && (
            <div className="bento-card rounded-2xl p-3.5 space-y-2">
              <div className="flex items-center justify-between text-xs">
                <span className="font-semibold">
                  {searchResult.count} match{searchResult.count === 1 ? '' : 'es'} for “{searchResult.query}”
                </span>
                {searchResult.expandedTerms.length > 1 && (
                  <span className="text-[11px] text-slate-400 font-jp">
                    Variants: {searchResult.expandedTerms.slice(0, 4).join(', ')}
                  </span>
                )}
              </div>
              <div className="max-h-36 overflow-y-auto space-y-1">
                {searchResult.matches.map((m) => (
                  <button
                    key={m.lineId}
                    type="button"
                    onClick={() => {
                      setHighlightedLineId(m.lineId);
                      document.getElementById(`line-${m.lineId}`)?.scrollIntoView({ behavior: 'smooth', block: 'center' });
                    }}
                    className="w-full flex items-center justify-between rounded-xl px-3 py-1.5 text-left text-xs hover:bg-indigo-500/10 transition cursor-pointer"
                  >
                    <span className="truncate font-jp">{m.shown}</span>
                    <span className="font-mono-code text-[10px] text-slate-400 ml-2 shrink-0">
                      {formatTimecode(m.t)}
                    </span>
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Bilingual Dual-Column Stream Bento Card */}
          <div className="bento-card rounded-3xl p-4 sm:p-5 h-[440px] overflow-y-auto space-y-3">
            {session.lines.length === 0 && !socket.partialSubtitle ? (
              <div className="flex h-full flex-col items-center justify-center text-center text-slate-400">
                <Mic className="h-8 w-8 mb-2 opacity-40" />
                <p className="text-sm font-medium text-slate-600 dark:text-slate-300">
                  Ready for English & Japanese speech
                </p>
                <p className="mt-1 max-w-sm text-xs">
                  Tap the Aurora voice trigger below to interpret your speech with neural TTS, or stream continuous meeting audio.
                </p>
              </div>
            ) : (
              session.lines.map((line) => {
                const isJaSrc = line.srcLang.toLowerCase().startsWith('ja');
                const englishSide = isJaSrc ? line.dst || '…' : line.shown;
                const japaneseSide = isJaSrc ? line.shown : line.dst || '…';

                return (
                  <div
                    id={`line-${line.id}`}
                    key={line.id}
                    className={cn(
                      'rounded-2xl border p-3.5 transition-all',
                      highlightedLineId === line.id
                        ? 'border-indigo-500 bg-indigo-500/5'
                        : line.speaker === 'me'
                          ? 'border-indigo-200/70 dark:border-indigo-800/40 bg-indigo-50/35 dark:bg-indigo-950/20'
                          : 'border-slate-200/80 dark:border-white/8 bg-white/70 dark:bg-slate-900/45',
                    )}
                  >
                    <div className="flex items-center justify-between gap-2 mb-2 text-[11px]">
                      <div className="flex items-center gap-2">
                        <span
                          className={cn(
                            'rounded-full px-2 py-0.5 font-semibold',
                            line.speaker === 'me'
                              ? 'bg-indigo-600 text-white'
                              : 'bg-slate-200 text-slate-700 dark:bg-slate-800 dark:text-slate-200',
                          )}
                        >
                          {line.speaker === 'me' ? 'You (Interpreted)' : 'Counterpart'}
                        </span>
                        <span className="font-mono-code text-slate-400">
                          {formatTimecode(line.t)}
                        </span>
                        <span className="text-slate-400 uppercase">
                          {line.srcLang} → {line.dstLang}
                        </span>
                      </div>

                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => handleSpeakLine(line)}
                          className="rounded-lg p-1 text-slate-400 hover:text-indigo-600 cursor-pointer"
                          title="Play synthesized voice"
                        >
                          <Volume2 className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setFixTargetLine(line)}
                          className="rounded-lg p-1 text-slate-400 hover:text-indigo-600 cursor-pointer"
                          title="Fix misheard ASR term"
                        >
                          <Wand2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>

                    {/* Dual-Card Side-by-Side EN | JP inside each Utterance */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400 mb-0.5">
                          English
                        </div>
                        <p className="text-sm text-slate-900 dark:text-slate-100 leading-relaxed">
                          {englishSide}
                        </p>
                      </div>

                      <div className="sm:border-l sm:border-slate-200/70 sm:dark:border-white/8 sm:pl-3">
                        <div className="text-[10px] font-bold uppercase tracking-wider text-indigo-500 mb-0.5">
                          日本語
                        </div>
                        <p className="text-sm font-jp text-slate-900 dark:text-slate-100 leading-relaxed">
                          <FuriganaText
                            text={japaneseSide}
                            furigana={line.jaMeta?.furigana}
                            showFurigana={showFurigana}
                          />
                        </p>
                        {showRomaji && line.jaMeta?.romaji && (
                          <p className="mt-0.5 text-[11px] font-mono-code text-slate-400">
                            {line.jaMeta.romaji}
                          </p>
                        )}
                      </div>
                    </div>

                    {/* Suggested ASR Fix Chips (`ask: true`) */}
                    {line.fixes?.some((f) => f.ask) && (
                      <div className="mt-2 flex flex-wrap items-center gap-1.5 pt-2 border-t border-slate-200/60 dark:border-white/6">
                        <span className="text-[10px] font-semibold text-amber-600">Suggested ASR Fix:</span>
                        {line.fixes
                          .filter((f) => f.ask)
                          .map((f, idx) => (
                            <button
                              key={idx}
                              type="button"
                              onClick={async () => {
                                await sessionService.applyFix(session.id, {
                                  lineId: line.id,
                                  from: f.from,
                                  to: f.to,
                                  action: 'confirm',
                                  applyAll: true,
                                  retranslate: true,
                                });
                                queryClient.invalidateQueries({ queryKey: ['session', sessionId] });
                              }}
                              className="rounded-full bg-amber-500/15 text-amber-700 dark:text-amber-300 px-2.5 py-0.5 text-[11px] font-jp cursor-pointer hover:bg-amber-500/25"
                            >
                              {f.from} → <strong>{f.to}</strong> ✓
                            </button>
                          ))}
                      </div>
                    )}
                  </div>
                );
              })
            )}

            {/* Live Streaming Interim Subtitle Preview */}
            {socket.partialSubtitle && (
              <div className="rounded-2xl border border-dashed border-indigo-400/60 bg-indigo-500/5 p-3.5 animate-pulse">
                <div className="text-[10px] font-bold uppercase text-indigo-500 mb-1">
                  Live Interim Subtitle…
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                  <p>{socket.partialSubtitle.shownText}</p>
                  <p className="font-jp text-indigo-600 dark:text-indigo-300">
                    {socket.partialSubtitle.translatedText}
                  </p>
                </div>
              </div>
            )}
            <div ref={feedEndRef} />
          </div>

          {/* Live Aurora Voice Pod + Text Composer Bento Card */}
          <div className="bento-card rounded-3xl p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              {/* Mic Mode Switcher */}
              <div className="inline-flex rounded-full p-0.5 glass-pill text-xs">
                <button
                  type="button"
                  onClick={() => setMicMode('interpret')}
                  className={cn(
                    'rounded-full px-3 py-1 font-semibold transition cursor-pointer',
                    micMode === 'interpret'
                      ? 'bg-slate-900 text-white dark:bg-white dark:text-slate-950'
                      : 'text-slate-500',
                  )}
                >
                  Hold/Tap Interpret (Speak TTS)
                </button>
                <button
                  type="button"
                  onClick={() => setMicMode('room')}
                  className={cn(
                    'rounded-full px-3 py-1 font-semibold transition cursor-pointer',
                    micMode === 'room'
                      ? 'bg-slate-900 text-white dark:bg-white dark:text-slate-950'
                      : 'text-slate-500',
                  )}
                >
                  Continuous Room Subtitles
                </button>
              </div>

              <div className="flex items-center gap-2">
                <input
                  ref={audioFileRef}
                  type="file"
                  accept="audio/*,.wav,.mp3,.webm,.ogg"
                  className="hidden"
                  onChange={async (e) => {
                    const f = e.target.files?.[0];
                    if (!f) return;
                    e.target.value = '';
                    toast.promise(
                      sessionService.uploadSessionAudio(session.id, f, speakerRole, f.name).then(() => {
                        queryClient.invalidateQueries({ queryKey: ['session', sessionId] });
                      }),
                      {
                        loading: 'Transcribing & translating audio…',
                        success: 'Audio utterance added',
                        error: 'Audio upload failed',
                      },
                    );
                  }}
                />
                <button
                  type="button"
                  onClick={() => audioFileRef.current?.click()}
                  className="inline-flex items-center gap-1 rounded-full px-3 py-1 text-xs font-medium glass-pill cursor-pointer"
                >
                  <Upload className="h-3.5 w-3.5" />
                  Audio File
                </button>
              </div>
            </div>

            {/* Centered Mic + Live Aurora Wave Strip */}
            <div className="relative flex items-center justify-center">
              <AuroraWaveVisualizer
                active={recorder.isRecording}
                speaking={isSpeakingTts}
                audioLevel={recorder.audioLevel}
                spectrum={recorder.spectrum}
                height={64}
              />
              <button
                type="button"
                onClick={handleToggleMic}
                className={cn(
                  'absolute flex h-14 w-14 items-center justify-center rounded-full shadow-lg transition-all cursor-pointer',
                  recorder.isRecording
                    ? 'bg-rose-600 text-white scale-105 shadow-rose-500/35'
                    : 'bg-slate-900 text-white hover:bg-indigo-600 dark:bg-white dark:text-slate-950',
                )}
              >
                {recorder.isRecording ? <Radio className="h-6 w-6 animate-pulse" /> : <Mic className="h-6 w-6" />}
              </button>
            </div>

            {/* Quick Text Utterance Input */}
            <form onSubmit={handleSendUtterance} className="flex items-center gap-2">
              <select
                value={speakerRole}
                onChange={(e) => setSpeakerRole(e.target.value as 'them' | 'me')}
                className="rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-2.5 py-2 text-xs font-semibold"
              >
                <option value="them">Counterpart</option>
                <option value="me">Me (+ Speak TTS)</option>
              </select>

              <input
                type="text"
                value={inputText}
                onChange={(e) => handleInputChange(e.target.value)}
                placeholder="Type English or 日本語 for live streaming subtitle…"
                className="flex-1 rounded-xl border border-slate-200 dark:border-slate-700 bg-white/80 dark:bg-slate-900/70 px-3.5 py-2 text-sm font-jp focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />

              <button
                type="submit"
                disabled={!inputText.trim()}
                className="inline-flex items-center gap-1.5 rounded-xl bg-slate-900 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-600 dark:bg-white dark:text-slate-950 transition cursor-pointer disabled:opacity-40"
              >
                <Send className="h-3.5 w-3.5" />
                Send
              </button>
            </form>
          </div>
        </div>

        {/* RIGHT BENTO COLUMN: Structured AI Meeting Notes & Fishbone Diagrams */}
        <div className="lg:col-span-4 bento-card rounded-3xl p-5 min-h-[620px]">
          <NotesPanel
            notes={session.notes}
            voiceGuesses={session.voiceGuesses}
            isGenerating={isGeneratingNotes}
            onGenerate={handleGenerateNotes}
            onJumpToTime={(sec) => {
              const target = session.lines.find((l) => l.t >= sec);
              if (target) {
                setHighlightedLineId(target.id);
                document.getElementById(`line-${target.id}`)?.scrollIntoView({ behavior: 'smooth', block: 'center' });
              }
            }}
          />
        </div>
      </div>

      <FixModal
        line={fixTargetLine}
        onClose={() => setFixTargetLine(null)}
        onSubmit={async (params) => {
          await sessionService.applyFix(session.id, {
            ...params,
            action: 'apply',
          });
          queryClient.invalidateQueries({ queryKey: ['session', sessionId] });
          toast.success('ASR correction applied & learned into Glossary');
        }}
      />

      <ShareExportModal
        sessionId={session.id}
        sessionTitle={session.title}
        hasNotes={Boolean(session.notes)}
        open={shareOpen}
        onClose={() => setShareOpen(false)}
      />
    </div>
  );
}
