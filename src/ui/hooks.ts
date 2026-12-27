import { sheetOf } from '@/engines/routine';
import { useEffect, useState } from 'react';
import { router } from 'expo-router';
import type { Block } from '@/engines/types';
import { computeSleep, ensureDayPlan } from '@/state/plan';
import { putWithUndo, useStore } from '@/state/store';
import { nowMin, todayISO } from '@/state/time';

// Relógio do app: atualiza a cada 30 s para o Bloco Agora.
export function useNow(intervalMs = 30000) {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => { const t = setInterval(() => setNow(new Date()), intervalMs); return () => clearInterval(t); }, [intervalMs]);
  return { date: todayISO(now), min: nowMin(now), ms: now.getTime() };
}

export function useDayPlan(date: string) {
  const plan = useStore((s) => s.data.blocks[date]);
  const hasProfile = useStore((s) => !!s.data.profile.me);
  const events = useStore((s) => s.data.events); const agenda = useStore((s) => s.data.settings.main?.modules.agenda);
  useEffect(() => { if (hasProfile) ensureDayPlan(date); }, [plan, hasProfile, date, events, agenda]);
  return plan;
}

export function useSleepState() {
  const settings = useStore((s) => s.data.settings.main);
  useStore((s) => s.data.sleep); // recalcula quando a noite muda
  return settings ? computeSleep(settings) : null;
}

export function setBlockStatus(date: string, blockId: string, status: Block['status'], text: string) {
  const plan = useStore.getState().data.blocks[date];
  if (!plan) return;
  putWithUndo('blocks', { ...plan, blocks: plan.blocks.map((b) => (b.id === blockId ? { ...b, status } : b)) }, text);
}

export function openBlock(b: Block) {
  switch (b.kind) {
    case 'treino': router.push(`/treino/sessao/${sheetOf(b.id)}`); break;
    case 'estudo': router.push('/estudos'); break;
    case 'revisao': router.push('/estudos/revisao'); break;
    case 'refeicao': router.push({ pathname: '/dieta/registrar', params: { meal: b.id.replace(/^meal-/, '') } }); break;
    case 'evento': router.push('/agenda'); break;
    case 'sono': router.push('/sono'); break;
    case 'leitura': router.push('/estudos'); break;
    default: router.push('/agenda'); break;
  }
}
