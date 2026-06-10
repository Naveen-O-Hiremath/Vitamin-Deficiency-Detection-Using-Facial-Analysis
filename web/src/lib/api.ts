// Empty string = same-origin (nginx proxies /api on port 80)
const API_URL = import.meta.env.VITE_API_URL ?? (import.meta.env.DEV ? 'http://localhost:8000' : '');

export interface TokenResponse {
  access_token: string;
  refresh_token: string;
  token_type: string;
}

export interface User {
  id: string;
  email: string;
  full_name: string | null;
  is_active: boolean;
  created_at: string;
}

export interface Deficiency {
  vitamin: string;
  risk_level: string;
  score: number;
  confidence: number;
  indicators: string[];
}

export interface AnalysisResult {
  overall_score: number;
  deficiencies: Deficiency[];
  face_quality: {
    lighting: string;
    blur: string;
    face_detected: boolean;
    angle?: string;
  };
  recommendations: string[];
  disclaimer: string;
  landmarks?: { index: number; x: number; y: number }[];
  regions?: Record<string, unknown>;
}

export interface Report {
  id: string;
  input_type: string;
  overall_score: number;
  results: AnalysisResult;
  face_quality: AnalysisResult['face_quality'] | null;
  created_at: string;
  patient_id: string | null;
}

export interface Session {
  id: string;
  status: string;
  mode: string;
  expires_at: string;
  created_at: string;
  qr_url: string | null;
  join_token: string | null;
}

export interface QRData {
  session_id: string;
  join_token: string;
  deep_link: string;
  web_url: string;
  api_url: string;
  ws_url: string;
}

function getToken(): string | null {
  return localStorage.getItem('access_token');
}

export function setTokens(access: string, refresh: string) {
  localStorage.setItem('access_token', access);
  localStorage.setItem('refresh_token', refresh);
}

export function clearTokens() {
  localStorage.removeItem('access_token');
  localStorage.removeItem('refresh_token');
}

export function isAuthenticated(): boolean {
  return !!getToken();
}

function parseApiError(body: unknown, fallback: string): string {
  if (!body || typeof body !== 'object') return fallback;
  const detail = (body as { detail?: unknown }).detail;
  if (typeof detail === 'string') return detail;
  if (Array.isArray(detail)) {
    return detail
      .map((item) => {
        if (typeof item === 'string') return item;
        if (item && typeof item === 'object' && 'msg' in item) {
          const loc = 'loc' in item && Array.isArray(item.loc) ? item.loc.join('.') : '';
          return loc ? `${loc}: ${(item as { msg: string }).msg}` : (item as { msg: string }).msg;
        }
        return JSON.stringify(item);
      })
      .join('; ');
  }
  return fallback;
}

async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  const token = getToken();
  const headers: Record<string, string> = {
    ...(options.headers as Record<string, string>),
  };
  if (token) headers['Authorization'] = `Bearer ${token}`;
  if (!(options.body instanceof FormData)) {
    headers['Content-Type'] = headers['Content-Type'] || 'application/json';
  }
  const res = await fetch(`${API_URL}${path}`, { ...options, headers });
  if (!res.ok) {
    const err = await res.json().catch(() => null);
    throw new Error(parseApiError(err, res.statusText || 'Request failed'));
  }
  if (res.headers.get('content-type')?.includes('application/json')) {
    return res.json();
  }
  return res as unknown as T;
}

export const api = {
  login: (email: string, password: string) =>
    request<TokenResponse>('/api/v1/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    }),
  register: (email: string, password: string, full_name?: string) =>
    request<User>('/api/v1/auth/register', {
      method: 'POST',
      body: JSON.stringify({ email, password, full_name }),
    }),
  me: () => request<User>('/api/v1/auth/me'),
  createSession: (mode = 'photo') =>
    request<Session>('/api/v1/sessions', {
      method: 'POST',
      body: JSON.stringify({ mode }),
    }),
  getSession: (id: string) => request<Session>(`/api/v1/sessions/${id}`),
  getQRData: (id: string) => request<QRData>(`/api/v1/sessions/${id}/qr-data`),
  analyzePhoto: async (file: File, sessionId?: string) => {
    const form = new FormData();
    form.append('file', file);
    if (sessionId) form.append('session_id', sessionId);
    return request<AnalysisResult>('/api/v1/analysis/photo', { method: 'POST', body: form });
  },
  analyzeFrame: async (blob: Blob, sessionId: string) => {
    const form = new FormData();
    form.append('file', blob, 'frame.jpg');
    form.append('session_id', sessionId);
    return request<AnalysisResult>('/api/v1/analysis/frame', { method: 'POST', body: form });
  },
  listReports: () => request<Report[]>('/api/v1/reports'),
  getReport: (id: string) => request<Report>(`/api/v1/reports/${id}`),
  downloadPdf: (id: string) => {
    const token = getToken();
    return fetch(`${API_URL}/api/v1/reports/${id}/pdf`, {
      headers: token ? { Authorization: `Bearer ${token}` } : {},
    });
  },
};

export function getWsUrl(sessionId: string): string {
  const base = API_URL
    ? API_URL.replace(/^http/, 'ws')
    : `${window.location.protocol === 'https:' ? 'wss' : 'ws'}://${window.location.host}`;
  return `${base}/api/v1/ws/sessions/${sessionId}?client=web`;
}

export { API_URL };
