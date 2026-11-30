import { apiFetch } from '@/lib/http';
import type {
  AuthTokenResponse,
  LoginRequest,
  SignupRequest,
  UserPublic,
} from '@/types/api';

export const authService = {
  signup: (payload: SignupRequest) =>
    apiFetch<AuthTokenResponse>('/api/v1/auth/signup', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  login: (payload: LoginRequest) =>
    apiFetch<AuthTokenResponse>('/api/v1/auth/login', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  getMe: () => apiFetch<UserPublic>('/api/v1/auth/me'),

  updateMe: (patch: { username?: string; preferredLanguage?: string }) =>
    apiFetch<UserPublic>('/api/v1/auth/me', {
      method: 'PATCH',
      body: JSON.stringify(patch),
    }),
};
