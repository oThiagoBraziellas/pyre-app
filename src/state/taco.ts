import type { Food, FoodPortion, MealOption } from '@/engines/types';

// Tabela TACO 4ª ed. (Unicamp/NEPA), por 100 g, empacotada no app para funcionar offline.
// eslint-disable-next-line @typescript-eslint/no-require-imports
const raw = require('../../assets/data/taco.json') as Food[] | { foods: Food[] };
const table = Array.isArray(raw) ? raw : raw.foods;
// A TACO deixa estes três sem valor, e zero sumiria com a energia da refeição. O leite líquido vem do leite em pó
// da mesma tabela, diluído (13 g e 10 g por 100 ml); o iogurte de abacaxi usa o de pêssego.
const FILL: Record<string, [from: string, factor: number]> = { 'taco-458': ['taco-459', 0.13], 'taco-457': ['taco-456', 0.1], 'taco-450': ['taco-452', 1] };
export const TACO: Food[] = table.map((f) => {
  const fill = FILL[f.id]; const from = fill && table.find((x) => x.id === fill[0]);
  if (!from || f.kcal > 0) return f;
  const k = (n: number) => Math.round(n * fill[1] * 10) / 10;
  return { ...f, kcal: Math.round(from.kcal * fill[1]), proteinG: k(from.proteinG), carbsG: k(from.carbsG), fatG: k(from.fatG) };
});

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

// Receitas: montam o cardápio, as trocas em 1 toque e a tela de receitas. Valores crus ou cozidos conforme a TACO.
export type Slot = 'cafe' | 'almoco' | 'lanche' | 'jantar';
export interface Recipe extends MealOption { slot: Slot; minutes: number; steps: string[]; /** entra no cardápio inicial */ base?: boolean }
const recipe = (slot: Slot, id: string, title: string, minutes: number, parts: [string, number][], steps: string, base = false): Recipe => ({ ...option(id, title, parts), slot, minutes, steps: steps.split('|'), base });

export const RECIPES: Recipe[] = [
  recipe('cafe', 'cafe-1', 'Pão francês + Ovos + Café com leite', 10, [['pao trigo frances', 100], ['ovo galinha inteiro cozido', 100], ['cafe infusao', 150], ['leite vaca integral po', 25]], 'Cozinhe os ovos por 10 minutos.|Aqueça o pão.|Misture o leite ao café.', true),
  recipe('cafe', 'cafe-2', 'Iogurte + Aveia + Banana', 3, [['iogurte natural', 170], ['aveia flocos', 40], ['banana prata', 90]], 'Corte a banana.|Misture tudo e sirva.', true),
  recipe('cafe', 'cafe-3', 'Tapioca + Queijo + Mamão', 10, [['fecula mandioca', 50], ['queijo minas frescal', 50], ['mamao papaia', 150]], 'Hidrate a goma e espalhe na frigideira quente.|Recheie com o queijo e dobre.|Sirva com o mamão.', true),
  recipe('cafe', 'cafe-4', 'Cuscuz com Ovo', 15, [['cuscuz milho cozido', 150], ['ovo galinha inteiro cozido', 100], ['tomate com semente cru', 60]], 'Hidrate o flocão e cozinhe no vapor por 8 minutos.|Mexa ou cozinhe os ovos.|Sirva com o tomate picado.', true),
  recipe('cafe', 'cafe-5', 'Banana com Creme de Tofu e Melado', 5, [['banana prata', 180], ['soja tofu', 120], ['melado', 20], ['cacau', 10]], 'Bata o tofu com o melado e o cacau.|Corte a banana.|Cubra com o creme.', true),
  recipe('cafe', 'cafe-6', 'Panqueca de Banana e Aveia', 12, [['banana prata', 120], ['ovo galinha inteiro cru', 100], ['aveia flocos', 40]], 'Amasse a banana e misture os ovos e a aveia.|Doure os dois lados em fogo baixo.|Sirva quente.'),
  recipe('cafe', 'cafe-7', 'Mingau de Aveia com Maçã', 8, [['aveia flocos', 50], ['leite vaca integral po', 26], ['maca fuji', 130]], 'Dilua o leite em 200 ml de água.|Cozinhe a aveia mexendo até engrossar.|Cubra com a maçã picada.'),
  recipe('almoco', 'alm-1', 'Frango + Arroz + Feijão + Salada', 30, [['frango peito sem pele grelhado', 150], ['arroz tipo 1 cozido', 150], ['feijao carioca cozido', 100], ['alface', 50], ['tomate com semente cru', 60]], 'Tempere o frango e grelhe 5 minutos de cada lado.|Aqueça o arroz e o feijão.|Monte o prato com a salada.', true),
  recipe('almoco', 'alm-2', 'Carne + Arroz + Feijão + Legumes', 30, [['patinho sem gordura grelhado', 130], ['arroz tipo 1 cozido', 150], ['feijao preto cozido', 100], ['cenoura cozida', 60]], 'Grelhe o bife em fogo alto.|Cozinhe a cenoura até ficar macia.|Sirva com arroz e feijão.', true),
  recipe('almoco', 'alm-3', 'Merluza + Batata + Salada', 30, [['merluza file assado', 170], ['batata inglesa cozida', 200], ['alface', 50]], 'Asse o peixe por 20 minutos a 200 graus.|Cozinhe a batata em pedaços.|Sirva com a salada.', true),
  recipe('almoco', 'alm-4', 'Arroz + Feijão + Tofu + Couve', 20, [['arroz integral cozido', 180], ['feijao preto cozido', 180], ['soja tofu', 150], ['couve manteiga refogada', 60]], 'Doure o tofu em cubos.|Refogue a couve por 2 minutos.|Sirva com arroz e feijão.', true),
  recipe('almoco', 'alm-5', 'Macarrão com Carne Moída', 25, [['macarrao trigo cru', 80], ['patinho sem gordura cru', 130], ['tomate com semente cru', 150], ['cebola crua', 30]], 'Cozinhe o macarrão.|Refogue a cebola e a carne, junte o tomate e deixe apurar.|Misture tudo.'),
  recipe('almoco', 'alm-6', 'Arroz com Ovo e Feijão', 15, [['arroz tipo 1 cozido', 180], ['feijao carioca cozido', 150], ['ovo galinha inteiro cozido', 100], ['couve manteiga refogada', 50]], 'Prepare os ovos como preferir.|Refogue a couve.|Monte o prato.', true),
  recipe('almoco', 'alm-7', 'Salmão com Batata-doce', 30, [['salmao sem pele fresco grelhado', 130], ['batata doce cozida', 200], ['brocolis cozido', 100]], 'Grelhe o salmão 4 minutos de cada lado.|Cozinhe a batata-doce.|Passe o brócolis no vapor.'),
  recipe('almoco', 'alm-8', 'Baião com Frango', 20, [['baiao dois', 220], ['frango peito sem pele grelhado', 120], ['couve manteiga refogada', 40]], 'Aqueça o baião.|Grelhe o frango em tiras.|Misture e sirva com a couve.'),
  recipe('lanche', 'lan-1', 'Iogurte + Aveia', 2, [['iogurte natural', 170], ['aveia flocos', 30]], 'Misture e sirva.', true),
  recipe('lanche', 'lan-2', '2 Ovos cozidos + 1 Pão francês', 12, [['ovo galinha inteiro cozido', 100], ['pao trigo frances', 50]], 'Cozinhe os ovos por 10 minutos.|Amasse e recheie o pão.', true),
  recipe('lanche', 'lan-3', 'Banana + Pasta de amendoim', 2, [['banana prata', 120], ['amendoim torrado', 20]], 'Corte a banana.|Cubra com a pasta.', true),
  recipe('lanche', 'lan-4', 'Sanduíche de frango', 8, [['pao trigo forma integral', 50], ['frango peito sem pele grelhado', 60]], 'Desfie o frango.|Recheie o pão e aqueça na frigideira.', true),
  recipe('lanche', 'lan-5', 'Batata-doce com Abacate', 10, [['batata doce cozida', 150], ['abacate', 80], ['tomate com semente cru', 50]], 'Aqueça a batata-doce em rodelas.|Amasse o abacate com limão e sal.|Cubra com o tomate.', true),
  recipe('lanche', 'lan-6', 'Vitamina de Banana', 4, [['banana prata', 120], ['leite vaca integral po', 26], ['aveia flocos', 20]], 'Dilua o leite em 200 ml de água gelada.|Bata com a banana e a aveia.'),
  recipe('lanche', 'lan-7', 'Crepioca de Queijo', 8, [['ovo galinha inteiro cru', 50], ['fecula mandioca', 20], ['queijo minas frescal', 30]], 'Misture o ovo e a goma.|Doure na frigideira.|Recheie com o queijo.'),
  recipe('lanche', 'lan-8', 'Patê de Atum com Torrada', 6, [['atum conserva', 80], ['iogurte natural', 40], ['torrada pao frances', 30]], 'Amasse o atum com o iogurte.|Tempere e passe na torrada.'),
  recipe('jantar', 'jan-1', 'Frango + Batata-doce + Brócolis', 30, [['frango peito sem pele grelhado', 150], ['batata doce cozida', 150], ['brocolis cozido', 80]], 'Grelhe o frango temperado.|Cozinhe a batata-doce.|Passe o brócolis no vapor.', true),
  recipe('jantar', 'jan-2', 'Omelete + Arroz + Salada', 15, [['ovo galinha inteiro cozido', 150], ['arroz tipo 1 cozido', 120], ['alface', 50]], 'Bata os ovos e doure dos dois lados.|Aqueça o arroz.|Sirva com a salada.', true),
  recipe('jantar', 'jan-3', 'Carne moída + Purê + Legumes', 30, [['patinho sem gordura grelhado', 120], ['batata inglesa cozida', 180], ['abobrinha', 80]], 'Refogue a carne com temperos.|Amasse a batata cozida.|Refogue a abobrinha.', true),
  recipe('jantar', 'jan-4', 'Lentilha + Arroz + Abóbora', 30, [['lentilha cozida', 220], ['arroz integral cozido', 120], ['abobora cabotian cozida', 120], ['soja tofu', 100]], 'Cozinhe a lentilha com alho e louro.|Asse a abóbora em cubos.|Doure o tofu e sirva com o arroz.', true),
  recipe('jantar', 'jan-5', 'Escondidinho de Frango', 35, [['mandioca cozida', 200], ['frango peito sem pele cozido', 130], ['queijo minas frescal', 30]], 'Amasse a mandioca cozida.|Refogue o frango desfiado.|Monte em camadas, cubra com queijo e leve ao forno.'),
  recipe('jantar', 'jan-6', 'Sardinha + Mandioca + Couve', 25, [['sardinha assada', 110], ['mandioca cozida', 180], ['couve manteiga refogada', 60]], 'Asse a sardinha com limão.|Cozinhe a mandioca.|Refogue a couve.'),
  recipe('jantar', 'jan-7', 'Sopa de Feijão com Legumes', 25, [['feijao carioca cozido', 250], ['cenoura cozida', 80], ['abobrinha', 80], ['batata inglesa cozida', 120]], 'Bata metade do feijão com o caldo.|Junte os legumes em cubos.|Cozinhe até ficarem macios.'),
];

/** O que a pessoa não come. Filtra por grupo ou nome na TACO; não substitui a leitura do rótulo. */
export const AVOID: [string, (f: Food) => boolean][] = [
  ['Carne', (f) => /^(Carnes|Pescados)/.test(f.group ?? '')],
  ['Ovo', (f) => /^Ovos/.test(f.group ?? '')],
  ['Leite', (f) => /^Leite/.test(f.group ?? '')],
  ['Glúten', (f) => /trigo|aveia|pao|macarrao|torrada|biscoito|bolo|cevada|centeio/.test(norm(f.name)) && !/pao, de queijo/.test(norm(f.name))],
  ['Peixe', (f) => /^Pescados/.test(f.group ?? '')],
  ['Porco', (f) => /porco|suin|bacon|presunto|linguica|toucinho/.test(norm(f.name))],
  ['Amendoim e castanhas', (f) => /amendoim|castanha|noz|pacoca/.test(norm(f.name))],
  ['Soja', (f) => /soja|tofu/.test(norm(f.name))],
];
export const allowed = (o: MealOption, avoid: string[] = []) => !o.items.some((i) => AVOID.some(([k, test]) => avoid.includes(k) && test(i.food)));

// Preferências de ingredientes não garantem ausência de alérgenos em produtos compostos.
export function optionsForSlot(slot: Slot, avoid: string[] = []) {
  const matches = RECIPES.filter(r => r.slot === slot && allowed(r, avoid));
  const base = matches.filter(r => r.base);
  return (base.length ? base : matches).map(({ id, title, items }) => ({ id, title, items }));
}

export function compatibleMeals<T extends { option: MealOption; alternatives: MealOption[] }>(meals: T[], avoid: string[] = []): T[] {
  return meals.flatMap(m => {
    const [option, ...alternatives] = [m.option, ...m.alternatives].filter(o => allowed(o, avoid));
    return option ? [{ ...m, option, alternatives }] : [];
  });
}
