import { replan } from './replan';
import type { Block, ProtectedWindows } from './types';

const w: ProtectedWindows = { wakeMin: 360, bedtimeMin: 1380, work: { start: 540, end: 1080 }, training: { start: 1110, end: 1230 } };
const b = (id: string, start: number, durationMin: number, o: Partial<Block> = {}): Block => ({
  id, kind: 'estudo', title: id, start, durationMin, fixed: false, status: 'pendente', priority: 1, ...o,
});

test('nada muda quando tudo está no futuro e sem colisão', () => {
  const blocks = [b('estudo', 1140, 60), b('leitura', 1260, 30)];
  const r = replan(blocks, w, 1100);
  expect(r.moves).toEqual([]);
  expect(r.overflow).toEqual([]);
  expect(r.blocks).toEqual(blocks);
});

test('atrasados vão para depois de agora, por prioridade; treino prefere a janela', () => {
  const blocks = [
    b('cafe', 400, 20, { kind: 'refeicao', status: 'feito' }),
    b('estudo', 480, 60, { priority: 2 }),
    b('treino', 500, 60, { kind: 'treino', title: 'Treino A', priority: 3 }),
    b('evento', 1140, 60, { kind: 'evento', fixed: true }),
    b('leitura', 1300, 30),
  ];
  const r = replan(blocks, w, 1085);
  // ocupado: trabalho até 1080, evento 1140-1200, leitura 1300-1330 fica
  // treino (p3) na janela 1110-1230: 1085 → livre a partir de 1090 até 1130 (evento−10) → 60 não cabe; 1210..1230 não cabe
  //   → fora da janela: primeiro espaço livre ≥ agora com folga: 1210-1290 → 1210
  // estudo (p2): após treino 1210-1270 (+10) → 1280..1290 não cabe 60; 1340..1380 não cabe → overflow
  expect(r.moves).toEqual([{ blockId: 'treino', title: 'Treino A', before: 500, after: 1210 }]);
  expect(r.overflow).toEqual([{ blockId: 'estudo', title: 'estudo' }]);
  expect(r.blocks.map((x) => [x.id, x.start])).toEqual([['cafe', 400], ['estudo', 480], ['evento', 1140], ['treino', 1210], ['leitura', 1300]]);
});

test('treino entra na janela de treino quando cabe', () => {
  const r = replan([b('t', 300, 45, { kind: 'treino', priority: 2 }), b('e', 300, 30)], w, 1081);
  // trabalho termina 1080 (+10 de folga) → treino 1110-1155 na janela; estudo só cabe após 1165
  expect(r.moves).toEqual([
    { blockId: 't', title: 't', before: 300, after: 1110 },
    { blockId: 'e', title: 'e', before: 300, after: 1165 },
  ]);
  // mesma prioridade e início: desempate por id ('e' antes de 't')
  const r2 = replan([b('t', 300, 45, { kind: 'treino' }), b('e', 300, 30)], w, 1081);
  expect(r2.moves.map((m) => [m.blockId, m.after])).toEqual([['e', 1090], ['t', 1130]]);
  expect(r.overflow).toEqual([]);
});

test('colisão com fixo e com pendente anterior; desempate por início e id', () => {
  const blocks = [
    b('fix', 1200, 60, { fixed: true, kind: 'evento' }),
    b('x', 1230, 30, { priority: 1 }),
    b('y', 1100, 30, { priority: 1 }),
    b('z', 1110, 30, { priority: 1 }),
    b('pulado', 1140, 30, { status: 'pulado' }),
  ];
  const r = replan(blocks, w, 1090);
  // y fica (1100-1130); z colide com y → realoca; x colide com fixo → realoca
  // ordem: mesma prioridade → início original: z(1110) depois x(1230)
  expect(r.moves).toEqual([
    { blockId: 'z', title: 'z', before: 1110, after: 1140 },
    { blockId: 'x', title: 'x', before: 1230, after: 1270 },
  ]);
  expect(r.blocks.find((x) => x.id === 'pulado')!.start).toBe(1140);
});

test('em andamento ocupa e não é movido; sem janela de trabalho', () => {
  const r = replan([b('now', 600, 60, { status: 'em_andamento' }), b('late', 500, 20)], { wakeMin: 360, bedtimeMin: 1380 }, 620, 0);
  expect(r.moves).toEqual([{ blockId: 'late', title: 'late', before: 500, after: 660 }]);
});

test('determinístico', () => {
  const blocks = [b('a', 100, 30, { priority: 2 }), b('b', 100, 30, { priority: 2 }), b('c', 50, 30, { priority: 5 })];
  expect(replan(blocks, w, 1090)).toEqual(replan([...blocks].reverse(), w, 1090));
});

test('bloco futuro em conflito vai para o lugar mais perto, não para o começo da tarde', () => {
  const r = replan([b('jantar', 1230, 30, { fixed: true }), b('estudo', 1245, 50)], { wakeMin: 360, bedtimeMin: 1380 }, 1035, 0);
  expect(r.moves).toEqual([{ blockId: 'estudo', title: 'estudo', before: 1245, after: 1260 }]);
});
