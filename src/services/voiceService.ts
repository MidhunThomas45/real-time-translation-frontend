import { apiFetch } from '@/lib/http';
import type {
  VoiceDesignCreateRequest,
  VoiceDesignCreateResponse,
  VoicePreviewRequest,
  VoicePreviewResponse,
  VoicesListResponse,
} from '@/types/api';

export const voiceService = {
  listVoices: (params?: {
    language?: string;
    gender?: 'female' | 'male' | 'neutral';
    voiceType?: 'all' | 'prebuilt' | 'prompted' | 'replicated';
    includeCatalog?: boolean;
  }) => {
    const qs = new URLSearchParams();
    if (params?.language) qs.set('language', params.language);
    if (params?.gender) qs.set('gender', params.gender);
    if (params?.voiceType) qs.set('voiceType', params.voiceType);
    if (params?.includeCatalog !== undefined) {
      qs.set('includeCatalog', String(params.includeCatalog));
    }
    const query = qs.toString();
    return apiFetch<VoicesListResponse>(`/api/v1/voices${query ? `?${query}` : ''}`);
  },

  previewVoice: (payload: VoicePreviewRequest) =>
    apiFetch<VoicePreviewResponse>('/api/v1/voices/preview', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  designVoice: (payload: VoiceDesignCreateRequest) =>
    apiFetch<VoiceDesignCreateResponse>('/api/v1/voices/design', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  deleteVoice: (voiceId: string) =>
    apiFetch<{ deleted: boolean; id: string }>(
      `/api/v1/voices/${encodeURIComponent(voiceId)}`,
      { method: 'DELETE' },
    ),
};
