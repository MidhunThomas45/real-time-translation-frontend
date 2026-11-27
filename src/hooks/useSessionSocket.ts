import { useCallback, useEffect, useRef, useState } from 'react';
import { arrayBufferToBase64, playBase64Audio } from '@/lib/audio';
import { buildWsUrl } from '@/lib/config';
import type {
  JapaneseOptions,
  MeetingNotes,
  TranscriptLine,
  TranslateTextResponse,
  TtsSynthesisPayload,
} from '@/types/api';

export interface PartialSubtitleState extends TranslateTextResponse {
  speaker: string;
}

interface UseSessionSocketOptions {
  sessionId?: string;
  autoPlayTts?: boolean;
  onLineAdded?: (line: TranscriptLine, latencyMs?: number) => void;
  onFixesApplied?: (lines: TranscriptLine[]) => void;
  onFixesUndone?: () => void;
  onNotesUpdated?: (notes: MeetingNotes) => void;
  onSessionUpdated?: (patch: Record<string, unknown>) => void;
  onSessionEnded?: () => void;
  onInterpretedSpeech?: (line: TranscriptLine | null, tts: TtsSynthesisPayload | null) => void;
}

export function useSessionSocket({
  sessionId,
  autoPlayTts = true,
  onLineAdded,
  onFixesApplied,
  onFixesUndone,
  onNotesUpdated,
  onSessionUpdated,
  onSessionEnded,
  onInterpretedSpeech,
}: UseSessionSocketOptions) {
  const [connected, setConnected] = useState(false);
  const [subscribers, setSubscribers] = useState(1);
  const [partialSubtitle, setPartialSubtitle] = useState<PartialSubtitleState | null>(null);
  const [lastLatencyMs, setLastLatencyMs] = useState<number | null>(null);

  const wsRef = useRef<WebSocket | null>(null);
  const reconnectTimerRef = useRef<number | null>(null);
  const callbacksRef = useRef({
    autoPlayTts,
    onLineAdded,
    onFixesApplied,
    onFixesUndone,
    onNotesUpdated,
    onSessionUpdated,
    onSessionEnded,
    onInterpretedSpeech,
  });
  callbacksRef.current = {
    autoPlayTts,
    onLineAdded,
    onFixesApplied,
    onFixesUndone,
    onNotesUpdated,
    onSessionUpdated,
    onSessionEnded,
    onInterpretedSpeech,
  };

  useEffect(() => {
    if (!sessionId) return;
    let disposed = false;

    const connect = () => {
      if (disposed) return;
      const ws = new WebSocket(buildWsUrl(`/ws/sessions/${encodeURIComponent(sessionId)}`));
      ws.binaryType = 'arraybuffer';
      wsRef.current = ws;

      ws.onopen = () => {
        if (!disposed) setConnected(true);
      };

      ws.onmessage = (event) => {
        if (typeof event.data !== 'string') return;
        try {
          const msg = JSON.parse(event.data);
          const type = msg.type as string;

          if (type === 'session_joined') {
            setSubscribers(Number(msg.subscribers || 1));
          } else if (type === 'partial_subtitle') {
            setPartialSubtitle(msg as PartialSubtitleState);
            if (typeof msg.latencyMs === 'number') setLastLatencyMs(msg.latencyMs);
          } else if (type === 'line_added' && msg.line) {
            setPartialSubtitle(null);
            if (typeof msg.latencyMs === 'number') setLastLatencyMs(msg.latencyMs);
            callbacksRef.current.onLineAdded?.(msg.line as TranscriptLine, msg.latencyMs);
          } else if (type === 'interpreted_speech') {
            setPartialSubtitle(null);
            const line = (msg.line as TranscriptLine) || null;
            const tts = (msg.tts as TtsSynthesisPayload) || null;
            if (line) callbacksRef.current.onLineAdded?.(line);
            callbacksRef.current.onInterpretedSpeech?.(line, tts);
            if (callbacksRef.current.autoPlayTts && tts?.audioBase64) {
              playBase64Audio(tts.audioBase64, tts.mimeType).catch(() => undefined);
            }
          } else if (type === 'fixes_applied' && Array.isArray(msg.lines)) {
            callbacksRef.current.onFixesApplied?.(msg.lines as TranscriptLine[]);
          } else if (type === 'fixes_undone') {
            callbacksRef.current.onFixesUndone?.();
          } else if (type === 'notes_updated' && msg.notes) {
            callbacksRef.current.onNotesUpdated?.(msg.notes as MeetingNotes);
          } else if (type === 'session_updated') {
            callbacksRef.current.onSessionUpdated?.(msg);
          } else if (type === 'session_ended') {
            callbacksRef.current.onSessionEnded?.();
          }
        } catch {
          // Ignore malformed JSON frames
        }
      };

      ws.onclose = (ev) => {
        setConnected(false);
        wsRef.current = null;
        if (!disposed && ev.code !== 4404) {
          reconnectTimerRef.current = window.setTimeout(connect, 2200);
        }
      };

      ws.onerror = () => {
        ws.close();
      };
    };

    connect();

    const pingInterval = window.setInterval(() => {
      if (wsRef.current?.readyState === WebSocket.OPEN) {
        wsRef.current.send(JSON.stringify({ type: 'ping' }));
      }
    }, 25000);

    return () => {
      disposed = true;
      window.clearInterval(pingInterval);
      if (reconnectTimerRef.current) window.clearTimeout(reconnectTimerRef.current);
      wsRef.current?.close();
      wsRef.current = null;
    };
  }, [sessionId]);

  const sendJson = useCallback((payload: Record<string, unknown>): boolean => {
    if (wsRef.current?.readyState === WebSocket.OPEN) {
      wsRef.current.send(JSON.stringify(payload));
      return true;
    }
    return false;
  }, []);

  const sendPartialText = useCallback(
    (text: string, speaker: 'them' | 'me' = 'them', sourceLang?: string, targetLang?: string) =>
      sendJson({ type: 'partial_text', text, speaker, sourceLang, targetLang }),
    [sendJson],
  );

  const sendFinalText = useCallback(
    (text: string, speaker: 'them' | 'me' = 'them', sourceLang?: string, targetLang?: string) =>
      sendJson({ type: 'final_text', text, speaker, sourceLang, targetLang }),
    [sendJson],
  );

  const sendHoldToTalk = useCallback(
    (params: {
      text?: string;
      pcm16Buffer?: ArrayBuffer;
      sourceLang?: string;
      targetLang?: string;
      voice?: string;
      voiceStyle?: string;
      highQualityTts?: boolean;
    }) => {
      const payload: Record<string, unknown> = {
        type: 'hold_to_talk',
        sourceLang: params.sourceLang,
        targetLang: params.targetLang,
        voice: params.voice,
        voiceStyle: params.voiceStyle,
        highQualityTts: params.highQualityTts,
      };
      if (params.text) payload.text = params.text;
      if (params.pcm16Buffer) {
        payload.audioBase64 = arrayBufferToBase64(params.pcm16Buffer);
        payload.mimeType = 'audio/pcm';
        payload.sampleRate = 16000;
      }
      return sendJson(payload);
    },
    [sendJson],
  );

  const sendBinaryPcmChunk = useCallback((pcm16Buffer: ArrayBuffer): boolean => {
    if (wsRef.current?.readyState === WebSocket.OPEN) {
      wsRef.current.send(pcm16Buffer);
      return true;
    }
    return false;
  }, []);

  const sendSessionConfig = useCallback(
    (patch: {
      sourceLang?: string;
      targetLang?: string;
      ttsVoice?: string;
      ttsStyle?: string;
      japaneseOptions?: JapaneseOptions;
    }) => sendJson({ type: 'config', ...patch }),
    [sendJson],
  );

  const triggerNotesWs = useCallback(
    (language?: string, final = false) =>
      sendJson({ type: 'generate_notes', language, final }),
    [sendJson],
  );

  return {
    connected,
    subscribers,
    partialSubtitle,
    lastLatencyMs,
    clearPartialSubtitle: () => setPartialSubtitle(null),
    sendPartialText,
    sendFinalText,
    sendHoldToTalk,
    sendBinaryPcmChunk,
    sendSessionConfig,
    triggerNotesWs,
  };
}
