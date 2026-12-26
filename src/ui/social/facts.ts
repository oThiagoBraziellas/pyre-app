import { paceLabel } from '@/engines';
import type { Fact, PostKind } from '@/integration/social';
import { consumedOn } from '@/state/plan';
import { getState } from '@/state/store';
import { dur, fmt1, fmtInt, mmss, todayISO } from '@/state/time';

/** O que a pessoa já anotou hoje e pode mostrar na publicação. Nada vai sem ela ligar. */
export function factsOfToday(kind: PostKind): Fact[] {
  const { data } = getState(); const date = todayISO();
  if (kind === 'treino') {
    const s = Object.values(data.sessions).filter((x) => x.date === date && x.metrics).sort((a, b) => b.startedAt - a.startedAt)[0];
    return s?.metrics ? [{ label: 'duração', value: mmss(s.metrics.durationSec) }, { label: 'séries', value: String(s.metrics.setsDone) }, ...(s.metrics.volumeKg ? [{ label: 'carga total', value: `${fmtInt(s.metrics.volumeKg)} kg` }] : [])] : [];
  }
  if (kind === 'corrida') {
    const r = Object.values(data.runs).filter((x) => x.date === date).sort((a, b) => b.startedAt - a.startedAt)[0];
    return r ? [{ label: 'distância', value: `${fmt1(r.metrics.distanceM / 1000)} km` }, { label: 'tempo', value: mmss(r.metrics.activeSec) }, { label: 'ritmo por km', value: paceLabel(r.metrics.paceSec) }] : [];
  }
  if (kind === 'refeicao') { const n = consumedOn(date); return n.kcal ? [{ label: 'kcal hoje', value: fmtInt(n.kcal) }, { label: 'proteína', value: `${Math.round(n.proteinG)} g` }] : []; }
  if (kind === 'estudo') { const m = Object.values(data.study_sessions).filter((x) => x.date === date).reduce((n, x) => n + x.minutes, 0); return m ? [{ label: 'de foco hoje', value: `${m} min` }] : []; }
  if (kind === 'sono') { const m = Object.values(data.sleep).filter((x) => x.date === date).reduce((n, x) => Math.max(n, x.minutes), 0); return m ? [{ label: 'de sono', value: dur(m) }] : []; }
  return [];
}
