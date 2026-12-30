import { changed, nightsFrom, onePerDate, readFrom, weightsByDate, weightsFrom, workoutsToSend } from './health';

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

test('o registro feito à mão vence o importado, em qualquer ordem', () => {
  const mao = { id: '2026-12-26', date: '2026-12-26', kg: 75 };
  const fora = { id: 'saude-2026-12-26', date: '2026-12-26', kg: 80 };
  const antes = { id: 'saude-2026-12-25', date: '2026-12-25', kg: 79 };
  expect(onePerDate([mao, fora]).get('2026-12-26')).toBe(mao);
  expect(weightsByDate([fora, mao, antes])).toEqual([antes, mao]);
});

test('a leitura começa ao meio-dia, sem cortar uma noite', () => {
  expect(readFrom(at(31, 2))).toBe(at(1, 12));
});

describe('treinos enviados', () => {
  const s = (id: string, start: number, end: number | null, templateId = 'a') => ({ id, templateId, startedAt: start, endedAt: end, metrics: { kcalEst: 300 } });
  const since = at(26, 12);
  test('só os concluídos depois de conectar e ainda não enviados', () => {
    const list = [s('antes', at(26, 8), at(26, 9)), s('novo', at(26, 13), at(26, 14)), s('aberto', at(26, 15), null), s('enviado', at(26, 16), at(26, 17)), s('hiit', at(26, 18), at(26, 19), 'intervalado')];
    expect(workoutsToSend(list, [], since, ['enviado'])).toEqual([{ id: 'novo', kind: 'forca', title: 'Treino de força', start: at(26, 13), end: at(26, 14), kcal: 300 }]);
  });
  test('treino com pausa leva só o tempo treinado', () => {
    const x = { ...s('pausa', at(26, 13), at(26, 20)), metrics: { kcalEst: 300, durationSec: 3600 } };
    expect(workoutsToSend([x], [], since, [])[0].end).toBe(at(26, 14));
  });
  test('duração inválida não trava a fila', () => {
    expect(workoutsToSend([s('zero', at(26, 13), at(26, 13)), s('esquecido', at(24, 8), at(26, 14))], [], since, [])).toEqual([]);
  });
  test('corrida leva a distância', () => {
    const run = { id: 'run-1', startedAt: at(26, 13), endedAt: at(26, 14), metrics: { distanceM: 5000, kcal: 350 } };
    expect(workoutsToSend([], [run], since, [])).toEqual([{ id: 'run-1', kind: 'corrida', title: 'Corrida', start: at(26, 13), end: at(26, 14), kcal: 350, meters: 5000 }]);
  });
});
