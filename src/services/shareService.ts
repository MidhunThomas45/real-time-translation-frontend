import { apiFetch } from '@/lib/http';
import type {
  ShareCreateRequest,
  ShareCreatedResponse,
  ShareReadResponse,
} from '@/types/api';

export const shareService = {
  createShare: (sessionId: string, payload: ShareCreateRequest) =>
    apiFetch<ShareCreatedResponse>(
      `/api/v1/sessions/${encodeURIComponent(sessionId)}/shares`,
      {
        method: 'POST',
        body: JSON.stringify(payload),
      },
    ),

  readShare: (shareId: string) =>
    apiFetch<ShareReadResponse>(`/api/v1/shares/${encodeURIComponent(shareId)}`),

  unlockShare: (shareId: string, password: string) =>
    apiFetch<ShareReadResponse>(`/api/v1/shares/${encodeURIComponent(shareId)}/unlock`, {
      method: 'POST',
      body: JSON.stringify({ password }),
    }),

  revokeShare: (shareId: string, manageToken: string) =>
    apiFetch<{ id: string; status: string }>(
      `/api/v1/shares/${encodeURIComponent(shareId)}`,
      {
        method: 'DELETE',
        headers: {
          'X-Manage-Token': manageToken,
        },
      },
    ),
};
