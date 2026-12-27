import { onePerDate } from './health';
import { normalize } from './localSearch';
import { parseMeal } from './mealParser';
import { freeWindows } from './freeWindows';
import { replan } from './replan';
import { sheetOf, workOn } from './routine';
import { sleepStats } from './sleepStats';
import { addDaysIso, weekdayOf } from './util/date';
import { fmtDur, fmtHM } from './util/format';
import type { Block, FoodPortion } from './types';
import type { Collections } from '../state/models';
import { estimateMinutes } from '../state/catalog';
import { TACO } from '../state/taco';

export type Access = 'Analista' | 'Copiloto' | 'Autônomo';
export type Proposal =
  | { kind: 'meal'; items: FoodPortion[] }
  | { kind: 'water'; ml: number }
  | { kind: 'focus'; block: Block };
export type Answer = {
  text: string;
  proposal?: Proposal;
  route?: '/treino' | '/sono' | '/agenda' | '/estudos' | '/progresso' | '/dieta/registrar' | '/replan' | '/configuracoes/areas';
  label?: string;
  bars?: { label: string; value: number }[];
  /** true quando as regras locais não entenderam o pedido e a pergunta pode ir ao assistente online. */
  fallback?: boolean;
};
type Sources = 'blocks' | 'templates' | 'settings' | 'sleep' | 'sessions' | 'study_sessions' | 'meals';
export type Context = {
  date: string; minute: number;
  data: { [K in Sources]: Record<string, Collections[K]> };
};

export function permission(level: Access, proposal: Proposal) {
  if (level === 'Analista') return 'read';
  return level === 'Autônomo' && proposal.kind === 'water' ? 'auto' : 'confirm';
}

function meal(input: string): Answer {
  const parsed = parseMeal(input.replace(/\b(comi|bebi|tomei|consumi|almoc[e]?i|jantei)\s+/g, '').replace(/\bcafe\b(?! infusao)/g, 'cafe infusao'), TACO);
  if (parsed.unmatched.length || !parsed.items.length || parsed.items.some(i => i.grams < 1 || i.grams > 5000)) {
    return { text: 'Preciso identificar cada alimento e porção. Confira na tabela TACO ou envie os itens em gramas, separados por vírgulas.', route: '/dieta/registrar', label: 'Consultar alimentos' };
  }
  return {
    text: 'Conferi a tabela TACO. As porções e o preparo são estimativas. Confira os pesos e inclua separadamente leite ou açúcar, se usou.',
    proposal: { kind: 'meal', items: parsed.items },
  };
}

function evolution({ date, data }: Context, days: number): Answer {
  const start = addDaysIso(date, 1 - days);
  const inPeriod = (item: { date: string }) => item.date >= start && item.date <= date;
  const workouts = Object.values(data.sessions).filter(s => s.endedAt && inPeriod(s));
  const study = Object.values(data.study_sessions).filter(inPeriod);
  const meals = Object.values(data.meals).filter(inPeriod);
  const sleep = [...onePerDate(Object.values(data.sleep)).values()].filter(inPeriod);
  const modules = data.settings.main.modules;
  const bars = [
    { enabled: modules.treino, label: 'Treino', entries: workouts },
    { enabled: modules.estudos, label: 'Estudos', entries: study },
    { enabled: modules.sono, label: 'Sono', entries: sleep },
    { enabled: modules.dieta, label: 'Alimentação', entries: meals },
  ].filter(group => group.enabled && group.entries.length)
    .map(group => ({ label: group.label, value: new Set(group.entries.map(e => e.date)).size / days }));
  return {
    text: bars.length ? `Dias com registros nos últimos ${days} dias. Cada barra mostra a fração do período com dados.` : `Não encontrei registros nos módulos ativos nos últimos ${days} dias.`,
    bars, label: 'Abrir progresso', route: '/progresso',
  };
}

// O assistente local só propõe operações previstas. Nenhuma mensagem é executada como código.
export function answer(input: string, context: Context): Answer {
  const { date, minute, data } = context;
  const settings = data.settings.main;
  if (!settings) return { text: 'Complete a configuração inicial para consultar seu dia.' };
  const q = normalize(input);
  const modules = settings.modules;
  const disabled: Answer = { text: 'Esse módulo está desligado. Ligue em Áreas e metas para usar os registros.', route: '/configuracoes/areas', label: 'Abrir Áreas e metas' };
  const blocks = data.blocks[date]?.blocks;
  const windows = { wakeMin: settings.wakeMin, bedtimeMin: settings.bedtimeMin, training: settings.training, work: workOn(settings, date) };
  const water = q.match(/^(?:bebi|tomei|registre) (\d{1,4})\s*ml (?:de )?agua[.!]?$/);
  if (water) {
    if (!modules.dieta) return disabled;
    const ml = Number(water[1]);
    if (ml < 1 || ml > 2000) return { text: 'Confira o volume por registro em ml.' };
    return { text: `Água de hoje · +${ml} ml`, proposal: { kind: 'water', ml } };
  }
  if (/\b(evolucao|resumo|historico|progresso)\b/.test(q)) {
    const days = Number(q.match(/(\d+) dias?\b/)?.[1] ?? 30);
    return days > 0 && days <= 365 ? evolution(context, days) : { text: 'Escolha um período de 1 a 365 dias.' };
  }
  if (/\b(comi|consumi|almoc[e]?i|jantei|tomei|bebi)\b/.test(q)) return modules.dieta ? meal(q) : disabled;
  if (/\b(sono|dormi|cansad[oa]|exaust[oa])\b/.test(q)) {
    if (!modules.sono) return disabled;
    const logs = [...onePerDate(Object.values(data.sleep)).values()].filter(log => log.date >= addDaysIso(date, -6) && log.date <= date);
    if (!logs.length) return { text: 'Não encontrei sono registrado nos últimos 7 dias. Registre a última noite para comparar com sua meta.', route: '/sono', label: 'Ver sono' };
    const { avgMin } = sleepStats(logs, settings.sleepGoalMin, date);
    return {
      text: `A média das noites registradas nesta semana móvel foi de ${fmtDur(avgMin ?? 0)}. Sua meta é ${fmtDur(settings.sleepGoalMin)}. Se precisar de uma pausa, revise os blocos flexíveis antes de mudar o dia.`,
      route: blocks ? '/replan' : '/sono', label: blocks ? 'Revisar horários' : 'Ver sono',
    };
  }
  if (!blocks) return { text: 'Abra Hoje para montar sua linha do tempo e tente de novo.' };
  if (/\b(prova|estudar|estudo|revisao)\b/.test(q)) {
    if (!modules.estudos) return disabled;
    const free = freeWindows(windows, blocks.filter(b => b.status !== 'pulado').map(b => ({ start: b.start, end: b.start + b.durationMin })), minute + 5);
    const slot = free.find(w => w.end - w.start >= 25);
    if (!slot) return { text: 'Não há 25 minutos livres hoje antes do horário de dormir. Veja outro dia na agenda.', route: '/agenda', label: 'Abrir agenda' };
    const subject = input.match(/prova de (.+?)(?: na | em | amanhã|[?.!]|$)/i)?.[1]?.trim().slice(0, 55);
    const title = subject ? `Revisão de ${subject}` : 'Sessão de estudo';
    const when = q.includes('sexta') && weekdayOf(date) === 5 ? 'Se a prova for hoje, confirme se o horário ainda serve. ' : '';
    return {
      text: `${when}${title} hoje, das ${fmtHM(slot.start)} às ${fmtHM(slot.start + 25)}. Use 15 minutos para resolver questões e 10 para revisar os erros.`,
      proposal: { kind: 'focus', block: { id: 'focus-' + slot.start, kind: 'estudo', title, status: 'pendente', priority: 3, fixed: false, durationMin: 25, start: slot.start } },
    };
  }
  if (/\b(reuniao|reorganize|replanejar|replaneje)\b/.test(q)) {
    if (!modules.agenda) return disabled;
    const time = q.match(/\b(\d{1,2})(?:h|:)(\d{2})?\b/);
    if (!time) return { text: 'Confira as mudanças sugeridas antes de aplicá-las. Para simular uma reunião, inclua o horário e a duração.', route: '/replan', label: 'Ver proposta' };
    const start = Number(time[1]) * 60 + Number(time[2] ?? 0);
    const duration = Number(q.match(/\b(\d+) min/)?.[1] ?? 30);
    if (Number(time[2]) >= 60 || duration < 1 || start + duration > 1440 || start < minute) return { text: 'Informe um horário futuro de hoje e a duração em minutos, por exemplo 17h por 30 min.' };
    const conflicts = blocks.filter(b => b.status !== 'pulado' && b.start < start + duration && b.start + b.durationMin > start);
    const meeting: Block = { id: 'meeting-preview', title: 'Reunião', kind: 'evento', start, durationMin: duration, fixed: true, priority: 5, status: 'pendente' };
    const result = replan([...blocks, meeting], windows, minute);
    const changes = result.moves.map(m => `${m.title} · ${fmtHM(m.before)} → ${fmtHM(m.after)}`);
    const overflow = result.overflow.map(o => o.title + ' · sem janela livre');
    return {
      text: [`Simulação de ${duration} min às ${fmtHM(start)}. Confirme a duração na agenda.`,
        conflicts.length ? 'Sobreposição com ' + conflicts.map(b => b.title).join(', ') + '. Blocos fixos permanecem.' : 'Sem sobreposição com os blocos de hoje.',
        ...changes, ...overflow].join('\n'),
      route: '/agenda', label: 'Revisar na agenda',
    };
  }
  if (/\b(treino|treinar|academia)\b/.test(q)) {
    if (!modules.treino) return disabled;
    const block = blocks.find(b => b.kind === 'treino' && b.status === 'pendente');
    const workout = block && data.templates[sheetOf(block.id)];
    if (!workout) return { text: 'Não há ficha de treino pendente para hoje. Confira sua rotação.', route: '/treino', label: 'Ver treinos' };
    const limit = Number(q.match(/\b(\d+)\s*min/)?.[1] ?? workout.estMin);
    const selected = workout.exercises.slice();
    while (selected.length && estimateMinutes(selected) > limit) selected.pop();
    return {
      text: selected.length ? `${workout.title} · cerca de ${estimateMinutes(selected)} min com os descansos previstos. Sugestão para revisar na ficha original, sem mudar as cargas.\n` + selected.map(e => e.name + ' · ' + e.sets.length + ' séries').join('\n')
        : 'O tempo disponível é menor que a estimativa para o primeiro exercício. Escolha outra janela.',
      route: '/treino', label: 'Abrir treino',
    };
  }
  return { fallback: true, text: 'Posso consultar seu progresso, estimar uma refeição ou organizar horários de treino, estudo e reuniões. Tente “Tenho 40 minutos para treinar”.' };
}
