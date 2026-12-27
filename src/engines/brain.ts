/**
 * O cérebro do PYRE: lê os quatro pilares juntos e devolve no máximo uma proposta, ou silêncio.
 * Segurança é filtro, não ponto numa soma. Não há nota geral de prontidão. Nada muda sem a pessoa escolher.
 * Número de relógio (fase do sono, variação do batimento) não entra em regra nenhuma, de propósito.
 * Os limiares são decisões de produto, reunidos em `P`; o porquê de cada um está em docs/cerebro.md.
 */
import { overlapsNight } from './flow';
import { earlierBed } from './coach';
import { freeWindows } from './freeWindows';
import { fmtDur, fmtHM } from './util/format';
import { addDaysIso, isoToDayNum, weekdayOf } from './util/date';
import type { Block, Interval, Weekday } from './types';

function busyNight(i: BrainInput, bed = i.bedMin, wake = i.wakeMin) {
  const events = i.blocks.filter(b => b.kind === 'evento' && b.status !== 'pulado')
    .map(b => ({fromMin:b.start,toMin:b.start+b.durationMin}));
  return overlapsNight(bed, wake, events, i.tomorrowBusy ?? []);
}

export const P = {
  shortNight: 90, minSession: 20, wind: 45, pauseDays: 14, overload: 1.4, tiredMuscle: 0.6, restedMuscle: 0.85,
  weakDay: 0.4, minTries: 4, quiet: 7, longQuiet: 28, keepDays: 90, painRepeat: 3, protein: 25, loadWeeks: 6,
} as const;

export type Origin = 'informado' | 'registrado' | 'estimado' | 'inferido' | 'desconhecido';
export interface Fact { text: string; from: Origin }
export type Signal = 'dor' | 'sono' | 'mal';
export type Barrier = 'tempo' | 'energia' | 'vontade' | 'outra';
export type Act =
  | { type: 'manter' } | { type: 'descansar' } | { type: 'leve'; cut: 15 | 30 } | { type: 'curta'; minutes: number }
  | { type: 'encaixar'; start: number } | { type: 'mover'; date: string } | { type: 'trocar'; sheet: string }
  | { type: 'barreira'; barrier: Barrier } | { type: 'foco'; until: string } | { type: 'dia'; from?: Weekday; to: Weekday }
  | { type: 'abrir'; route: '/sono' | '/dieta' | '/agenda' | '/treino' };
export interface Option { label: string; act: Act }
export type Mode = 'proteger' | 'sugerir' | 'perguntar';
export type Pillar = 'treino' | 'sono' | 'comida' | 'rotina';
export interface Proposal {
  key: string; mode: Mode; priority: 1 | 2 | 3; pillar: Pillar; title: string; note: string;
  why: Fact[]; benefit: string; unknown?: string; options: Option[];
}
export interface Decision { id: string; date: string; at: number; key: string; /** 'dispensar' ou o tipo da ação */ choice: string; act?: Act; label?: string }
export interface Feeling { id: string; energy?: 1 | 2 | 3; strain?: 1 | 2 | 3; signal?: Signal; minutes?: number; barrier?: Barrier }
export interface Lift { name: string; scores: number[]; days: number }

export interface BrainInput {
  date: string; minute: number;
  on: { treino: boolean; dieta: boolean; sono: boolean; agenda: boolean };
  bedMin: number; wakeMin: number; sleepGoalMin: number; work: Interval | Interval[] | null; trainingDays: Weekday[];
  feelings: Feeling[];
  nights: { date: string; minutes: number; watch: boolean }[];
  blocks: Block[];
  tomorrow: { title: string; start: number }[];
  tomorrowBusy?: {fromMin:number;toMin:number}[];
  upcoming: { title: string; date: string }[];
  /** ficha pendente de hoje; `null` sem treino hoje */
  plan: { title: string; minutes: number; /** durações reais da mesma ficha */ past: number[]; start: number; adapted: boolean; sheet: string } | null;
  trainedToday: boolean;
  sheets: { id: string; title: string; weakest: { muscle: string; value: number } | null }[];
  history: { date: string; sets: number }[];
  /** dias em que havia treino no plano e o app sabe o que aconteceu */
  tries: { date: string; done: boolean }[];
  food: { meals: number; proteinLeft: number } | null;
  lifts: Lift[];
  focusUntil?: string;
  decisions: Decision[];
}

const median = (v: number[]) => { const s = [...v].sort((a, b) => a - b); const m = s.length >> 1; return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2; };
const ago = (today: string, date: string) => isoToDayNum(today) - isoToDayNum(date);
const floor5 = (n: number) => Math.floor(n / 5) * 5;
const DAY = ['domingo', 'segunda', 'terça', 'quarta', 'quinta', 'sexta', 'sábado'];
const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;
const GAME = /\b(jogo|partida|futebol|campeonato|corrida|maratona|torneio|competi\w*|luta)\b/i;
const EXAM = /\b(provas?|exames?|vestibular|enem|tcc|concurso|simulado)\b/i;
const KEEP: Option = { label: 'Manter como está', act: { type: 'manter' } };
const REST: Option = { label: 'Descansar hoje', act: { type: 'descansar' } };

export const feelingOf = (i: BrainInput, date = i.date) => i.feelings.find((f) => f.id === date);
/** Com dor, mal-estar ou sono que tira o alerta, o app não sugere subir carga nem fazer mais. */
export const vetoed = (f?: Feeling) => !!f?.signal;
export const isShort = (minutes: number, goal: number) => minutes < goal - P.shortNight;

/** Primeiro dia dos próximos três sem treino marcado. */
function nextFree(i: BrainInput): string | undefined {
  return [1, 2, 3].map((n) => addDaysIso(i.date, n)).find((d) => !i.trainingDays.includes(weekdayOf(d) as Weekday));
}
const moveTo = (i: BrainInput): Option[] => { const d = nextFree(i); return d ? [{ label: `Passar para ${DAY[weekdayOf(d)]}`, act: { type: 'mover', date: d } }] : []; };

/** Quanto a ficha costuma levar: o tempo real vale mais que a conta. */
export function usualMinutes(plan: NonNullable<BrainInput['plan']>): { minutes: number; real: boolean } {
  return plan.past.length >= 3 ? { minutes: Math.round(median(plan.past)), real: true } : { minutes: plan.minutes, real: false };
}

/** Tempo que sobra a partir do horário do treino, até o próximo compromisso fixo ou a hora de desacelerar. */
export function roomFor(i: BrainInput): { minutes: number; until: string; at: number } | null {
  if (!i.plan) return null;
  const at = Math.max(i.minute, i.plan.start);
  const bed = (i.bedMin > i.wakeMin ? i.bedMin : i.bedMin + 1440) - P.wind;
  const busy = [
    ...i.blocks.filter((b) => b.fixed && b.status !== 'pulado' && b.status !== 'feito').map((b) => ({ title: b.title, start: b.start, end: b.start + b.durationMin })),
    ...[i.work ?? []].flat().map((w) => ({ title: 'trabalho ou aula', ...w })),
  ].filter((b) => b.end > at).sort((a, b) => a.start - b.start)[0];
  const end = busy && busy.start < bed ? busy.start : bed;
  return { at, minutes: Math.max(0, end - at), until: busy && busy.start < bed ? busy.title : 'a hora de desacelerar' };
}

type Rule = (i: BrainInput) => Omit<Proposal, 'key'> | null;

const rules: Record<string, Rule> = {
  mal: (i) => feelingOf(i)?.signal !== 'mal' ? null : {
    mode: 'proteger', priority: 1, pillar: 'rotina', title: 'Pare agora e peça ajuda', note: 'Dor no peito, falta de ar, desmaio ou confusão: ligue 192 (SAMU).',
    why: [{ text: 'Você avisou que está passando mal.', from: 'informado' }], benefit: 'Sua segurança vem antes de qualquer plano.',
    unknown: 'O app não sabe o que está causando isso e não substitui atendimento.', options: i.plan ? [REST] : [],
  },
  dor: (i) => {
    if (feelingOf(i)?.signal !== 'dor') return null;
    const days = i.feelings.filter((f) => f.signal === 'dor' && ago(i.date, f.id) >= 0 && ago(i.date, f.id) < 14).length;
    return {
      mode: 'proteger', priority: 1, pillar: 'treino', title: 'Pare o movimento que doeu',
      note: days >= P.painRepeat ? 'A dor voltou várias vezes. Procure um médico ou fisioterapeuta.' : 'Se a dor continuar ou piorar, procure avaliação.',
      why: [{ text: 'Você avisou uma dor nova hoje.', from: 'informado' }, ...(days > 1 ? [{ text: `Foram ${days} avisos em 14 dias.`, from: 'registrado' as const }] : [])],
      benefit: 'Enquanto isso o app não sugere subir carga.', unknown: 'O app não sabe a causa da dor.',
      options: i.plan ? [REST, { label: 'Seguir sem esse movimento', act: { type: 'manter' } }] : [],
    };
  },
  alerta: (i) => feelingOf(i)?.signal !== 'sono' ? null : {
    mode: 'proteger', priority: 1, pillar: 'sono', title: 'Com esse sono, não dirija', note: 'Café não resolve falta de alerta. Descanse primeiro.',
    why: [{ text: 'Você avisou que mal consegue ficar acordado.', from: 'informado' }], benefit: 'Evita acidente no trânsito e no treino.',
    unknown: 'Se isso se repete, vale conversar com um médico.', options: [...(i.plan ? [REST] : []), { label: 'Ver a noite', act: { type: 'abrir', route: '/sono' } }],
  },

  jogo: (i) => {
    const game = i.tomorrow.find((e) => GAME.test(e.title));
    if (!i.plan || !game || !i.on.agenda) return null;
    return {
      mode: 'perguntar', priority: 2, pillar: 'treino', title: 'O que vem primeiro?', note: `Amanhã tem ${game.title}. O treino de hoje pode pesar.`,
      why: [{ text: `${game.title}, amanhã às ${fmtHM(game.start)}.`, from: 'registrado' }, { text: `${i.plan.title} hoje, cerca de ${usualMinutes(i.plan).minutes} min.`, from: 'estimado' }],
      benefit: 'Você chega inteiro no que importa mais.', unknown: 'Só você sabe qual dos dois é prioridade.',
      options: [{ label: 'Guardar para amanhã', act: { type: 'descansar' } }, { label: 'Treinar mais leve', act: { type: 'leve', cut: 30 } }, KEEP],
    };
  },
  volta: (i) => {
    const last = i.history.map((h) => h.date).filter((d) => d < i.date).sort().pop();
    if (!i.plan || !last) return null;
    const days = ago(i.date, last);
    return days < P.pauseDays ? null : {
      mode: 'sugerir', priority: 2, pillar: 'treino', title: 'Volte pela porta leve', note: `${days} dias sem treinar. Uma ficha menor hoje já conta.`,
      why: [{ text: `Último treino há ${days} dias.`, from: 'registrado' }], benefit: 'Menos dor depois e mais chance de treinar de novo nesta semana.',
      unknown: 'Pode ter havido treino que você não anotou.', options: [{ label: 'Fazer a versão leve', act: { type: 'leve', cut: 30 } }, KEEP],
    };
  },
  tempo: (i) => {
    const room = roomFor(i);
    if (!i.plan || !room) return null;
    const said = feelingOf(i)?.minutes;
    const minutes = room.minutes === 0 ? 0 : (said ?? room.minutes);
    const usual = usualMinutes(i.plan);
    if (minutes >= usual.minutes) return null;
    const busy = i.blocks.filter((b) => b.status !== 'pulado' && b.kind !== 'treino' && b.status !== 'feito').map((b) => ({ start: b.start, end: b.start + b.durationMin }));
    const bed = (i.bedMin > i.wakeMin ? i.bedMin : 1440) - P.wind;
    const other = said === undefined || !room.minutes ? freeWindows({ bedtimeMin: bed, wakeMin: i.wakeMin, work: i.work ?? undefined }, busy, i.minute + 10)
      .map((w) => Math.ceil(w.start / 5) * 5 >= w.end ? null : { start: Math.ceil(w.start / 5) * 5, end: w.end })
      .find((w) => w && w.end - w.start >= usual.minutes && (said === undefined || said >= usual.minutes) && w.start !== i.plan!.start) : undefined;
    const short = floor5(minutes);
    return {
      mode: 'sugerir', priority: 2, pillar: 'rotina', title: minutes >= P.minSession ? `Cabem ${short} minutos` : 'O treino não cabe agora',
      note: !room.minutes ? `O horário das ${fmtHM(room.at)} coincide com ${room.until}.` : said !== undefined ? (minutes >= P.minSession ? 'O principal da ficha cabe nesse tempo.' : 'Há pouco tempo para esta ficha.') : `Às ${fmtHM(room.at)} sobram ${plural(room.minutes, 'minuto', 'minutos')} até ${room.until}.`,
      why: [
        said !== undefined ? { text: `Você disse que tem ${said} min.`, from: 'informado' } : { text: room.minutes ? `Livre das ${fmtHM(room.at)} às ${fmtHM(room.at + room.minutes)}.` : `Horário ocupado às ${fmtHM(room.at)}.`, from: 'registrado' },
        { text: usual.real ? `Esta ficha costuma levar ${usual.minutes} min com você.` : `Esta ficha leva cerca de ${usual.minutes} min.`, from: usual.real ? 'registrado' : 'estimado' },
      ],
      benefit: 'Você mantém a semana sem correr nem dormir mais tarde.', unknown: 'O tempo de ida e volta não entra na conta.',
      options: [
        ...(minutes >= P.minSession ? [{ label: `Fazer em ${short} min`, act: { type: 'curta' as const, minutes: short } }] : []),
        ...(other ? [{ label: `Treinar às ${fmtHM(other.start)}`, act: { type: 'encaixar' as const, start: other.start } }] : []),
        ...moveTo(i), REST, KEEP,
      ],
    };
  },
  cansaco: (i) => {
    const f = feelingOf(i);
    if (!i.plan || (f?.energy !== 1 && f?.strain !== 3)) return null;
    const recent = i.nights.filter((n) => { const d = ago(i.date, n.date); return d >= 0 && d < 4; });
    const short = recent.filter((n) => isShort(n.minutes, i.sleepGoalMin));
    const both = short.length >= 2;
    return {
      mode: 'sugerir', priority: 2, pillar: both ? 'sono' : 'treino', title: both ? 'Hoje, treino de recuperar' : 'Que tal pegar mais leve?',
      note: both ? 'Noites curtas seguidas e cansaço juntos.' : 'Uma série a menos nos exercícios grandes. Decida no aquecimento.',
      why: [{ text: f.energy === 1 ? 'Você acordou com cansaço.' : 'Você marcou o dia como puxado.', from: 'informado' },
        ...(short.length ? [{ text: `${plural(short.length, 'noite curta', 'noites curtas')} nas últimas 4.`, from: short.every((n) => n.watch) ? 'estimado' as const : 'informado' as const }] : [])],
      benefit: 'O estímulo continua e sobra energia para o próximo treino.', unknown: recent.length < 2 ? 'Faltam noites anotadas para comparar.' : 'Cansaço também vem de estresse, comida e doença.',
      options: [{ label: both ? 'Treinar bem mais leve' : 'Treinar mais leve', act: { type: 'leve', cut: both ? 30 : 15 } }, ...moveTo(i), REST, KEEP],
    };
  },
  carga: (i) => {
    const week = (n: number) => i.history.filter((h) => { const d = ago(i.date, h.date) - 7 * n; return d >= 0 && d < 7; }).reduce((s, h) => s + h.sets, 0);
    const past = [1, 2, 3, 4].map(week).filter((n) => n > 0);
    const tired = i.feelings.filter((f) => f.energy === 1 && ago(i.date, f.id) >= 0 && ago(i.date, f.id) < 5).length;
    if (!i.plan || past.length < 3 || tired < 2) return null;
    const now = week(0); const usual = median(past);
    return now < usual * P.overload ? null : {
      mode: 'sugerir', priority: 2, pillar: 'treino', title: 'Semana acima do seu normal', note: 'Mais séries que de costume e cansaço repetido.',
      why: [{ text: `${now} séries em 7 dias. Seu normal é ${Math.round(usual)}.`, from: 'registrado' }, { text: `Cansaço em ${tired} dos últimos 5 dias.`, from: 'informado' }],
      benefit: 'Uma sessão leve ajuda o corpo a aproveitar o que já foi feito.', unknown: 'Isso não prevê lesão.',
      options: [{ label: 'Treinar mais leve', act: { type: 'leve', cut: 30 } }, ...moveTo(i), KEEP],
    };
  },
  descansada: (i) => {
    const mine = i.sheets.find((s) => s.id === i.plan?.sheet)?.weakest;
    if (!i.plan || !mine || mine.value >= P.tiredMuscle) return null;
    const other = i.sheets.find((s) => s.id !== i.plan!.sheet && (s.weakest?.value ?? 1) >= P.restedMuscle);
    return !other ? null : {
      mode: 'sugerir', priority: 2, pillar: 'treino', title: `${mine.muscle} ainda descansando`, note: `${other.title} pega músculos já descansados.`,
      why: [{ text: `${mine.muscle} em cerca de ${Math.round(mine.value * 100)}% pelo tempo desde a última vez.`, from: 'estimado' }],
      benefit: 'Você treina hoje sem repetir o mesmo músculo.', unknown: 'É uma conta de horas e séries, não uma medida do corpo.',
      options: [{ label: `Fazer ${other.title}`, act: { type: 'trocar', sheet: other.id } }, KEEP],
    };
  },
  barreira: (i) => {
    const last = [...i.tries].filter((t) => t.date < i.date).sort((a, b) => b.date.localeCompare(a.date)).slice(0, 2);
    const told = i.feelings.filter((f) => f.barrier && ago(i.date, f.id) >= 0 && ago(i.date, f.id) < 14).sort((a, b) => b.id.localeCompare(a.id))[0];
    if (told && i.plan) {
      const how: Partial<Record<Barrier, [string, string, Option]>> = {
        tempo: ['Hoje, a versão curta', 'Você disse que faltou tempo.', { label: 'Fazer em 25 min', act: { type: 'curta', minutes: 25 } }],
        energia: ['Hoje, a versão leve', 'Você disse que faltou energia.', { label: 'Treinar mais leve', act: { type: 'leve', cut: 30 } }],
        vontade: ['Comece por 20 minutos', 'Você disse que faltou vontade. Se não engatar, pode parar.', { label: 'Começar por 20 min', act: { type: 'curta', minutes: 20 } }],
      };
      const h = told.barrier && how[told.barrier];
      return h ? { mode: 'sugerir', priority: 2, pillar: 'rotina', title: h[0], note: h[1], why: [{ text: h[1], from: 'informado' }], benefit: 'Voltar pequeno é mais fácil do que voltar inteiro.', options: [h[2], REST, KEEP] } : null;
    }
    if (told || last.length < 2 || last.some((t) => t.done)) return null;
    return {
      mode: 'perguntar', priority: 2, pillar: 'rotina', title: 'O que pesou mais?', note: 'Dois treinos seguidos não aconteceram. Sem cobrança: é para ajustar o plano.',
      why: last.map((t) => ({ text: `${DAY[weekdayOf(t.date)]}: treino no plano, sem registro.`, from: 'registrado' as const })), benefit: 'A próxima sugestão já vem no tamanho certo.', unknown: 'Pode ter havido treino que você não anotou.',
      options: ([['tempo', 'Faltou tempo'], ['energia', 'Faltou energia'], ['vontade', 'Faltou vontade'], ['outra', 'Outra coisa']] as [Barrier, string][]).map(([barrier, label]) => ({ label, act: { type: 'barreira', barrier } })),
    };
  },
  provas: (i) => {
    const exam = i.upcoming.filter((e) => EXAM.test(e.title)).sort((a, b) => a.date.localeCompare(b.date)).pop();
    if (!exam || (i.focusUntil ?? '') >= i.date || !i.on.treino) return null;
    return {
      mode: 'perguntar', priority: 2, pillar: 'rotina', title: 'Semana de manutenção?', note: `${exam.title} vem aí. Os treinos podem ficar curtos até lá.`,
      why: [{ text: `${exam.title}, ${DAY[weekdayOf(exam.date)]}.`, from: 'registrado' }], benefit: 'Dá para manter o que você ganhou com menos treino por um tempo curto.', unknown: 'Só você sabe o tamanho dessa semana.',
      options: [{ label: 'Encurtar até lá', act: { type: 'foco', until: exam.date } }, KEEP],
    };
  },
  manutencao: (i) => !i.plan || (i.focusUntil ?? '') < i.date || usualMinutes(i.plan).minutes <= 30 ? null : {
    mode: 'sugerir', priority: 2, pillar: 'rotina', title: 'Meia hora resolve hoje', note: 'Semana de manutenção: só o principal da ficha.',
    why: [{ text: 'Você escolheu treinos curtos nesta semana.', from: 'informado' }], benefit: 'Segura o que você ganhou e devolve tempo para estudar e dormir.',
    options: [{ label: 'Fazer em 30 min', act: { type: 'curta', minutes: 30 } }, REST, KEEP],
  },
  perdido: (i) => {
    const y = addDaysIso(i.date, -1);
    if (i.plan || i.trainedToday || !i.tries.some((t) => t.date === y && !t.done) || i.minute > 18 * 60) return null;
    return {
      mode: 'sugerir', priority: 2, pillar: 'treino', title: 'Ontem não deu. Tudo certo', note: 'A mesma ficha continua sendo a próxima. Nada acumula.',
      why: [{ text: 'Havia treino ontem no plano, sem registro.', from: 'registrado' }, { text: 'Hoje está livre.', from: 'registrado' }], benefit: 'Treinar hoje mantém a semana inteira sem dobrar nada.',
      options: [{ label: 'Treinar hoje', act: { type: 'mover', date: i.date } }, { label: 'Seguir o plano', act: { type: 'manter' } }],
    };
  },
  cedo: (i) => {
    if (!i.on.sono || i.minute < 18 * 60) return null;
    const first = i.tomorrow.length ? Math.min(...i.tomorrow.map((e) => e.start)) : null;
    const e = earlierBed({ firstMin: first, bedMin: i.bedMin, wakeMin: i.wakeMin, goalMin: i.sleepGoalMin });
    return !e || busyNight(i, e.bed, e.wake) ? null : {
      mode: 'sugerir', priority: 2, pillar: 'sono', title: `Cama às ${fmtHM(e.bed)} hoje`, note: `Amanhã começa às ${fmtHM(first!)}.`,
      why: [{ text: `Primeiro compromisso às ${fmtHM(first!)}.`, from: 'registrado' }, { text: `Sua meta é dormir ${fmtDur(i.sleepGoalMin)}.`, from: 'informado' }], benefit: 'Protege a noite antes de um dia que começa cedo.',
      unknown: 'Conta uma hora para se arrumar e sair.', options: [{ label: 'Ver a noite', act: { type: 'abrir', route: '/sono' } }, { label: 'Já sei', act: { type: 'manter' } }],
    };
  },
  noites: (i) => {
    const week = i.nights.filter((n) => { const d = ago(i.date, n.date); return d >= 0 && d < 7; });
    const short = week.filter((n) => isShort(n.minutes, i.sleepGoalMin)).length;
    return !i.on.sono || i.minute < 18 * 60 || week.length < 4 || short < 3 || busyNight(i) ? null : {
      mode: 'sugerir', priority: 2, pillar: 'sono', title: `Hoje, luz baixa às ${fmtHM((i.bedMin - P.wind + 1440) % 1440)}`, note: `${short} noites curtas nesta semana.`,
      why: [{ text: `${short} de ${week.length} noites ficaram mais de 1h30 abaixo da sua meta.`, from: week.some((n) => n.watch) ? 'estimado' : 'informado' }], benefit: 'Uma noite inteira ajuda mais que cortar o treino de amanhã.',
      unknown: `${7 - week.length ? `Faltam ${plural(7 - week.length, 'noite', 'noites')} na conta.` : 'Sua necessidade real de sono pode ser outra.'}`,
      options: [{ label: 'Ver a noite', act: { type: 'abrir', route: '/sono' } }, { label: 'Hoje não dá', act: { type: 'manter' } }],
    };
  },
  proteina: (i) => !i.on.dieta || !i.trainedToday || !i.food || i.food.meals < 2 || i.food.proteinLeft < P.protein || i.minute < 17 * 60 ? null : {
    mode: 'sugerir', priority: 3, pillar: 'comida', title: `Faltam ${Math.round(i.food.proteinLeft)} g de proteína`, note: 'Tem prato pronto para fechar o dia.',
    why: [{ text: 'Você treinou hoje.', from: 'registrado' }, { text: `${i.food.meals} refeições anotadas.`, from: 'estimado' }], benefit: 'O total do dia ajuda o músculo a se recompor.', unknown: 'Se comeu algo sem anotar, talvez já tenha fechado.',
    options: [{ label: 'Ver pratos', act: { type: 'abrir', route: '/dieta' } }, { label: 'Hoje não', act: { type: 'manter' } }],
  },
  diafraco: (i) => {
    for (const day of i.trainingDays) {
      const t = i.tries.filter((x) => weekdayOf(x.date) === day && x.date < i.date);
      const done = t.filter((x) => x.done).length;
      if (t.length < P.minTries || (done + 1) / (t.length + 2) >= P.weakDay) continue;
      const free = ([1, 2, 3, 4, 5, 6, 0] as Weekday[]).filter((d) => !i.trainingDays.includes(d));
      const used = (d: Weekday) => i.history.filter((h) => weekdayOf(h.date) === d).length;
      const to = free.sort((a, b) => used(b) - used(a))[0];
      if (to === undefined) return null;
      return {
        mode: 'perguntar', priority: 3, pillar: 'rotina', title: `Trocar ${DAY[day]} por ${DAY[to]}?`, note: `${DAY[day][0].toUpperCase()}${DAY[day].slice(1)} quase nunca cabe.`,
        why: [{ text: `${done} de ${t.length} treinos de ${DAY[day]} aconteceram.`, from: 'registrado' }, ...(used(to) ? [{ text: `Você já treinou ${plural(used(to), 'vez', 'vezes')} em ${DAY[to]}.`, from: 'registrado' as const }] : [])],
        benefit: 'O plano passa a caber na sua semana de verdade.', unknown: 'O motivo pode ter sido passageiro.',
        options: [{ label: `Trocar por ${DAY[to]}`, act: { type: 'dia', from: day, to } }, KEEP],
      };
    }
    return null;
  },
  plato: (i) => {
    const stuck = i.lifts.find((l) => l.scores.length >= 6 && l.days >= 28 && Math.max(...l.scores.slice(-4)) <= Math.max(...l.scores.slice(0, -4)));
    if (!stuck) return null;
    const nights = i.nights.filter((n) => ago(i.date, n.date) < 28);
    const short = nights.length >= 10 && median(nights.map((n) => n.minutes)) < i.sleepGoalMin - 45;
    const missed = i.tries.length >= 6 && i.tries.filter((t) => t.done).length / i.tries.length < 0.6;
    return {
      mode: 'sugerir', priority: 3, pillar: 'treino', title: `${stuck.name} parou de subir`, note: missed ? 'Antes de trocar o exercício, olhe a frequência.' : short ? 'Antes de trocar o exercício, olhe o sono.' : 'Vale mudar as repetições ou as séries dele.',
      why: [{ text: `${stuck.scores.length} treinos em ${stuck.days} dias, sem marca nova nos últimos 4.`, from: 'registrado' }, ...(missed ? [{ text: 'Menos de 6 em cada 10 treinos aconteceram.', from: 'registrado' as const }] : []), ...(short ? [{ text: 'Noites abaixo da sua meta no último mês.', from: 'estimado' as const }] : [])],
      benefit: 'Mexer na causa certa evita trocar a ficha à toa.', unknown: 'Mudança de máquina ou de amplitude também muda o número.',
      options: [{ label: short && !missed ? 'Ver o sono' : 'Ver a ficha', act: { type: 'abrir', route: short && !missed ? '/sono' : '/treino' } }, { label: 'Deixar assim', act: { type: 'manter' } }],
    };
  },
  semanas: (i) => {
    if (!i.plan || i.decisions.some((d) => d.key === 'semanas' && ago(i.date, d.date) < P.longQuiet)) return null;
    const weeks = Array.from({ length: P.loadWeeks }, (_, w) => i.history.filter((h) => { const d = ago(i.date, h.date); return d > w * 7 && d <= (w + 1) * 7 && h.sets > 0; }));
    const sets = weeks.map((w) => w.reduce((n, h) => n + h.sets, 0)); const mean = sets.reduce((a, b) => a + b, 0) / sets.length;
    if (weeks.some((w) => w.length < 3) || sets.some((n) => n < mean * 0.7)) return null;
    return {
      mode: 'sugerir', priority: 3, pillar: 'treino', title: `${P.loadWeeks} semanas sem aliviar`, note: 'Uma semana com menos séries ajuda a recuperar antes de subir de novo.',
      why: [{ text: `Cerca de ${Math.round(mean)} séries por semana, sem nenhuma semana leve.`, from: 'registrado' }], benefit: 'Você descansa sem parar de treinar.',
      unknown: 'Se você se sente bem e a carga ainda sobe, pode seguir.', options: [{ label: 'Treinar mais leve hoje', act: { type: 'leve', cut: 30 } }, KEEP],
    };
  },
  mais: (i) => {
    const last = [...i.tries].filter((t) => t.date < i.date).sort((a, b) => b.date.localeCompare(a.date)).slice(0, 8);
    const tired = i.feelings.some((f) => ago(i.date, f.id) >= 0 && ago(i.date, f.id) < 7 && (f.energy === 1 || f.signal || f.strain === 3));
    if (last.length < 8 || last.filter((t) => t.done).length < 7 || tired || i.trainingDays.length >= 5 || (i.focusUntil ?? '') >= i.date) return null;
    const to = ([1, 3, 5, 2, 4, 6, 0] as Weekday[]).find((d) => !i.trainingDays.includes(d))!;
    return {
      mode: 'perguntar', priority: 3, pillar: 'rotina', title: 'Quer um dia a mais?', note: 'Os treinos de hoje já cabem na sua semana. Só se você quiser.',
      why: [{ text: `${last.filter((t) => t.done).length} dos últimos 8 treinos aconteceram.`, from: 'registrado' }], benefit: 'Mais um estímulo na semana, com espaço para descansar.', unknown: 'Manter também é um ótimo plano.',
      options: [{ label: `Somar ${DAY[to]}`, act: { type: 'dia', to } }, { label: 'Está bom assim', act: { type: 'manter' } }],
    };
  },
};
/** Mudam o treino de hoje: depois de a pessoa aceitar uma versão, o plano fica quieto. */
const TODAY = new Set(['jogo', 'volta', 'tempo', 'cansaco', 'carga', 'descansada', 'manutencao', 'semanas']);

/** Uma escolha vale o dia. Dispensar cala o assunto por uma semana; duas vezes seguidas, por quatro. */
function silent(i: BrainInput, key: string, priority: number): boolean {
  const mine = i.decisions.filter((d) => d.key === key).sort((a, b) => b.at - a.at);
  if (!mine.length) return false;
  if (mine[0].date === i.date) return true;
  if (priority === 1) return false;
  const days = ago(i.date, mine[0].date);
  const no = (d?: Decision) => d?.choice === 'dispensar';
  if (no(mine[0]) && days < (no(mine[1]) ? P.longQuiet : P.quiet)) return true;
  return priority === 3 && days < P.quiet;
}

/** Todas as propostas válidas agora, da mais importante para a menos. */
export function proposals(i: BrainInput): Proposal[] {
  const settled = i.plan?.adapted || i.decisions.some((d) => d.date === i.date && TODAY.has(d.key));
  const sick = vetoed(feelingOf(i));
  const spoke = i.decisions.some((d) => d.date === i.date);
  const score = learned(i);
  return Object.entries(rules).flatMap(([key, rule]) => {
    if (settled && (TODAY.has(key) || (key === 'barreira' && i.plan))) return [];
    const p = rule(i);
    if (!p || (sick && p.priority > 1) || (p.priority === 3 && spoke) || silent(i, key, p.priority)) return [];
    if (!p.options.length || p.mode !== 'sugerir') return [{ key, ...p }];
    // Entre as saídas possíveis, a que mais virou treino com esta pessoa vem antes. Manter e descansar ficam no fim.
    const fixed = (o: Option) => o.act.type === 'manter' || o.act.type === 'descansar';
    const rate = (o: Option) => { const s = score[o.act.type]; return s && s.known >= 3 ? (s.done + 1) / (s.known + 2) : 0.5; };
    const ranked = p.options.map((o, n) => ({ o, n })).sort((a, b) => Number(fixed(a.o)) - Number(fixed(b.o)) || rate(b.o) - rate(a.o) || a.n - b.n).map((x) => x.o);
    return [{ key, ...p, options: ranked }];
  }).sort((a, b) => a.priority - b.priority);
}
/** O que mostrar agora. `null` é uma resposta boa: não há nada útil para mudar. */
export const think = (i: BrainInput): Proposal | null => proposals(i)[0] ?? null;

export type Outcome = 'feito' | 'nao' | 'aguardando' | 'desconhecido';
/** O que aconteceu depois da escolha. Falta de registro não vira fracasso. */
export function outcomeOf(d: Decision, i: Pick<BrainInput, 'date' | 'history' | 'tries'>): Outcome | null {
  const t = d.act?.type;
  if (t !== 'leve' && t !== 'curta' && t !== 'encaixar' && t !== 'mover' && t !== 'trocar') return null;
  const day = d.act!.type === 'mover' ? (d.act as { date: string }).date : d.date;
  if (i.history.some((h) => h.date === day)) return 'feito';
  if (day >= i.date) return 'aguardando';
  return i.tries.some((x) => x.date === day) ? 'nao' : 'desconhecido';
}
/** Quantas vezes cada saída virou treino. Só conta o que se sabe. */
export function learned(i: Pick<BrainInput, 'date' | 'history' | 'tries' | 'decisions'>): Partial<Record<Act['type'], { done: number; known: number }>> {
  const out: Partial<Record<Act['type'], { done: number; known: number }>> = {};
  for (const d of i.decisions) {
    const o = outcomeOf(d, i);
    if (!d.act || (o !== 'feito' && o !== 'nao')) continue;
    const s = (out[d.act.type] ??= { done: 0, known: 0 });
    s.known += 1; if (o === 'feito') s.done += 1;
  }
  return out;
}

export interface Axis { key: string; label: string; reading: string; facts: Fact[]; have: number; of: number; limit: string }
/** O retrato de hoje em seis eixos, sem nota geral. Cada um diz de onde veio e o que não dá para saber. */
export function readState(i: BrainInput): Axis[] {
  const within = (d: string, n: number) => ago(i.date, d) >= 0 && ago(i.date, d) < n;
  const out: Axis[] = [];
  const nights = i.nights.filter((n) => within(n.date, 7)); const month = i.nights.filter((n) => within(n.date, 28));
  if (i.on.sono) {
    const avg = nights.length ? nights.reduce((s, n) => s + n.minutes, 0) / nights.length : 0;
    const from: Origin = nights.some((n) => n.watch) ? 'estimado' : 'informado';
    out.push({
      key: 'sono', label: 'Sono', have: nights.length, of: 7,
      reading: !nights.length ? 'Sem noites anotadas' : nights.length < 3 ? 'Ainda conhecendo' : avg >= i.sleepGoalMin - 30 ? 'Perto da sua meta' : avg >= i.sleepGoalMin - P.shortNight ? 'Um pouco abaixo da meta' : 'Bem abaixo da meta',
      facts: [...(nights.length ? [{ text: `Média de ${fmtDur(Math.round(avg))} nesta semana.`, from }] : []), ...(month.length >= 14 ? [{ text: `Seu normal em 28 dias: ${fmtDur(Math.round(median(month.map((n) => n.minutes))))}.`, from }] : [])],
      limit: 'Fases do sono do relógio não mudam o plano: o erro é grande demais.',
    });
  }
  if (i.on.treino) {
    const sum = (a: number, b: number) => i.history.filter((h) => { const d = ago(i.date, h.date); return d >= a && d < b; }).reduce((s, h) => s + h.sets, 0);
    const past = [7, 14, 21, 28].map((a) => sum(a, a + 7)).filter((n) => n > 0); const now = sum(0, 7);
    const resting = (i.sheets.map((s) => s.weakest).filter((w) => w && w.value < P.restedMuscle) as { muscle: string; value: number }[]).map((w) => w.muscle);
    out.push({
      key: 'demanda', label: 'Carga de treino', have: past.length, of: 4,
      reading: past.length < 3 ? 'Ainda conhecendo' : now >= median(past) * P.overload ? 'Acima do seu normal' : now < median(past) * 0.6 ? 'Abaixo do seu normal' : 'No seu normal',
      facts: [{ text: `${plural(now, 'série', 'séries')} nos últimos 7 dias.`, from: 'registrado' }, ...(past.length >= 3 ? [{ text: `Seu normal: ${Math.round(median(past))} por semana.`, from: 'registrado' as const }] : []), ...(resting.length ? [{ text: `Descansando: ${[...new Set(resting)].join(', ').toLowerCase()}.`, from: 'estimado' as const }] : [])],
      limit: 'Séries mostram o que foi feito, não o cansaço do músculo.',
    });
    const seen = i.lifts.filter((l) => l.scores.length >= 3);
    const up = seen.filter((l) => l.scores[l.scores.length - 1] > l.scores[0]).length;
    out.push({
      key: 'funcao', label: 'Força', have: Math.min(seen.length, 5), of: 5,
      reading: !seen.length ? 'Ainda conhecendo' : up >= seen.length * 0.6 ? 'Subindo' : up ? 'Estável' : 'Parada',
      facts: seen.length ? [{ text: `${up} de ${plural(seen.length, 'exercício', 'exercícios')} acima do começo.`, from: 'registrado' }] : [{ text: 'Precisa de 3 treinos do mesmo exercício.', from: 'desconhecido' }],
      limit: 'Só compara o mesmo exercício com ele mesmo.',
    });
  }
  const said = i.feelings.filter((f) => within(f.id, 7) && f.energy); const low = said.filter((f) => f.energy === 1).length;
  out.push({
    key: 'recursos', label: 'Disposição', have: said.length, of: 7,
    reading: said.length < 3 ? 'Ainda conhecendo' : low >= said.length / 2 ? 'Cansaço repetido' : low ? 'Oscilando' : 'Boa',
    facts: said.length ? [{ text: `Cansaço em ${low} de ${plural(said.length, 'resposta', 'respostas')}.`, from: 'informado' }] : [{ text: 'Nenhuma resposta nesta semana.', from: 'desconhecido' }],
    limit: 'Vem só do que você conta. O que você sente vale mais que o relógio.',
  });
  if (i.on.dieta) {
    out.push({
      key: 'comida', label: 'Alimentação', have: i.food?.meals ?? 0, of: 4, reading: !i.food?.meals ? 'Sem registro hoje' : i.food.proteinLeft < 10 ? 'Proteína fechada' : 'Em andamento',
      facts: i.food?.meals ? [{ text: i.food.proteinLeft > 0 ? `Faltam ${Math.round(i.food.proteinLeft)} g de proteína.` : 'Meta de proteína cumprida.', from: 'estimado' }] : [{ text: 'Sem anotação não quer dizer sem comer.', from: 'desconhecido' }],
      limit: 'O app não mede a energia guardada no corpo.',
    });
  }
  const tries = i.tries.filter((t) => within(t.date, 28)); const done = tries.filter((t) => t.done).length;
  if (i.on.treino) out.push({
    key: 'rotina', label: 'Rotina', have: tries.length, of: i.trainingDays.length * 4,
    reading: tries.length < 4 ? 'Ainda conhecendo' : done / tries.length >= 0.75 ? 'O plano cabe na semana' : done / tries.length >= 0.45 ? 'Cabe às vezes' : 'O plano está grande demais',
    facts: tries.length ? [{ text: `${done} de ${plural(tries.length, 'treino marcado aconteceu', 'treinos marcados aconteceram')} em 4 semanas.`, from: 'registrado' }] : [{ text: 'Sem dias de treino para comparar.', from: 'desconhecido' }],
    limit: 'Dia sem abrir o app conta como desconhecido, não como falta.',
  });
  return out;
}
