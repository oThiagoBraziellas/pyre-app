import type { Gear, Move } from '@/engines/montar';
import type { PlanExercise, WorkoutTemplate } from '@/engines/types';
import { EXERCISES, type CatalogExercise, type Equip } from './exercises';

export { EQUIPS, EXERCISES, type CatalogExercise, type Equip } from './exercises';

export const exerciseByKey = (k: string) => EXERCISES.find((e) => e.key === k);
export const exerciseByName = (n: string) => EXERCISES.find((e) => e.name === n);
/** "10 repetições", "45 s" ou "30 min", conforme o exercício. */
export const amount = (name: string, n: number, short?: boolean) => {
  const unit = exerciseByName(name)?.unit;
  return unit ? `${n} ${unit}` : short ? String(n) : `${n} repetições`;
};

// O que cada exercício pede. Barra, máquina, polia e acessório só na academia; cadeira de casa não conta como aparelho.
const PER_EQUIP: Partial<Record<Equip, Gear[]>> = { Halteres: ['halteres'], Elástico: ['elastico'], Kettlebell: ['kettlebell'], 'Peso do corpo': [] };
const list = (s: string) => new Set(s.split(' '));
const BAR = list('barra-fixa barra-supinada remada-invertida barra-neutra barra-comando barra-negativa barra-l barra-toalha barra-escapular suspensao-ativa suspensao-passiva elevacao-pernas-barra elevacao-joelhos-barra');
const BENCH = list('supino-halteres supino-inclinado supino-declinado-halteres crucifixo crucifixo-inclinado pullover remada-unilateral desenvolvimento arnold elevacao-t rosca-inclinada triceps-frances triceps-coice triceps-testa-halteres triceps-testa-halter tate-press subida-banco bulgaro elevacao-pelvica-halter elevacao-pelvica-elastico puxada-elastico');
const GYM = list('paralelas l-sit nordico dragon-flag abdominal-declinado elevacao-pernas-apoio elevacao-joelhos-cadeira parada-mao sissy-squat corrida caminhada triceps-banco');
const HARD = list('flexao-arqueiro flexao-maquina-escrever flexao-explosiva flexao-pike-elevada parada-mao-parede parada-mao caminhada-parede barra-comando barra-l barra-toalha barra-carga barra-supinada-carga paralelas-carga flexao-carga pistol agachamento-camarao agachamento-caixa-unilateral sissy-squat nordico dragon-flag l-sit canoa-balanco prancha-copenhague agachamento-overhead');
export const toMove = (e: CatalogExercise): Move => ({ key: e.key, muscle: e.muscle, compound: e.compound, equip: e.equip, reps: e.reps, restSec: e.restSec, unit: e.unit, hard: HARD.has(e.key),
  needs: GYM.has(e.key) ? ['academia'] : [...(PER_EQUIP[e.equip] ?? ['academia' as const]), ...(BAR.has(e.key) ? ['barra-fixa' as const] : []), ...(BENCH.has(e.key) ? ['banco' as const] : [])] });
export const MOVES = EXERCISES.map(toMove);
/** Dá para fazer em casa sem comprar nada. */
export const AT_HOME = new Set<string>(MOVES.filter((m) => !m.needs.length).map((m) => m.key));

/** Do mais fácil ao mais difícil, só com o corpo. O alvo vale para três séries. */
export const LADDERS: { id: string; title: string; steps: [key: string, goal: number][] }[] = [
  { id: 'flexao', title: 'Flexão', steps: [['flexao-parede', 15], ['flexao-inclinada', 12], ['flexao-joelhos', 12], ['flexao', 15], ['flexao-diamante', 12], ['flexao-arqueiro', 8]] },
  { id: 'barra', title: 'Barra fixa', steps: [['suspensao-ativa', 30], ['barra-escapular', 10], ['remada-invertida', 12], ['barra-negativa', 5], ['barra-supinada', 8], ['barra-fixa', 8], ['barra-l', 6]] },
  { id: 'pernas', title: 'Agachamento em uma perna', steps: [['agachamento-livre-peso', 20], ['avanco-cruzado', 12], ['agachamento-cossaco', 10], ['pistol-apoiado', 8], ['agachamento-caixa-unilateral', 8], ['pistol', 6]] },
  { id: 'ombro', title: 'Parada de mão', steps: [['flexao-pike', 12], ['flexao-pike-elevada', 10], ['caminhada-parede', 6], ['parada-mao-parede', 6], ['parada-mao', 5]] },
  { id: 'abdomen', title: 'Tronco firme', steps: [['prancha', 45], ['inseto-morto', 12], ['prancha-toque-ombro', 20], ['canoa', 30], ['elevacao-pernas-barra', 10], ['dragon-flag', 5]] },
  { id: 'gluteos', title: 'Ponte', steps: [['ponte-gluteo', 20], ['ponte-marcha', 16], ['ponte-unilateral', 12], ['elevacao-pelvica-halter', 12]] },
];

let seq = 0;
export function toPlanExercise(e: CatalogExercise, sets = 3, loadFactor = 1): PlanExercise {
  seq += 1;
  return {
    id: `${e.key}-${Date.now().toString(36)}-${seq}`, name: e.name, muscle: e.muscle, compound: e.compound,
    sets: Array.from({ length: sets }, () => ({ weightKg: e.kg === null ? null : loadFactor === 1 ? e.kg : Math.max(1, Math.round(e.kg * loadFactor / 2.5) * 2.5 || 1), reps: e.reps, restSec: e.restSec })),
    repsLabel: e.kg === null && !e.unit ? 'PC' : undefined,
  };
}

const workMin = (e: PlanExercise, reps: number) => { const unit = exerciseByName(e.name)?.unit; return unit === 'min' ? reps : unit === 's' ? reps / 60 : 1; };
const estMin = (ex: PlanExercise[]) => Math.round(ex.reduce((a, e) => a + e.sets.reduce((b, s) => b + workMin(e, s.reps) + s.restSec / 60, 0), 0) + 5);

export { estMin as estimateMinutes };

export type Place = 'academia' | 'casa';
export type Experience = 'iniciante' | 'intermediario' | 'avancado';
export interface Program { id: string; title: string; note: string; place: Place; days: number; type?: 'musculacao' | 'corrida' | 'esportes'; sheets: [title: string, exercises: [key: string, sets: number][]][] }

/** Programas prontos. Cada ficha vira uma letra da rotação. */
export const PROGRAMS: Program[] = [
  { id: 'abc', title: 'ABC clássico', note: 'Um dia para cada parte do corpo', place: 'academia', days: 3, type: 'musculacao', sheets: [
    ['Peito e Ombro', [['supino', 4], ['supino-inclinado', 3], ['desenvolvimento', 3], ['elevacao-lateral', 3], ['triceps-frances', 3]]],
    ['Costas e Bíceps', [['barra-fixa', 4], ['remada-curvada', 4], ['puxada-alta', 3], ['remada-unilateral', 3], ['rosca-direta', 3], ['rosca-martelo', 3]]],
    ['Pernas', [['agachamento', 4], ['stiff', 3], ['bulgaro', 3], ['elevacao-pelvica', 3], ['panturrilha', 4], ['abdominal', 3]]]] },
  { id: 'corpo-todo', title: 'Corpo todo', note: 'Para começar ou voltar, só com o essencial', place: 'academia', days: 3, sheets: [
    ['Corpo todo 1', [['leg-press', 3], ['supino-maquina', 3], ['puxada-alta', 3], ['desenvolvimento-maquina', 2], ['prancha', 3]]],
    ['Corpo todo 2', [['agachamento-goblet', 3], ['remada-baixa', 3], ['supino-halteres', 3], ['flexora', 3], ['abdominal', 3]]]] },
  { id: 'superior-inferior', title: 'Superior e inferior', note: 'Cada músculo duas vezes na semana', place: 'academia', days: 4, sheets: [
    ['Superior força', [['supino', 4], ['remada-curvada', 4], ['desenvolvimento', 3], ['puxada-alta', 3], ['triceps-corda', 3], ['rosca-direta', 3]]],
    ['Inferior força', [['agachamento', 4], ['stiff', 4], ['leg-press', 3], ['panturrilha', 4], ['prancha', 3]]],
    ['Superior volume', [['supino-inclinado', 4], ['remada-baixa', 4], ['elevacao-lateral', 4], ['voador', 3], ['rosca-martelo', 3], ['triceps-testa', 3]]],
    ['Inferior volume', [['hack', 4], ['flexora', 4], ['extensora', 3], ['elevacao-pelvica', 3], ['panturrilha-sentada', 4], ['abdominal-infra', 3]]]] },
  { id: 'empurrar-puxar', title: 'Empurrar, puxar, pernas', note: 'Separado pelo tipo de movimento', place: 'academia', days: 6, sheets: [
    ['Empurrar', [['supino', 4], ['desenvolvimento', 3], ['supino-inclinado', 3], ['elevacao-lateral', 4], ['triceps-corda', 3], ['triceps-frances', 3]]],
    ['Puxar', [['terra', 3], ['puxada-alta', 4], ['remada-baixa', 3], ['face-pull', 3], ['rosca-direta', 3], ['rosca-inclinada', 3]]],
    ['Pernas', [['agachamento', 4], ['leg-press', 3], ['flexora', 4], ['extensora', 3], ['panturrilha', 4], ['prancha', 3]]]] },
  { id: 'gluteos', title: 'Glúteos e pernas', note: 'Duas fichas de pernas e uma de cima', place: 'academia', days: 3, sheets: [
    ['Glúteos', [['elevacao-pelvica', 4], ['agachamento-sumo', 3], ['coice-cabo', 3], ['abdutora', 4], ['prancha-lateral', 3]]],
    ['Superior', [['puxada-alta', 3], ['supino-halteres', 3], ['remada-baixa', 3], ['elevacao-lateral', 3], ['triceps-corda', 3]]],
    ['Pernas completas', [['agachamento', 4], ['stiff', 4], ['bulgaro', 3], ['extensora', 3], ['panturrilha', 4]]]] },
  { id: 'casa', title: 'Casa sem aparelho', note: 'Só o peso do corpo', place: 'casa', days: 3, type: 'musculacao', sheets: [
    ['Superior em casa', [['flexao', 4], ['triceps-cadeira', 3], ['flexao-diamante', 3], ['superman', 3], ['prancha', 3]]],
    ['Pernas em casa', [['agachamento-livre-peso', 4], ['avanco-salto', 3], ['ponte-gluteo', 4], ['cadeirinha', 3], ['quatro-apoios', 3]]],
    ['Corpo todo em casa', [['burpee', 4], ['flexao-inclinada', 3], ['agachamento-salto', 3], ['escalador', 3], ['bicicleta', 3]]]] },
  { id: 'atleta', title: 'Potência para esportes', note: 'Força, salto e tronco firme', place: 'academia', days: 3, type: 'esportes', sheets: [
    ['Potência e Pernas', [['agachamento', 4], ['bulgaro', 3], ['swing', 3], ['salto-caixa', 3], ['prancha', 3]]],
    ['Superiores', [['supino', 4], ['barra-fixa', 4], ['desenvolvimento', 3], ['remada-unilateral', 3]]],
    ['Posterior e Core', [['terra', 4], ['elevacao-pelvica', 3], ['abdominal', 3], ['cardio', 4]]]] },
  { id: 'corrida', title: 'Corrida com força', note: 'Corrida leve, força e intervalado', place: 'casa', days: 3, type: 'corrida', sheets: [
    ['Corrida contínua', [['corrida', 1], ['alongamento', 1], ['posterior-pe', 2]]],
    ['Força para corrida', [['agachamento-goblet', 3], ['avanco', 3], ['panturrilha', 3], ['prancha', 3]]],
    ['Intervalado', [['cardio', 6], ['joelho-alto', 4], ['swing', 3], ['alongamento', 1]]]] },
  { id: 'casa-inicio', title: 'Casa para começar', note: 'Movimentos simples, no seu ritmo', place: 'casa', days: 3, sheets: [
    ['Primeiros passos 1', [['agachamento-livre-peso', 3], ['flexao-parede', 3], ['ponte-gluteo', 3], ['inseto-morto', 2], ['perdigueiro', 2]]],
    ['Primeiros passos 2', [['avanco-lateral', 3], ['flexao-inclinada', 3], ['remada-toalha', 3], ['hidrante', 2], ['prancha', 3]]]] },
  { id: 'casa-halteres', title: 'Casa com halteres', note: 'Um par de halteres e espaço no chão', place: 'casa', days: 3, sheets: [
    ['Empurrar com halteres', [['desenvolvimento-em-pe', 4], ['flexao', 3], ['elevacao-lateral', 3], ['triceps-frances-unilateral', 3], ['russo-halter', 3]]],
    ['Puxar com halteres', [['remada-halteres', 4], ['posterior-ombro', 3], ['rosca-alternada', 3], ['rosca-martelo', 3], ['encolhimento', 3]]],
    ['Pernas com halteres', [['agachamento-afundo', 4], ['stiff-halteres', 4], ['avanco-lateral-halteres', 3], ['ponte-halter', 3], ['panturrilha', 4]]]] },
  { id: 'casa-elastico', title: 'Casa com elástico', note: 'Cabe na mochila', place: 'casa', days: 3, sheets: [
    ['Cima com elástico', [['remada-elastico', 4], ['flexao', 3], ['abertura-elastico', 3], ['face-pull-elastico', 3], ['pallof-elastico', 3]]],
    ['Baixo com elástico', [['agachamento-elastico', 4], ['ponte-elastico', 4], ['caminhada-lateral-elastico', 3], ['coice-elastico', 3], ['concha', 3]]]] },
  { id: 'calistenia', title: 'Calistenia', note: 'Barra fixa, chão e controle do corpo', place: 'casa', days: 4, sheets: [
    ['Puxar', [['barra-fixa', 4], ['barra-supinada', 3], ['remada-invertida', 3], ['barra-escapular', 3], ['elevacao-joelhos-barra', 3]]],
    ['Empurrar', [['flexao-pike', 4], ['flexao', 4], ['flexao-diamante', 3], ['flexao-escapular', 3], ['prancha-toque-ombro', 3]]],
    ['Pernas e tronco', [['pistol-apoiado', 3], ['agachamento-cossaco', 3], ['ponte-unilateral', 3], ['panturrilha-unilateral', 4], ['canoa', 3]]]] },
  { id: 'hiit-casa', title: 'Suor em casa', note: 'Circuitos curtos, sem aparelho', place: 'casa', days: 3, sheets: [
    ['Circuito 1', [['cardio', 4], ['agachamento-livre-peso', 4], ['escalador', 4], ['meio-burpee', 4], ['prancha', 4]]],
    ['Circuito 2', [['joelho-alto', 4], ['salto-patinador', 4], ['flexao-joelhos', 4], ['sprawl', 4], ['bicicleta', 4]]]] },
  { id: 'mobilidade', title: 'Mobilidade', note: 'Quinze minutos para soltar o corpo', place: 'casa', days: 2, sheets: [
    ['Mobilidade', [['gato-vaca', 2], ['cobra', 2], ['flexor-quadril', 2], ['posterior-pe', 2], ['borboleta', 2], ['crianca', 1]]]] },
];

const LETTERS = ['A', 'B', 'C', 'D'] as const;
/** Cargas iniciais para conferir no primeiro treino; a sugestão ajusta a partir do que for feito. */
const FACTOR: Record<Experience, number> = { iniciante: 0.5, intermediario: 1, avancado: 1.2 };
export function programTemplates(p: Program, { priority = [], experience = 'intermediario', sex = 'M' }: { priority?: string[]; experience?: Experience; sex?: 'M' | 'F' } = {}): WorkoutTemplate[] {
  return p.sheets.map(([title, keys], i) => {
    const exercises = keys.map(([k, n]) => {
      const e = exerciseByKey(k)!;
      const extra = !e.unit && priority.some((m) => e.muscle.toLowerCase().startsWith(m.toLowerCase().slice(0, 5))) ? 1 : 0;
      return toPlanExercise(e, Math.max(1, n + extra - (experience === 'iniciante' && n > 3 ? 1 : 0)), FACTOR[experience] * (sex === 'F' ? 0.6 : 1));
    });
    return { id: `tpl-${LETTERS[i].toLowerCase()}`, letter: LETTERS[i], title, muscles: Array.from(new Set(exercises.map((e) => e.muscle))), exercises, estMin: estMin(exercises) };
  });
}

export function defaultTemplates(type: 'musculacao' | 'corrida' | 'esportes', priority: string[], o: { place?: Place; experience?: Experience; sex?: 'M' | 'F' } = {}): WorkoutTemplate[] {
  const p = type === 'musculacao' ? PROGRAMS.find((x) => x.id === (o.place === 'casa' ? 'casa' : o.experience === 'iniciante' ? 'corpo-todo' : 'abc')) : PROGRAMS.find((x) => x.type === type);
  return programTemplates(p!, { priority, ...o });
}
