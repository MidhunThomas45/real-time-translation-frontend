import { apiFetch } from '@/lib/http';
import type { GlossaryCreateRequest, GlossaryEntry } from '@/types/api';

export const glossaryService = {
  listEntries: (sessionId?: string | null, includeGlobal = true) => {
    const qs = new URLSearchParams();
    if (sessionId) qs.set('sessionId', sessionId);
    qs.set('includeGlobal', String(includeGlobal));
    return apiFetch<GlossaryEntry[]>(`/api/v1/glossary?${qs.toString()}`);
  },

  createEntry: (payload: GlossaryCreateRequest) =>
    apiFetch<GlossaryEntry>('/api/v1/glossary', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  deleteEntry: (glossaryId: string) =>
    apiFetch<{ deleted: boolean; id: string }>(
      `/api/v1/glossary/${encodeURIComponent(glossaryId)}`,
      { method: 'DELETE' },
    ),
};
