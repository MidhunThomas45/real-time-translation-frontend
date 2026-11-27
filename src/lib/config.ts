const rawBackendUrl = (import.meta.env.VITE_BACKEND_URL as string | undefined)?.trim() || '';

export const BACKEND_URL = rawBackendUrl.replace(/\/+$/, '');

export function buildApiUrl(path: string): string {
  const normalized = path.startsWith('/') ? path : `/${path}`;
  return `${BACKEND_URL}${normalized}`;
}

export function buildWsUrl(path: string): string {
  const normalized = path.startsWith('/') ? path : `/${path}`;
  if (BACKEND_URL.startsWith('http')) {
    return `${BACKEND_URL.replace(/^http/, 'ws')}${normalized}`;
  }
  const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
  return `${protocol}//${window.location.host}${normalized}`;
}
