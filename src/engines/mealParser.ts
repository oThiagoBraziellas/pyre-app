/**
 * Interpretação local de refeição em texto pt-BR contra a TACO.
 * - Itens separados por vírgula, ';', '+', quebra de linha ou ' e '.
 * - Quantidade: número (150, 1,5) ou por extenso (um/uma, dois/duas … dez, meia/meio),
 *   seguida opcionalmente de unidade: g, kg, ml (1 ml = 1 g), l, ou medida caseira
 *   (fatia 25 g, colher 15 g, xícara 160 g, unidade 100 g).
 * - Número sem unidade = contagem × porção padrão do alimento (ovo 50 g, pão francês 50 g;
 *   outros 100 g). Item sem quantidade = 100 g (salada 80 g).
 * - Casamento: tokens normalizados (sem acento, singular), com sinônimos; cada token precisa
 *   ser prefixo de um token do nome. Exige o 1º token e ≥ metade dos tokens. Desempate: mais
 *   tokens casados, nome que começa pelo 1º token, preparo (grelhado > cozido > cru), nome mais curto, id.
 */
import type { Food, FoodPortion, ParsedMeal } from './types';
import { nutrientsOf } from './dietSwap';
import { normalize } from './localSearch';

const WORD_NUM: Record<string, number> = {
  um: 1, uma: 1, dois: 2, duas: 2, tres: 3, quatro: 4, cinco: 5, seis: 6, sete: 7, oito: 8, nove: 9, dez: 10, meia: 0.5, meio: 0.5,
};
const MASS_UNITS: Record<string, number> = { g: 1, grama: 1, gramas: 1, gr: 1, kg: 1000, quilo: 1000, quilos: 1000, ml: 1, l: 1000, litro: 1000, litros: 1000 };
const HOUSE_UNITS: Record<string, number> = {
  fatia: 25, fatias: 25, colher: 15, colheres: 15, xicara: 160, xicaras: 160, unidade: 100, unidades: 100,
};
/** Sinônimos aplicados ao texto normalizado do item (ordem importa: mais longo primeiro). */
const SYNONYMS: [RegExp, string][] = [
  [/\barroz branco\b/, 'arroz tipo 1 cozido'],
  [/\barroz\b(?! (integral|tipo))/, 'arroz tipo 1 cozido'],
  [/\bpa(o|es) frances(es)?\b/, 'pao trigo frances'],
  [/\bfrango\b(?! peito)/, 'frango peito'],
  [/\bovos?\b/, 'ovo galinha inteiro cozido'],
  [/\bsalada\b/, 'alface crespa crua'],
  [/\bfeijao\b(?! (preto|carioca|fradinho|rajado|jalo|rosinha|roxo))/, 'feijao carioca cozido'],
];
const UNIT_PORTION: [RegExp, number][] = [[/\bovo\b/, 50], [/\bpao\b/, 50]];
const STOP = new Set(['de', 'da', 'do', 'das', 'dos', 'com', 'a', 'o', 'e', 'em', 'no', 'na']);

const sing = (t: string) => (t.length > 3 && t.endsWith('s') ? t.slice(0, -1) : t);
const toks = (s: string) => normalize(s).split(/[^a-z0-9]+/).filter((t) => t && !STOP.has(t)).map(sing);

/** Preferência suave no desempate: preparo pronto acima de cru. */
const PREFER: Record<string, number> = { grelhado: 2, cozido: 1, cozida: 1, cru: -2, crua: -1 };

interface Indexed { food: Food; toks: string[]; bonus: number }

function match(q: string[], index: Indexed[]): Food | null {
  if (!q.length) return null;
  let best: { f: Indexed; n: number } | null = null;
  const better = (f: Indexed, n: number) => {
    if (!best) return true;
    if (n !== best.n) return n > best.n;
    const lead = f.toks[0].startsWith(q[0]);
    if (lead !== best.f.toks[0].startsWith(q[0])) return lead;
    if (f.bonus !== best.f.bonus) return f.bonus > best.f.bonus;
    if (f.toks.length !== best.f.toks.length) return f.toks.length < best.f.toks.length;
    return f.food.id < best.f.food.id;
  };
  for (const f of index) {
    const hit = (qt: string) => f.toks.some((t) => t.startsWith(qt));
    if (!hit(q[0])) continue;
    const n = q.filter(hit).length;
    if (n * 2 < q.length) continue;
    if (better(f, n)) best = { f, n };
  }
  return best ? best.f.food : null;
}

export function splitMeal(text: string): string[] {
  return normalize(text.replace(/(\d),(\d)/g, '$1.$2').replace(/[\n;+]/g, ',')).split(/,|\s+e\s+/).map((s) => s.trim()).filter(Boolean);
}

export function parseMeal(text: string, foods: Food[]): ParsedMeal {
  const index: Indexed[] = foods.map((food) => {
    const t = toks(food.name);
    return { food, toks: t, bonus: t.reduce((a, x) => a + (PREFER[x] ?? 0), 0) };
  });
  const items: FoodPortion[] = [];
  const unmatched: string[] = [];
  for (const seg of splitMeal(text)) {
    let rest = seg;
    let qty: number | null = null;
    let gramsPerUnit: number | null = null;
    const m = rest.match(/^(\d+(?:[.,]\d+)?|[a-z]+)\s*(.*)$/);
    if (m) {
      const n = /^\d/.test(m[1]) ? Number(m[1].replace(',', '.')) : WORD_NUM[m[1]];
      if (n !== undefined) {
        qty = n;
        rest = m[2];
        const u = rest.match(/^([a-z]+)\b\s*(.*)$/);
        if (u && MASS_UNITS[u[1]] !== undefined) { gramsPerUnit = MASS_UNITS[u[1]]; rest = u[2]; }
        else if (u && HOUSE_UNITS[u[1]] !== undefined) { gramsPerUnit = HOUSE_UNITS[u[1]]; rest = u[2]; }
      }
    }
    let name = rest.replace(/^de\s+/, '');
    for (const [re, rep] of SYNONYMS) name = name.replace(re, rep);
    const food = match(toks(name), index);
    if (!food) { unmatched.push(seg); continue; }
    let grams: number;
    if (qty === null) grams = /\bsalada\b/.test(rest) ? 80 : 100;
    else if (gramsPerUnit !== null) grams = qty * gramsPerUnit;
    else grams = qty * (UNIT_PORTION.find(([re]) => re.test(name))?.[1] ?? 100);
    items.push({ food, grams: Math.round(grams) });
  }
  return { items, unmatched, totals: nutrientsOf(items) };
}
