import { parseMeal, splitMeal } from './mealParser';
import { TACO } from './__fixtures__/taco';

const names = (text: string) => parseMeal(text, TACO).items.map((i) => [i.food.name, i.grams]);

test('frase completa da tela', () => {
  const r = parseMeal('150g frango grelhado, 120g arroz branco e salada', TACO);
  expect(r.items.map((i) => [i.food.name, i.grams])).toEqual([
    ['Frango, peito, sem pele, grelhado', 150],
    ['Arroz, tipo 1, cozido', 120],
    ['Alface, crespa, crua', 80],
  ]);
  expect(r.unmatched).toEqual([]);
  expect(r.totals.kcal).toBe(Math.round(159 * 1.5 + 128 * 1.2 + 11 * 0.8));
});

test.each([
  ['2 ovos', [['Ovo, de galinha, inteiro, cozido/10minutos', 100]]],
  ['1 pão francês', [['Pão, trigo, francês', 50]]],
  ['dois pães franceses', [['Pão, trigo, francês', 100]]],
  ['meia xícara de arroz', [['Arroz, tipo 1, cozido', 80]]],
  ['duas fatias de pão francês', [['Pão, trigo, francês', 50]]],
  ['0,2 kg de frango', [['Frango, peito, sem pele, grelhado', 200]]],
  ['1 colher de feijão', [['Feijão, carioca, cozido', 15]]],
  ['200ml de leite integral; 1 banana prata', [['Leite, de vaca, integral', 200], ['Banana, prata, crua', 100]]],
  ['Frango cozido', [['Frango, peito, sem pele, cozido', 100]]],
  ['arroz integral cozido + feijão preto cozido', [['Arroz, integral, cozido', 100], ['Feijão, preto, cozido', 100]]],
])('%s', (text, expected) => expect(names(text)).toEqual(expected));

test('itens sem casamento', () => {
  const r = parseMeal('150g xyzabc, 2 ovos e um negócio estranho', TACO);
  expect(r.unmatched).toEqual(['150g xyzabc', 'um negocio estranho']);
  expect(r.items).toHaveLength(1);
});

test('vazio e separadores', () => {
  expect(parseMeal('', TACO)).toEqual({ items: [], unmatched: [], totals: { kcal: 0, proteinG: 0, carbsG: 0, fatG: 0 } });
  expect(splitMeal('a, b\nc e d;e+f')).toEqual(['a', 'b', 'c', 'd', 'e', 'f']);
  expect(parseMeal('de', TACO).unmatched).toEqual(['de']);
});
