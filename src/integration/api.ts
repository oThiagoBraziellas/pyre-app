// Cliente da API PYRE na AWS (contrato em docs/api-contract.md).
import { getState } from '@/state/store';

export const API_URL = (process.env.EXPO_PUBLIC_API_URL ?? '').replace(/\/$/, '');
export const apiConfigured = () => API_URL.length > 0;

export class ApiError extends Error {
  constructor(public status: number, public code: string, message: string) { super(message); }
}

export async function api<T>(path: string, opts: { method?: string; body?: unknown; auth?: boolean; timeoutMs?: number } = {}): Promise<T> {
  if (!apiConfigured()) throw new ApiError(0, 'sem_api', 'Servidor não configurado. O app segue offline.');
  const headers: Record<string, string> = { 'Content-Type': 'application/json' };
  const token = getState().auth?.token;
  if (opts.auth !== false && token) headers.Authorization = `Bearer ${token}`;
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), opts.timeoutMs ?? 15000);
  try {
    const res = await fetch(`${API_URL}${path}`, {
      method: opts.method ?? (opts.body ? 'POST' : 'GET'), headers,
      body: opts.body ? JSON.stringify(opts.body) : undefined, signal: ctrl.signal,
    });
    const text = await res.text();
    const json = text ? JSON.parse(text) : {};
    if (!res.ok) throw new ApiError(res.status, json.error ?? 'erro', json.message ?? 'Falha na comunicação com o servidor.');
    return json as T;
  } catch (e) {
    if (e instanceof ApiError) throw e;
    throw new ApiError(0, 'rede', 'Sem conexão. Os dados ficam no aparelho e sincronizam depois.');
  } finally {
    clearTimeout(timer);
  }
}

type Session = { token: string; userId: string; email: string; emailVerified: boolean };

export const auth = {
  signup: (email: string, password: string, name: string | undefined, consent: boolean, adult: boolean) =>
    api<Session & { emailSent: boolean }>('/auth/signup', { body: { email, password, name, consent, adult }, auth: false }),
  login: (email: string, password: string) => api<Session>('/auth/login', { body: { email, password }, auth: false }),
  me: () => api<{ userId: string; email: string; name: string | null; emailVerified: boolean }>('/auth/me'),
  refresh: () => api<{ token: string }>('/auth/refresh', { method: 'POST' }),
  resendVerification: () => api<{ sent: boolean; alreadyVerified?: boolean }>('/auth/resend-verification', { method: 'POST' }),
  verifyEmail: (token: string) => api<{ verified: boolean }>('/auth/verify-email', { body: { token }, auth: false }),
  forgot: (email: string) => api<{ sent: boolean }>('/auth/forgot', { body: { email }, auth: false }),
  reset: (token: string, password: string) => api<{ token: string; userId: string }>('/auth/reset', { body: { token, password }, auth: false }),
  changePassword: (current: string, password: string) => api<{ token: string }>('/auth/change-password', { body: { current, password } }),
  exportData: () => api<{ exportedAt: string; account: unknown; records: unknown[]; csv: string }>('/account/export', { timeoutMs: 30000 }),
  deleteAccount: (password: string) => api<{ deleted: boolean }>('/account/delete', { body: { password } }),
  config: () => api<{ minAppVersion: string; requireEmailVerification: boolean }>('/config', { auth: false, timeoutMs: 6000 }),
};

export const fn = {
  mealVision: (imageBase64: string, mime: string) =>
    api<{ items: { id?: string; name: string; grams: number }[]; remainingToday: number }>('/fn/meal-vision', { body: { imageBase64, mime }, timeoutMs: 45000 }),
  icalProxy: (url: string) => api<{ ics: string }>('/fn/ical-proxy', { body: { url } }),
  tokenIssue: (scope: 'widget-now' | 'sleep-intake') => api<{ token: string; url: string }>('/fn/token-issue', { body: { scope } }),
  pushKey: () => api<{ publicKey: string }>('/fn/push-key', { auth: false }),
  sendPush: (title: string, body: string, subscription?: unknown) =>
    api<{ sent: boolean; remainingToday: number }>('/fn/send-push', { body: { title, body, subscription } }),
  health: () => api<{ ok: boolean; db: boolean }>('/health', { auth: false }),
  assistant: (message: string, context: string, history: { role: 'user' | 'assistant'; text: string }[]) =>
    api<{ reply: string; remainingToday: number }>('/fn/assistant', { body: { message, context, history }, timeoutMs: 30000 }),
};
