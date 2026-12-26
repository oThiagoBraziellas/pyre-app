// Avisos com o app fechado (contrato em docs/specs/push/design.md). Na web usa Web Push; no app instalado, os lembretes são locais.
import { Platform } from 'react-native';
import { api } from './api';

export type PushKind = 'mensagem' | 'comentario' | 'curtida' | 'seguidor' | 'clube' | 'moderacao' | 'lembrete';
export interface PushReminder { key: string; minute: number; days: number[]; title: string; body: string; url: string }
export const push = {
  status: () => api<{ publicKey: string; devices: number; off: PushKind[] }>('/push'),
  subscribe: (body: { endpoint: string; keys: { p256dh: string; auth: string }; tz: string }) => api<{ devices: number }>('/push/subscribe', { body }),
  unsubscribe: (endpoint: string) => api<{ devices: number }>('/push/unsubscribe', { body: { endpoint } }),
  prefs: (off: PushKind[]) => api<{ off: PushKind[] }>('/push/prefs', { method: 'PUT', body: { off } }),
  reminders: (items: PushReminder[]) => api<{ count: number }>('/push/reminders', { method: 'PUT', body: { items } }),
  test: () => api<{ sent: number }>('/push/test', { method: 'POST' }),
};

const web = Platform.OS === 'web' && typeof window !== 'undefined';
export type PushState = 'nativo' | 'instalar' | 'sem-suporte' | 'negado' | 'desligado' | 'ligado';

const current = async () => (await navigator.serviceWorker.getRegistration('/'))?.pushManager.getSubscription() ?? null;
/** No iPhone os avisos da web só existem com o PYRE na tela de início. */
const needsInstall = () => /iPhone|iPad|iPod/.test(navigator.userAgent) && !matchMedia('(display-mode: standalone)').matches;

export async function pushState(): Promise<PushState> {
  if (!web) return 'nativo';
  if (!('serviceWorker' in navigator) || !('PushManager' in window) || !('Notification' in window)) return needsInstall() ? 'instalar' : 'sem-suporte';
  if (Notification.permission === 'denied') return 'negado';
  return Notification.permission === 'granted' && await current() ? 'ligado' : 'desligado';
}

const bytes = (key: string) => Uint8Array.from(atob(key.replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0));
const send = async (sub: PushSubscription) => {
  const { endpoint, keys } = sub.toJSON();
  await push.subscribe({ endpoint: endpoint!, keys: { p256dh: keys!.p256dh, auth: keys!.auth }, tz: Intl.DateTimeFormat().resolvedOptions().timeZone });
};

/** Em navegador novo o primeiro pedido às vezes trava e o segundo responde na hora: tenta três vezes, com prazo. */
async function subscribe(reg: ServiceWorkerRegistration, applicationServerKey: Uint8Array<ArrayBuffer>) {
  for (let i = 0; i < 3; i++) {
    const sub = await Promise.race([reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey }), new Promise<null>((done) => { setTimeout(() => done(null), 5000); })]);
    if (sub) return sub;
  }
  throw new Error('O navegador demorou para responder. Tente de novo.');
}

/** Chamar direto do toque: o navegador só abre a pergunta assim. */
export async function enablePush(): Promise<PushState> {
  if (await Notification.requestPermission() !== 'granted') return pushState();
  await navigator.serviceWorker.register('/sw.js');
  const reg = await navigator.serviceWorker.ready;
  const { publicKey } = await push.status();
  await (await reg.pushManager.getSubscription())?.unsubscribe(); // chave antiga impediria a inscrição nova
  const sub = await subscribe(reg, bytes(publicKey));
  try { await send(sub); } catch (e) { await sub.unsubscribe(); throw e; }
  return 'ligado';
}

/** Desliga neste aparelho. Vale mesmo sem internet: a inscrição morta é apagada pelo servidor depois. */
export async function disablePush() {
  if (!web || !('serviceWorker' in navigator)) return;
  const sub = await current().catch(() => null);
  if (!sub) return;
  await push.unsubscribe(sub.endpoint).catch(() => {});
  await sub.unsubscribe().catch(() => {}); // sair ou apagar a conta não pode parar aqui
}

/** Ao abrir o app: confirma a inscrição com a conta atual e o fuso de agora. */
export async function refreshPush() {
  if (await pushState() !== 'ligado') return false;
  await send((await current())!);
  return true;
}
