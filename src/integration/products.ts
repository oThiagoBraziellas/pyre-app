import type { FoodPortion } from '@/engines/types';

// Open Food Facts: base pública e colaborativa (licença ODbL). Só o número do código sai do aparelho.
const URL = 'https://world.openfoodfacts.org/api/v2/product/';
type Raw = { product_name?: unknown; product_name_pt?: unknown; brands?: unknown; serving_quantity?: unknown; nutriments?: Record<string, unknown> };

const num = (v: unknown, max: number) => { const n = Number(v); return Number.isFinite(n) && n >= 0 && n <= max ? Math.round(n * 10) / 10 : null; };
const text = (v: unknown) => (typeof v === 'string' ? v.trim().slice(0, 80) : '');

/** Dado de fora: confere tipo e faixa. Sem energia declarada não serve para registro. */
export function parseProduct(code: string, p: Raw): FoodPortion | null {
  const n = p.nutriments ?? {};
  const kj = num(n.energy_100g, 3800);
  const kcal = num(n['energy-kcal_100g'], 900) ?? (n['energy-kcal_100g'] === undefined && kj !== null ? kj / 4.184 : null);
  const name = text(p.product_name_pt) || text(p.product_name);
  if (kcal === null || !name) return null;
  const brand = text(p.brands).split(',')[0];
  return {
    food: { id: `ean-${code}`, name: brand && !name.toLowerCase().includes(brand.toLowerCase()) ? `${name} · ${brand}` : name, kcal: Math.round(kcal), proteinG: num(n.proteins_100g, 100) ?? 0, carbsG: num(n.carbohydrates_100g, 100) ?? 0, fatG: num(n.fat_100g, 100) ?? 0 },
    grams: num(p.serving_quantity, 1000) || 100,
  };
}

export async function findProduct(code: string): Promise<FoodPortion> {
  if (!/^\d{8,14}$/.test(code)) throw new Error('O código tem de 8 a 14 números.');
  const ctrl = new AbortController(); const t = setTimeout(() => ctrl.abort(), 12000);
  try {
    const r = await fetch(`${URL}${code}.json?fields=product_name,product_name_pt,brands,serving_quantity,nutriments`, { signal: ctrl.signal });
    if (r.status === 404) throw new Error('Este produto ainda não está na base. Use a busca de alimentos ou as calorias do rótulo.');
    if (!r.ok) throw new Error('A base de produtos não respondeu. Tente de novo em instantes.');
    const found = parseProduct(code, ((await r.json()) as { product?: Raw }).product ?? {});
    if (!found) throw new Error('O produto está na base, mas sem valores nutricionais. Use as calorias do rótulo.');
    return found;
  } catch (e) {
    if (e instanceof Error && /base|código/.test(e.message)) throw e;
    throw new Error('Sem conexão com a base de produtos. Confira a internet.');
  } finally { clearTimeout(t); }
}
