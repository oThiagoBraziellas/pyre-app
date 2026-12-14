import { nutrientsOf, swapOptions } from './dietSwap';
import { food } from './__fixtures__/taco';
import type { MealOption } from './types';

const frango = food('Frango, peito, sem pele, grelhado');
const arroz = food('Arroz, tipo 1, cozido');
const ovo = food('Ovo, de galinha, inteiro, cozido/10minutos');
const pao = food('Pão, trigo, francês');

test('nutrientsOf soma por porção', () => {
  expect(nutrientsOf([{ food: frango, grams: 150 }, { food: arroz, grams: 120 }])).toEqual({
    kcal: Math.round(159 * 1.5 + 128 * 1.2), proteinG: Math.round((32 * 1.5 + 2.5 * 1.2) * 10) / 10,
    carbsG: Math.round((0 + 28.1 * 1.2) * 10) / 10, fatG: Math.round((2.5 * 1.5 + 0.2 * 1.2) * 10) / 10,
  });
  expect(nutrientsOf([])).toEqual({ kcal: 0, proteinG: 0, carbsG: 0, fatG: 0 });
});

const original: MealOption = { id: 'o', title: 'Frango e arroz', items: [{ food: frango, grams: 150 }, { food: arroz, grams: 120 }] }; // 392 kcal
const cands: MealOption[] = [
  original,
  { id: 'a', title: 'Ovos e pão', items: [{ food: ovo, grams: 100 }, { food: pao, grams: 80 }] }, // 146 + 240 = 386
  { id: 'b', title: 'Frango 160 e arroz 110', items: [{ food: frango, grams: 160 }, { food: arroz, grams: 110 }] }, // 254+141=395
  { id: 'c', title: 'Só pão', items: [{ food: pao, grams: 200 }] }, // 600
  { id: 'd', title: 'Frango 200', items: [{ food: frango, grams: 225 }] }, // 358
  { id: 'e', title: 'Pão e ovo', items: [{ food: pao, grams: 80 }, { food: ovo, grams: 100 }] }, // 386 igual a 'a'
];

test('ordena por |Δkcal|, depois proteína, filtra e limita', () => {
  const s = swapOptions(original, cands);
  expect(s.map((x) => x.option.id)).toEqual(['b', 'a', 'e']);
  expect(s[0].delta.kcal).toBe(s[0].totals.kcal - 392);
  expect(swapOptions(original, cands, 60, 10).map((x) => x.option.id)).toEqual(['b', 'a', 'e', 'd']);
  expect(swapOptions(original, cands, 5).map((x) => x.option.id)).toEqual(['b']);
});
