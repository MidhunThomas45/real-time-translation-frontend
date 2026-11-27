import { useCallback, useEffect, useRef, useState } from 'react';
import { arrayBufferToBase64 } from '@/lib/audio';
import { buildWsUrl } from '@/lib/config';
import type {
  AudioTranslateResponse,
  JapaneseOptions,
  TranslateTextResponse,
} from '@/types/api';

interface UseTranslateSocketOptions {
  enabled?: boolean;
  onResult?: (res: TranslateTextResponse) => void;
  onAudioResult?: (res: AudioTranslateResponse) => void;
}

export function useTranslateSocket({
  enabled = true,
  onResult,
  onAudioResult,
}: UseTranslateSocketOptions = {}) {
  const [connected, setConnected] = useState(false);
  const wsRef = useRef<WebSocket | null>(null);
  const reconnectTimerRef = useRef<number | null>(null);
  const callbacksRef = useRef({ onResult, onAudioResult });
  callbacksRef.current = { onResult, onAudioResult };

  useEffect(() => {
    if (!enabled) return;
    let disposed = false;

    const connect = () => {
      if (disposed) return;
      const ws = new WebSocket(buildWsUrl('/ws/translate'));
      ws.binaryType = 'arraybuffer';
      wsRef.current = ws;

      ws.onopen = () => {
        if (!disposed) setConnected(true);
      };

      ws.onmessage = (ev) => {
        if (typeof ev.data !== 'string') return;
        try {
          const msg = JSON.parse(ev.data);
          if (msg.type === 'partial_subtitle' || msg.type === 'final_subtitle') {
            callbacksRef.current.onResult?.(msg as TranslateTextResponse);
          } else if (msg.type === 'audio_translation') {
            callbacksRef.current.onAudioResult?.(msg as AudioTranslateResponse);
          }
        } catch {
          // ignore
        }
      };

      ws.onclose = () => {
        setConnected(false);
        wsRef.current = null;
        if (!disposed) {
          reconnectTimerRef.current = window.setTimeout(connect, 2500);
        }
      };

      ws.onerror = () => ws.close();
    };

    connect();
    return () => {
      disposed = true;
      if (reconnectTimerRef.current) window.clearTimeout(reconnectTimerRef.current);
      wsRef.current?.close();
      wsRef.current = null;
    };
  }, [enabled]);

  const sendConfig = useCallback(
    (sourceLang: string, targetLang: string, japaneseOptions: JapaneseOptions) => {
      if (wsRef.current?.readyState === WebSocket.OPEN) {
        wsRef.current.send(
          JSON.stringify({ type: 'config', sourceLang, targetLang, japaneseOptions }),
        );
      }
    },
    [],
  );

  const sendText = useCallback(
    (
      text: string,
      partial: boolean,
      sourceLang: string,
      targetLang: string,
    ): boolean => {
      if (wsRef.current?.readyState === WebSocket.OPEN) {
        wsRef.current.send(
          JSON.stringify({
            type: partial ? 'partial_text' : 'final_text',
            text,
            sourceLang,
            targetLang,
          }),
        );
        return true;
      }
      return false;
    },
    [],
  );

  const sendPcmAudio = useCallback(
    (pcm16Buffer: ArrayBuffer, sourceLang: string, targetLang: string): boolean => {
      if (wsRef.current?.readyState === WebSocket.OPEN) {
        wsRef.current.send(
          JSON.stringify({
            type: 'audio_chunk',
            audioBase64: arrayBufferToBase64(pcm16Buffer),
            mimeType: 'audio/pcm',
            sampleRate: 16000,
            sourceLang,
            targetLang,
          }),
        );
        return true;
      }
      return false;
    },
    [],
  );

  return {
    connected,
    sendConfig,
    sendText,
    sendPcmAudio,
  };
}
