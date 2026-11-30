import { apiFetch } from '@/lib/http';
import type { MeetingCreatePayload, MeetingRoom } from '@/types/meeting';

export const meetingService = {
  createMeeting: (payload: MeetingCreatePayload) =>
    apiFetch<MeetingRoom>('/api/v1/meetings', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  listMeetings: (limit = 20) =>
    apiFetch<{ count: number; meetings: MeetingRoom[] }>(`/api/v1/meetings?limit=${limit}`),

  getMeeting: (roomCode: string) =>
    apiFetch<MeetingRoom>(`/api/v1/meetings/${encodeURIComponent(roomCode.trim().toLowerCase())}`),

  endMeeting: (roomCode: string) =>
    apiFetch<{ ended: boolean; roomCode: string; sessionId: string }>(
      `/api/v1/meetings/${encodeURIComponent(roomCode.trim().toLowerCase())}/end`,
      { method: 'POST' },
    ),
};

export function extractRoomCode(input: string): string {
  const clean = input.trim();
  if (!clean) return '';
  const match = clean.match(/\/meet\/([a-z0-9-]+)/i);
  if (match?.[1]) return match[1].toLowerCase();
  return clean.toLowerCase();
}
