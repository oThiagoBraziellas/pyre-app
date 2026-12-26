import { nutrientsOf } from './index';
import { allowed, AVOID, RECIPES, TACO } from '../state/taco';
import { parseProduct } from '../integration/products';

it('toda receita acha seus alimentos e tem energia', () => {
  expect(new Set(RECIPES.map((r) => r.id)).size).toBe(RECIPES.length);
  for (const r of RECIPES) {
    expect([r.id, nutrientsOf(r.items).kcal > 100]).toEqual([r.id, true]);
    for (const i of r.items) expect([r.id, i.food.name, i.food.kcal > 0]).toEqual([r.id, i.food.name, true]);
  }
});
it('leite líquido não fica com zero caloria', () => {
  expect(TACO.find((f) => f.id === 'taco-458')).toMatchObject({ kcal: 65, proteinG: 3.3 });
  expect(TACO.filter((f) => f.kcal === 0).map((f) => f.name)).toMatchInlineSnapshot(`
[
  "Sal, dietético",
  "Sal, grosso",
  "Coco,  verde, cru",
]
`);
});
it('cada refeição tem opção para qualquer restrição sozinha e para vegano sem glúten', () => {
  const sets = [...AVOID.map(([k]) => [k]), ['Carne', 'Ovo', 'Leite'], ['Carne', 'Ovo', 'Leite', 'Glúten', 'Amendoim e castanhas']];
  for (const slot of ['cafe', 'almoco', 'lanche', 'jantar']) for (const avoid of sets) {
    expect([slot, avoid, RECIPES.some((r) => r.base && r.slot === slot && allowed(r, avoid))]).toEqual([slot, avoid, true]);
  }
  expect(allowed(RECIPES.find((r) => r.id === 'alm-1')!, ['Carne'])).toBe(false);
});
it('lê produto por código de barras e recusa o que não tem energia', () => {
  const p = { product_name: 'Leite Condensado', brands: 'Moça', nutriments: { 'energy-kcal_100g': 325, proteins_100g: 7, carbohydrates_100g: 55, fat_100g: 8 }, serving_quantity: '20' };
  expect(parseProduct('789', p)).toEqual({ food: { id: 'ean-789', name: 'Leite Condensado · Moça', kcal: 325, proteinG: 7, carbsG: 55, fatG: 8 }, grams: 20 });
  expect(parseProduct('789', { nutriments: { energy_100g: 1365 }, product_name: 'X' })?.food.kcal).toBe(326);
  expect(parseProduct('789', { product_name: 'X', nutriments: {} })).toBeNull();
  expect(parseProduct('789', { product_name: 'X', nutriments: { 'energy-kcal_100g': 99999 } })).toBeNull();
});
