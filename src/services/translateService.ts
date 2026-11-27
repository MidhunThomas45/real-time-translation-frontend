import { apiFetch, streamSsePost } from '@/lib/http';
import type {
  AudioTranslateResponse,
  BatchTranslateItem,
  BatchTranslateResponse,
  JapaneseOptions,
  SpeakInterpretRequest,
  SpeakInterpretResponse,
  TranslateTextRequest,
  TranslateTextResponse,
} from '@/types/api';

export const translateService = {
  translateText: (payload: TranslateTextRequest) =>
    apiFetch<TranslateTextResponse>('/api/v1/translate', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  streamTranslateText: (
    payload: TranslateTextRequest,
    onEvent: (ev: Record<string, unknown>) => void,
    signal?: AbortSignal,
  ) => streamSsePost('/api/v1/translate/stream', payload, onEvent, signal),

  batchTranslate: (params: {
    items: BatchTranslateItem[];
    targetLang: string;
    sessionId?: string | null;
    japaneseOptions?: JapaneseOptions;
  }) =>
    apiFetch<BatchTranslateResponse>('/api/v1/translate/batch', {
      method: 'POST',
      body: JSON.stringify(params),
    }),

  translateAudio: (params: {
    file: Blob | File;
    filename?: string;
    sourceLang?: string;
    targetLang?: string;
    sessionId?: string | null;
    speaker?: string;
    sampleRate?: number;
    registerStyle?: string;
    synthesizeTts?: boolean;
    voice?: string;
    voiceStyle?: string;
  }) => {
    const form = new FormData();
    form.append('file', params.file, params.filename || 'utterance.wav');
    form.append('sourceLang', params.sourceLang || 'auto');
    form.append('targetLang', params.targetLang || 'ja');
    if (params.sessionId) form.append('sessionId', params.sessionId);
    form.append('speaker', params.speaker || 'them');
    form.append('sampleRate', String(params.sampleRate || 16000));
    form.append('registerStyle', params.registerStyle || 'polite');
    form.append('synthesizeTts', String(Boolean(params.synthesizeTts)));
    if (params.voice) form.append('voice', params.voice);
    if (params.voiceStyle) form.append('voiceStyle', params.voiceStyle);

    return apiFetch<AudioTranslateResponse>('/api/v1/translate/audio', {
      method: 'POST',
      body: form,
    });
  },

  speakInterpret: (payload: SpeakInterpretRequest) =>
    apiFetch<SpeakInterpretResponse>('/api/v1/translate/speak', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
};
