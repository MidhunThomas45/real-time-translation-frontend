import { apiFetch, downloadFileFromApi } from '@/lib/http';
import type {
  AddUtteranceRequest,
  ApplyFixRequest,
  ApplyFixResponse,
  ExportFormat,
  MeetingNotes,
  SessionCreateRequest,
  SessionRecord,
  SessionSummary,
  SessionUpdateRequest,
  TranscriptLine,
  TranscriptSearchResponse,
} from '@/types/api';

export const sessionService = {
  listSessions: (params?: { limit?: number; skip?: number; activeOnly?: boolean }) => {
    const qs = new URLSearchParams();
    if (params?.limit) qs.set('limit', String(params.limit));
    if (params?.skip) qs.set('skip', String(params.skip));
    if (params?.activeOnly) qs.set('activeOnly', 'true');
    const query = qs.toString();
    return apiFetch<{ count: number; sessions: SessionSummary[] }>(
      `/api/v1/sessions${query ? `?${query}` : ''}`,
    );
  },

  createSession: (payload: SessionCreateRequest) =>
    apiFetch<SessionRecord>('/api/v1/sessions', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  importSession: (file: File) => {
    const form = new FormData();
    form.append('file', file);
    return apiFetch<SessionRecord>('/api/v1/sessions/import', {
      method: 'POST',
      body: form,
    });
  },

  getSession: (sessionId: string) =>
    apiFetch<SessionRecord>(`/api/v1/sessions/${encodeURIComponent(sessionId)}`),

  updateSession: (sessionId: string, payload: SessionUpdateRequest) =>
    apiFetch<SessionRecord>(`/api/v1/sessions/${encodeURIComponent(sessionId)}`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    }),

  endSession: (sessionId: string, generateFinalNotes = true) =>
    apiFetch<SessionRecord>(
      `/api/v1/sessions/${encodeURIComponent(sessionId)}/end?generateFinalNotes=${generateFinalNotes}`,
      { method: 'POST' },
    ),

  deleteSession: (sessionId: string) =>
    apiFetch<{ deleted: boolean; id: string }>(
      `/api/v1/sessions/${encodeURIComponent(sessionId)}`,
      { method: 'DELETE' },
    ),

  addUtterance: (sessionId: string, payload: AddUtteranceRequest) =>
    apiFetch<TranscriptLine>(`/api/v1/sessions/${encodeURIComponent(sessionId)}/lines`, {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  uploadSessionAudio: (
    sessionId: string,
    file: Blob | File,
    speaker: 'them' | 'me' = 'them',
    filename = 'session-audio.wav',
  ) => {
    const form = new FormData();
    form.append('file', file, filename);
    form.append('speaker', speaker);
    form.append('sampleRate', '16000');
    return apiFetch<{
      isSilence: boolean;
      line: TranscriptLine | null;
      latencyMs: number;
    }>(`/api/v1/sessions/${encodeURIComponent(sessionId)}/audio`, {
      method: 'POST',
      body: form,
    });
  },

  applyFix: (sessionId: string, payload: ApplyFixRequest) =>
    apiFetch<ApplyFixResponse>(`/api/v1/sessions/${encodeURIComponent(sessionId)}/fixes`, {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  undoFix: (sessionId: string) =>
    apiFetch<SessionRecord>(`/api/v1/sessions/${encodeURIComponent(sessionId)}/fixes/undo`, {
      method: 'POST',
    }),

  searchTranscript: (sessionId: string, query: string) =>
    apiFetch<TranscriptSearchResponse>(
      `/api/v1/sessions/${encodeURIComponent(sessionId)}/search?q=${encodeURIComponent(query)}`,
    ),

  generateNotes: (sessionId: string, params: { language?: string; final?: boolean }) =>
    apiFetch<MeetingNotes>(`/api/v1/sessions/${encodeURIComponent(sessionId)}/notes`, {
      method: 'POST',
      body: JSON.stringify(params),
    }),

  exportSession: (sessionId: string, format: ExportFormat, bilingual = true) => {
    const ext = format === 'cicada' ? 'session.json' : format === 'markdown' ? 'md' : format;
    return downloadFileFromApi(
      `/api/v1/sessions/${encodeURIComponent(sessionId)}/export?format=${format}&bilingual=${bilingual}`,
      `${sessionId}.${ext}`,
    );
  },
};
