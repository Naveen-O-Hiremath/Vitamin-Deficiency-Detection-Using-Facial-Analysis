import Constants from 'expo-constants';
import * as SecureStore from 'expo-secure-store';

const API_URL =
  Constants.expoConfig?.extra?.apiUrl ||
  process.env.EXPO_PUBLIC_API_URL ||
  'http://localhost:8000';

export interface TokenResponse {
  access_token: string;
  refresh_token: string;
}

export interface AnalysisResult {
  overall_score: number;
  deficiencies: {
    vitamin: string;
    risk_level: string;
    score: number;
    confidence: number;
    indicators: string[];
  }[];
  face_quality: {
    lighting: string;
    blur: string;
    face_detected: boolean;
  };
  recommendations: string[];
  disclaimer: string;
}

export interface Report {
  id: string;
  overall_score: number;
  input_type: string;
  results: AnalysisResult;
  created_at: string;
}

export interface SessionJoinResponse {
  session_id: string;
  ws_url: string;
  status: string;
}

export async function getToken(): Promise<string | null> {
  return SecureStore.getItemAsync('access_token');
}

export async function setTokens(access: string, refresh: string) {
  await SecureStore.setItemAsync('access_token', access);
  await SecureStore.setItemAsync('refresh_token', refresh);
}

export async function clearTokens() {
  await SecureStore.deleteItemAsync('access_token');
  await SecureStore.deleteItemAsync('refresh_token');
}

async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  const token = await getToken();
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
    let message = res.statusText || 'Request failed';
    if (err && typeof err === 'object' && 'detail' in err) {
      const detail = (err as { detail: unknown }).detail;
      if (typeof detail === 'string') message = detail;
      else if (Array.isArray(detail)) {
        message = detail
          .map((item) => (item && typeof item === 'object' && 'msg' in item ? (item as { msg: string }).msg : String(item)))
          .join('; ');
      }
    }
    throw new Error(message);
  }
  return res.json();
}

export const api = {
  login: (email: string, password: string) =>
    request<TokenResponse>('/api/v1/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    }),
  register: (email: string, password: string, full_name?: string) =>
    request('/api/v1/auth/register', {
      method: 'POST',
      body: JSON.stringify({ email, password, full_name }),
    }),
  joinSession: (sessionId: string, joinToken: string, deviceId: string) =>
    request<SessionJoinResponse>(`/api/v1/sessions/${sessionId}/join`, {
      method: 'POST',
      body: JSON.stringify({ join_token: joinToken, device_id: deviceId }),
    }),
  analyzePhoto: async (uri: string, sessionId?: string) => {
    const form = new FormData();
    form.append('file', {
      uri,
      name: 'photo.jpg',
      type: 'image/jpeg',
    } as unknown as Blob);
    if (sessionId) form.append('session_id', sessionId);
    return request<AnalysisResult>('/api/v1/analysis/photo', { method: 'POST', body: form });
  },
  listReports: () => request<Report[]>('/api/v1/reports'),
};

export function parseQRData(data: string): { sessionId: string; token: string; host?: string } | null {
  try {
    if (data.startsWith('vdd://')) {
      const url = new URL(data.replace('vdd://', 'https://placeholder/'));
      const session = url.searchParams.get('session');
      const token = url.searchParams.get('token');
      const host = url.searchParams.get('host');
      if (session && token) return { sessionId: session, token, host: host || undefined };
    }
    const httpUrl = new URL(data);
    const session = httpUrl.searchParams.get('session');
    const token = httpUrl.searchParams.get('token');
    if (session && token) return { sessionId: session, token };
  } catch {
    /* invalid */
  }
  return null;
}

export { API_URL };
