// Comunidade (contrato em docs/specs/social/design.md). O servidor decide quem vê o quê.
import { API_URL, api } from './api';

export type PostKind = 'treino' | 'corrida' | 'refeicao' | 'estudo' | 'sono' | 'livre';
export type Audience = 'todos' | 'seguidores' | 'clube';
export type Fact = { label: string; value: string };
export type Photo = { base64: string };
export interface Person { handle: string; name: string; avatar: string | null }
export interface SocialProfile extends Person { bio: string; followers: number; following: number; posts: number; isMe: boolean; iFollow: boolean; canMessage: boolean }
export interface Post { id: string; author: Person; kind: PostKind; text: string; photo: string | null; photoRatio: number | null; facts: Fact[]; club: { id: string; name: string } | null; audience: Audience; at: number; likes: number; comments: number; iLike: boolean; mine: boolean }
export interface Comment { id: string; author: Person; text: string; at: number; mine: boolean }
export interface Club { id: string; name: string; about: string; city: string | null; photo: string | null; members: number; iAmIn: boolean; mine: boolean }
export interface Message { id: string; text: string; at: number; mine: boolean }
export interface Notice { id: string; kind: 'curtida' | 'comentario' | 'seguidor' | 'clube' | 'moderacao'; /** só na moderação */ text?: string | null; actor: Person | null; postId: string | null; clubId: string | null; at: number; read: boolean }
export type ReportTarget = 'post' | 'comentario' | 'pessoa' | 'clube' | 'mensagem';

export type ReportStatus = 'aberta' | 'mantida' | 'removida';
export interface MyReport { target: ReportTarget; reason: string; at: number; status: ReportStatus; note: string | null }
export type CaseTarget = ReportTarget | 'contestacao';
export interface Case { target: CaseTarget; targetId: string; reports: number; reasons: string[]; firstAt: number; hidden: boolean; status: 'aberta' | 'decidida'; person: Person | null; text: string; photo: string | null; clubName: string | null }
export type Decision = 'manter' | 'remover' | 'suspender';
export interface Me { profile: SocialProfile | null; moderator?: boolean; suspendedUntil?: number | null; unread: { messages: number; notices: number; reports?: number } }

export const mediaUrl = (path: string) => `${API_URL}${path}`;
const q = (o: Record<string, string | undefined | null>) => { const s = Object.entries(o).filter(([, v]) => v).map(([k, v]) => `${k}=${encodeURIComponent(v!)}`).join('&'); return s ? `?${s}` : ''; };
const upload = { timeoutMs: 45000 };

export const social = {
  me: () => api<Me>('/social/me'),
  saveMe: (body: { handle: string; name: string; bio: string; avatar?: Photo | null; accept?: true }) => api<{ profile: SocialProfile }>('/social/me', { body, ...upload }),
  leave: () => api('/social/me', { method: 'DELETE' }),
  feed: (scope: 'explorar' | 'clubes' | 'seguindo', o: { kind?: PostKind | null; club?: string; before?: string | null } = {}) => api<{ posts: Post[]; next: string | null }>(`/social/feed${q({ scope, ...o })}`),
  people: (search = '') => api<{ people: SocialProfile[] }>(`/social/people${q({ q: search })}`),
  person: (handle: string, before?: string | null) => api<{ profile: SocialProfile; posts: Post[]; next: string | null }>(`/social/people/${handle}${q({ before })}`),
  follow: (handle: string, on: boolean) => api<{ profile: SocialProfile }>(`/social/people/${handle}/follow`, { body: { on } }),
  block: (handle: string, on: boolean) => api(`/social/people/${handle}/block`, { body: { on } }),
  blocked: () => api<{ people: Person[] }>('/social/blocked'),
  publish: (body: { id: string; kind: PostKind; text: string; facts: Fact[]; audience: Audience; clubId?: string; photo?: Photo }) => api<{ post: Post }>('/social/posts', { body, ...upload }),
  post: (id: string) => api<{ post: Post }>(`/social/posts/${id}`),
  removePost: (id: string) => api(`/social/posts/${id}`, { method: 'DELETE' }),
  like: (id: string, on: boolean) => api<{ likes: number; iLike: boolean }>(`/social/posts/${id}/like`, { body: { on } }),
  comments: (id: string, before?: string | null) => api<{ comments: Comment[]; next: string | null }>(`/social/posts/${id}/comments${q({ before })}`),
  comment: (post: string, id: string, text: string) => api<{ comment: Comment }>(`/social/posts/${post}/comments`, { body: { id, text } }),
  removeComment: (id: string) => api(`/social/comments/${id}`, { method: 'DELETE' }),
  report: (target: ReportTarget, id: string, reason: string) => api('/social/report', { body: { target, id, reason } }),
  myReports: () => api<{ reports: MyReport[] }>('/social/reports'),
  cases: (status: 'aberta' | 'decidida', before?: string | null) => api<{ items: Case[]; next: string | null }>(`/social/moderation${q({ status, before })}`),
  decide: (body: { target: CaseTarget; targetId: string; action: Decision; note: string; days?: 1 | 7 | 30 }) => api<{ status: ReportStatus }>('/social/moderation', { body }),
  appeal: (text: string) => api('/social/appeal', { body: { text } }),
  clubs: (o: { q?: string; mine?: boolean } = {}) => api<{ clubs: Club[] }>(`/social/clubs${q({ q: o.q, mine: o.mine ? '1' : '' })}`),
  createClub: (body: { id: string; name: string; about: string; city?: string; photo?: Photo }) => api<{ club: Club }>('/social/clubs', { body, ...upload }),
  club: (id: string) => api<{ club: Club; ranking: { person: Person; days: number }[]; members: Person[] }>(`/social/clubs/${id}`),
  join: (id: string, on: boolean) => api<{ club: Club }>(`/social/clubs/${id}/join`, { body: { on } }),
  removeClub: (id: string) => api(`/social/clubs/${id}`, { method: 'DELETE' }),
  chats: () => api<{ chats: { person: Person; last: Message; unread: number }[] }>('/social/chats'),
  chat: (handle: string, before?: string | null) => api<{ person: Person; canMessage: boolean; messages: Message[]; next: string | null }>(`/social/chats/${handle}${q({ before })}`),
  send: (handle: string, id: string, text: string) => api<{ message: Message }>(`/social/chats/${handle}`, { body: { id, text } }),
  notices: (before?: string | null) => api<{ notices: Notice[]; next: string | null }>(`/social/notices${q({ before })}`),
  readNotices: () => api('/social/notices/read', { method: 'POST' }),
};
