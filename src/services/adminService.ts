import { apiFetch } from '@/lib/http';
import type {
  AdminOverviewResponse,
  PlatformSettings,
  SessionSummary,
  TranslationLogEntry,
  UserPublic,
} from '@/types/api';
import type { MeetingRoom } from '@/types/meeting';

export const adminService = {
  getOverview: () => apiFetch<AdminOverviewResponse>('/api/v1/admin/overview'),

  listUsers: (search?: string) => {
    const qs = search?.trim() ? `?search=${encodeURIComponent(search.trim())}` : '';
    return apiFetch<UserPublic[]>(`/api/v1/admin/users${qs}`);
  },

  createUser: (payload: {
    username: string;
    email: string;
    password: string;
    preferredLanguage?: string;
    role: 'admin' | 'user';
  }) =>
    apiFetch<UserPublic>('/api/v1/admin/users', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  updateUser: (
    userId: string,
    patch: {
      username?: string;
      role?: 'admin' | 'user';
      isActive?: boolean;
      preferredLanguage?: string;
      newPassword?: string;
    },
  ) =>
    apiFetch<UserPublic>(`/api/v1/admin/users/${encodeURIComponent(userId)}`, {
      method: 'PATCH',
      body: JSON.stringify(patch),
    }),

  deleteUser: (userId: string) =>
    apiFetch<{ deleted: boolean; id: string }>(
      `/api/v1/admin/users/${encodeURIComponent(userId)}`,
      { method: 'DELETE' },
    ),

  listAllMeetings: () =>
    apiFetch<{ count: number; meetings: MeetingRoom[] }>('/api/v1/admin/meetings'),

  forceEndMeeting: (roomCode: string) =>
    apiFetch<{ ended: boolean; roomCode: string }>(
      `/api/v1/admin/meetings/${encodeURIComponent(roomCode)}/end`,
      { method: 'POST' },
    ),

  deleteMeeting: (roomCode: string) =>
    apiFetch<{ deleted: boolean; roomCode: string }>(
      `/api/v1/admin/meetings/${encodeURIComponent(roomCode)}`,
      { method: 'DELETE' },
    ),

  listAllSessions: () =>
    apiFetch<{ count: number; sessions: SessionSummary[] }>('/api/v1/admin/sessions'),

  deleteSession: (sessionId: string) =>
    apiFetch<{ deleted: boolean; id: string }>(
      `/api/v1/admin/sessions/${encodeURIComponent(sessionId)}`,
      { method: 'DELETE' },
    ),

  listLogs: (limit = 80) =>
    apiFetch<{ count: number; logs: TranslationLogEntry[] }>(`/api/v1/admin/logs?limit=${limit}`),

  clearLogs: () => apiFetch<{ cleared: number }>('/api/v1/admin/logs', { method: 'DELETE' }),

  getSettings: () => apiFetch<PlatformSettings>('/api/v1/admin/settings'),

  updateSettings: (payload: PlatformSettings) =>
    apiFetch<PlatformSettings>('/api/v1/admin/settings', {
      method: 'PATCH',
      body: JSON.stringify(payload),
    }),
};
