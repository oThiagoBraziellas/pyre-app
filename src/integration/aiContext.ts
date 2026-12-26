// Resumo do dia enviado ao assistente online. Só números e títulos de blocos: sem nome, e-mail ou ids.
import { nutrientsOf } from '@/engines/dietSwap';
import type { getState } from '@/state/store';

type Data = ReturnType<typeof getState>['data'];
const hm = (m: number) => `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;

export function dayContext(data: Data, date: string, minute: number): string {
  const s = data.settings.main;
  const p = data.profile.me;
  if (!s) return '';
  const lines: string[] = [`Hora agora: ${hm(minute)}.`];
  if (p?.goal && p.level && (s.modules.treino || s.modules.dieta)) lines.push(`Objetivo: ${p.goal}. Nível de atividade: ${p.level}.${p.bodyKnown === false ? ' Peso e altura não informados.' : ''}`);
  const on = s.modules;
  if (on.dieta) {
    const water = Object.values(data.water).filter((w) => w.date === date).reduce((a, w) => a + w.ml, 0);
    const meals = Object.values(data.meals).filter((m) => m.date === date);
    const n = nutrientsOf(meals.flatMap((m) => m.items));
    lines.push(`Água: ${(water / 1000).toFixed(1)} L de ${(s.goals.waterMl / 1000).toFixed(1)} L.`);
    lines.push(`Comida: ${meals.length} refeições, ${Math.round(n.kcal)} de ${s.goals.kcal} kcal, ${Math.round(n.proteinG)} de ${s.goals.proteinG} g de proteína.`);
  }
  if (on.sono) {
    // O sono importado do Apple Saúde ou do Health Connect não sai do aparelho.
    const last = Object.values(data.sleep).filter((n) => !n.id.startsWith('saude-')).sort((a, b) => b.date.localeCompare(a.date))[0];
    lines.push(last ? `Última noite registrada (${last.date}): ${(last.minutes / 60).toFixed(1)} h. Meta ${(s.sleepGoalMin / 60).toFixed(1)} h.` : 'Sono: sem registro.');
  }
  if (on.treino) {
    const done = Object.values(data.sessions).filter((x) => x.date === date && x.endedAt).length;
    const ran = Object.values(data.runs).filter((x) => x.date === date).reduce((a, x) => a + x.metrics.distanceM, 0);
    lines.push(`Treinos concluídos hoje: ${done}.${ran ? ` Corrida: ${(ran / 1000).toFixed(1)} km.` : ''}`);
  }
  if (on.estudos) {
    const min = Object.values(data.study_sessions).filter((x) => x.date === date).reduce((a, x) => a + x.minutes, 0);
    lines.push(`Estudo hoje: ${min} min.`);
  }
  const blocks = data.blocks[date]?.blocks ?? [];
  const next = blocks.filter((b) => b.status === 'pendente' && b.start >= minute).sort((a, b) => a.start - b.start).slice(0, 5);
  if (next.length) lines.push('Próximos blocos: ' + next.map((b) => `${hm(b.start)} ${b.title}`).join('; ') + '.');
  return lines.join('\n');
}
