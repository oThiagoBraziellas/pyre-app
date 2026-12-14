import type { Food, FoodPortion, MealOption } from '@/engines/types';

// Tabela TACO 4ª ed. (Unicamp/NEPA), por 100 g, empacotada no app para funcionar offline.
// eslint-disable-next-line @typescript-eslint/no-require-imports
const raw = require('../../assets/data/taco.json') as Food[] | { foods: Food[] };
export const TACO: Food[] = Array.isArray(raw) ? raw : raw.foods;

const norm = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();

// Busca o primeiro alimento cujo nome contém todas as palavras pedidas.
export function findFood(query: string): Food | undefined {
  const words = norm(query).split(/[\s,]+/).filter(Boolean);
  const hits = TACO.filter((f) => { const n = norm(f.name); return words.every((w) => n.includes(w)); });
  return hits.sort((a, b) => a.name.length - b.name.length)[0];
}
const SYN: Record<string, string> = {
  'carne vermelha': 'carne bovina', carne: 'carne bovina', bife: 'carne bovina', frango: 'frango peito', peixe: 'peixe',
  ovo: 'ovo galinha', ovos: 'ovo galinha', arroz: 'arroz', feijao: 'feijao', pao: 'pao trigo frances', batata: 'batata',
  salada: 'alface', leite: 'leite vaca', cafe: 'cafe infusao', macarrao: 'macarrao', queijo: 'queijo',
};
const STOP = new Set(['de', 'da', 'do', 'com', 'e', 'em', 'a', 'o']);

/** Encontra o alimento da TACO mais próximo de um nome livre (vindo da foto ou do texto). */
export function matchFood(query: string): Food | undefined {
  const q = norm(query).trim();
  const exact = findFood(SYN[q] ?? q);
  if (exact) return exact;
  const words = q.split(/[\s,]+/).filter((w) => w && !STOP.has(w)).map((w) => (w.length > 4 && w.endsWith('s') ? w.slice(0, -1) : w));
  if (!words.length) return undefined;
  let best: { f: Food; score: number } | undefined;
  for (const f of TACO) {
    const n = norm(f.name);
    const score = words.filter((w) => n.includes(w)).length;
    // O nome da TACO começa pelo alimento principal: acertar a primeira palavra vale mais.
    const weighted = score + (n.startsWith(words[0]!) ? 0.5 : 0);
    if (score > 0 && score >= Math.ceil(words.length / 2) && (!best || weighted > best.score || (weighted === best.score && f.name.length < best.f.name.length)))
      best = { f, score: weighted };
  }
  return best?.f;
}

export const foodById = (id: string) => TACO.find((f) => f.id === id);

function portion(query: string, grams: number): FoodPortion | null {
  const food = findFood(query);
  return food ? { food, grams } : null;
}
export function option(id: string, title: string, parts: [string, number][]): MealOption {
  return { id, title, items: parts.map(([q, g]) => portion(q, g)).filter((x): x is FoodPortion => !!x) };
}

// Opções-base usadas para montar o plano e as trocas em 1 toque.
export const MEAL_LIBRARY = {
  cafe: [
    option('cafe-1', 'Pão francês + Ovos + Café com leite', [['pao trigo frances', 100], ['ovo galinha inteiro cozido', 100], ['cafe infusao', 150], ['leite vaca integral po', 25]]),
    option('cafe-2', 'Iogurte + Aveia + Banana', [['iogurte natural', 170], ['aveia flocos', 40], ['banana prata', 90]]),
    option('cafe-3', 'Tapioca + Queijo + Mamão', [['tapioca', 80], ['queijo minas frescal', 50], ['mamao papaia', 150]]),
  ],
  almoco: [
    option('alm-1', 'Frango + Arroz + Feijão + Salada', [['frango peito sem pele grelhado', 150], ['arroz tipo 1 cozido', 150], ['feijao carioca cozido', 100], ['alface', 50], ['tomate com semente cru', 60]]),
    option('alm-2', 'Carne + Arroz + Feijão + Legumes', [['patinho sem gordura grelhado', 130], ['arroz tipo 1 cozido', 150], ['feijao preto cozido', 100], ['cenoura cozida', 60]]),
    option('alm-3', 'Merluza + Batata + Salada', [['merluza file assado', 170], ['batata inglesa cozida', 200], ['alface', 50]]),
  ],
  lanche: [
    option('lan-1', 'Iogurte + Aveia', [['iogurte natural', 170], ['aveia flocos', 30]]),
    option('lan-2', '2 Ovos cozidos + 1 Pão francês', [['ovo galinha inteiro cozido', 100], ['pao trigo frances', 50]]),
    option('lan-3', 'Banana + Pasta de amendoim', [['banana prata', 120], ['amendoim torrado', 20]]),
    option('lan-4', 'Sanduíche de frango', [['pao trigo forma integral', 50], ['frango peito sem pele grelhado', 60]]),
  ],
  jantar: [
    option('jan-1', 'Frango + Batata-doce + Brócolis', [['frango peito sem pele grelhado', 150], ['batata doce cozida', 150], ['brocolis cozido', 80]]),
    option('jan-2', 'Omelete + Arroz + Salada', [['ovo galinha inteiro cozido', 150], ['arroz tipo 1 cozido', 120], ['alface', 50]]),
    option('jan-3', 'Carne moída + Purê + Legumes', [['patinho sem gordura grelhado', 120], ['batata inglesa cozida', 180], ['abobrinha', 80]]),
  ],
};
