import { apiFetch } from '@/lib/http';
import type {
  AICheckResponse,
  HealthResponse,
  LanguagesCatalogResponse,
} from '@/types/api';

export const healthService = {
  getHealth: () => apiFetch<HealthResponse>('/api/v1/health'),
  getAiCheck: () => apiFetch<AICheckResponse>('/api/v1/health/ai-check'),
  getLanguages: () => apiFetch<LanguagesCatalogResponse>('/api/v1/languages'),
};
