import { useEffect } from 'react';
import { Platform } from 'react-native';
import { router } from 'expo-router';
import { push, refreshPush, type PushReminder } from '@/integration/push';
import type { Settings } from './models';
import { hm } from './time';
import { dailyAt } from './notify';
import { useStore } from './store';

const WATER = [10 * 60, 14 * 60, 17 * 60];
const ALL = [0, 1, 2, 3, 4, 5, 6];

/** Lembretes ligados, prontos para o aparelho ou para o servidor. */
export function remindersOf(s: Settings, studyMin = 1200, days = ALL): PushReminder[] {
  const on = s.reminders; const uses = s.modules; const out: PushReminder[] = [];
  if (on?.sono && uses.sono) out.push({ key: 'sono', minute: (s.bedtimeMin - 45 + 1440) % 1440, days: ALL, title: 'Hora de desacelerar', body: `Luz baixa e tela longe. Cama às ${hm(s.bedtimeMin)}.`, url: '/sono' });
  if (on?.estudo && uses.estudos) out.push({ key: 'estudo', minute: studyMin, days: ALL, title: 'Hora de estudar', body: 'Vinte e cinco minutos já contam.', url: '/estudos' });
  if (on?.agua && uses.dieta) WATER.forEach((minute, i) => out.push({ key: `agua-${i}`, minute, days: ALL, title: 'Água', body: 'Um copo agora e a anilha sobe.', url: '/dieta' }));
  if (on?.treino && uses.treino && days.length) out.push({ key: 'treino', minute: (s.training.start - 30 + 1440) % 1440, days, title: 'Treino em 30 minutos', body: 'Sua ficha está pronta.', url: '/treino' });
  return out;
}
const KEYS = ['sono', 'estudo', 'agua-0', 'agua-1', 'agua-2', 'treino'];

const mine = () => { const { settings: { main }, profile: { me } } = useStore.getState().data; return main ? remindersOf(main, me?.studyTimeMin, me?.trainingDays) : []; };
/** Manda ao servidor os lembretes de agora. */
export const sendReminders = () => push.reminders(mine());

/** Mantém os lembretes iguais às preferências: no app instalado pelo aparelho, na web pelo servidor. Sair da conta cancela todos. */
export function useReminders() {
  const user = useStore((s) => s.auth?.userId);
  const list = useStore((s) => { const m = s.data.settings.main; return m ? JSON.stringify(remindersOf(m, s.data.profile.me?.studyTimeMin, s.data.profile.me?.trainingDays)) : ''; });
  useEffect(() => {
    if (Platform.OS !== 'web') { const items: PushReminder[] = list ? JSON.parse(list) : []; for (const k of KEYS) { const r = items.find((x) => x.key === k); void dailyAt(`lembrete-${k}`, r?.minute ?? null, r?.title, r?.body, r?.days); } return; }
    if (!user || !list) return;
    const t = setTimeout(() => { void refreshPush().then((on) => on ? sendReminders() : null).catch(() => {}); }, 1500);
    return () => clearTimeout(t);
  }, [list, user]);
  // Toque no aviso com o app já aberto.
  useEffect(() => {
    if (Platform.OS !== 'web' || !('serviceWorker' in navigator)) return;
    const go = (e: MessageEvent) => { if (typeof e.data?.open === 'string' && e.data.open.startsWith('/')) router.push(e.data.open as never); };
    navigator.serviceWorker.addEventListener('message', go);
    return () => navigator.serviceWorker.removeEventListener('message', go);
  }, []);
}
