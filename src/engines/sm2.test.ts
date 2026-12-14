import { intervalLabel, isDue, newCard, previewIntervals, reviewCard } from './sm2';
import type { Sm2Card } from './types';

const NOW = 1_800_000_000_000;
const DAY = 86400000;
const review: Sm2Card = { id: 'c1', ease: 2.5, intervalDays: 2, reps: 2, dueAt: NOW };

test('exemplo da tela: intervalo 2, ease 2,5 → 10m · 1d · 4d · 9d', () => {
  expect(previewIntervals(review, NOW)).toEqual({ 0: '10m', 1: '1d', 2: '4d', 3: '9d' });
});

test('Errei reinicia para 10 min e reduz ease em 0,2', () => {
  expect(reviewCard(review, 0, NOW)).toEqual({ id: 'c1', ease: 2.3, intervalDays: 0, reps: 0, dueAt: NOW + 10 * 60000 });
});

test('Difícil, Bom, Fácil ajustam ease pelo SM-2 clássico', () => {
  expect(reviewCard(review, 1, NOW)).toEqual({ id: 'c1', ease: 2.36, intervalDays: 1, reps: 3, dueAt: NOW + DAY });
  expect(reviewCard(review, 2, NOW)).toEqual({ id: 'c1', ease: 2.5, intervalDays: 4, reps: 3, dueAt: NOW + 4 * DAY });
  expect(reviewCard(review, 3, NOW)).toEqual({ id: 'c1', ease: 2.6, intervalDays: 9, reps: 3, dueAt: NOW + 9 * DAY });
});

test('ease nunca abaixo de 1,3', () => {
  let c: Sm2Card = { ...review, ease: 1.35 };
  c = reviewCard(c, 0, NOW);
  expect(c.ease).toBe(1.3);
  expect(reviewCard({ ...review, ease: 1.3 }, 1, NOW).ease).toBe(1.3);
});

test('cartão novo: 1d · 1d · 4d e sequência', () => {
  const c = newCard('n', NOW);
  expect(c).toEqual({ id: 'n', ease: 2.5, intervalDays: 0, reps: 0, dueAt: NOW });
  expect(isDue(c, NOW)).toBe(true);
  expect(previewIntervals(c, NOW)).toEqual({ 0: '10m', 1: '1d', 2: '1d', 3: '4d' });
  const c1 = reviewCard(c, 2, NOW);
  expect(c1.intervalDays).toBe(1);
  expect(isDue(c1, NOW)).toBe(false);
  expect(isDue(c1, NOW + DAY)).toBe(true);
  const c2 = reviewCard(c1, 2, NOW);
  expect(c2.intervalDays).toBe(2); // max(hard+1, round(1×2,5×0,8)=2)
  expect(previewIntervals(c2, NOW)).toEqual({ 0: '10m', 1: '1d', 2: '4d', 3: '9d' });
});

test('intervalos ordenados em cartões maduros', () => {
  const p = previewIntervals({ ...review, intervalDays: 40, ease: 1.3 }, NOW);
  expect(p).toEqual({ 0: '10m', 1: '20d', 2: '1 mês', 3: '3 meses' });
});

test.each([[5, '5d'], [29, '29d'], [30, '1 mês'], [90, '3 meses'], [365, '1a'], [800, '2a']])('rótulo %p', (d, s) => expect(intervalLabel(d)).toBe(s));
