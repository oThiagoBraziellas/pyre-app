import { changed, nightsFrom, weightsFrom } from './health';

const at = (d: number, h: number, m = 0) => new Date(2026, 11, d, h, m).getTime();
const span = (start: number, end: number, source = 'relogio') => ({ start, end, source });

describe('sono importado', () => {
  test('a noite que cruza a meia-noite fica no dia em que acordou', () => {
    expect(nightsFrom([span(at(25, 23), at(26, 7))])).toEqual([{ date: '2026-12-26', minutes: 480, bed: 1380, wake: 420 }]);
  });
  test('dois aparelhos na mesma noite não somam em dobro', () => {
    expect(nightsFrom([span(at(25, 23), at(26, 7)), span(at(25, 23, 10), at(26, 6, 50), 'celular')])[0].minutes).toBe(480);
  });
  test('acordar no meio desconta o tempo acordado e mantém uma noite só', () => {
    const n = nightsFrom([span(at(25, 23), at(26, 2)), span(at(26, 3), at(26, 7))]);
    expect(n).toHaveLength(1);
    expect(n[0]).toMatchObject({ minutes: 420, bed: 1380, wake: 420 });
  });
  test('cochilo da tarde não troca a noite', () => {
    expect(nightsFrom([span(at(25, 23), at(26, 6)), span(at(26, 14), at(26, 15))])).toHaveLength(1);
    expect(nightsFrom([span(at(26, 14), at(26, 15))])).toEqual([]);
  });
  test('intervalo inválido é ignorado', () => {
    expect(nightsFrom([span(at(26, 7), at(25, 23)), span(NaN, at(26, 7))])).toEqual([]);
  });
});

test('peso: vale a última pesagem do dia e valores absurdos saem', () => {
  expect(weightsFrom([{ at: at(26, 20), kg: 75.24 }, { at: at(26, 7), kg: 74 }, { at: at(25, 7), kg: 900 }])).toEqual([{ date: '2026-12-26', kg: 75.2 }]);
});

test('só regrava o que mudou', () => {
  const a = { id: 'saude-1', kg: 75 };
  expect(changed({ 'saude-1': a }, [{ ...a }, { id: 'saude-2', kg: 74 }])).toEqual([{ id: 'saude-2', kg: 74 }]);
});
