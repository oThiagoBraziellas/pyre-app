import { daily, streak } from './daily';
import type { Block } from './types';
const block = (status: Block['status']) => ({ status } as Block);
test('sem dados não emite nota', () => expect(daily([block('pulado')], 0, 480).score).toBeNull());
test('pesos iguais por dimensão disponível e sono limitado à meta', () => {
  expect(daily([block('pendente'), block('feito')], 540, 480).score).toBe(75);
  expect(daily([block('feito')]).score).toBe(100);
});
test('sequência aceita hoje em aberto, remove duplicatas e para em lacunas', () =>
  expect(streak(['1','3','4','4'], '5', d => String(+d - 1))).toBe(2));
import { progression } from './progression';
test('XP limitado por área e dia, sem penalizar descanso', () => {
  expect(progression([['a','a'],['a']]).xp).toBe(20);
  expect(progression([Array.from({ length: 80 }, (_,i) => String(i))]).level).toBe('Pyre');
});
