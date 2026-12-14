import { nowBlock } from './nowBlock';
import type { Block } from './types';

const b = (id: string, start: number, durationMin: number, o: Partial<Block> = {}): Block => ({
  id, kind: 'estudo', title: id, start, durationMin, fixed: false, status: 'pendente', priority: 1, ...o,
});

test('agora, próximo e livre', () => {
  const blocks = [b('a', 600, 60), b('b', 700, 30), b('feito', 590, 120, { status: 'feito' })];
  expect(nowBlock(blocks, 630)).toEqual({ block: blocks[0], state: 'agora' });
  expect(nowBlock(blocks, 660)).toEqual({ block: blocks[1], state: 'proximo', startsInMin: 40 });
  expect(nowBlock(blocks, 500)).toEqual({ block: null, state: 'livre' });
  expect(nowBlock(blocks, 500, 120)).toEqual({ block: blocks[0], state: 'proximo', startsInMin: 100 });
  expect(nowBlock(blocks, 800)).toEqual({ block: null, state: 'livre' });
});

test('sobreposição: em andamento vence, depois prioridade', () => {
  const blocks = [b('p', 600, 60, { priority: 9 }), b('em', 610, 60, { status: 'em_andamento' }), b('q', 600, 60, { priority: 3 })];
  expect(nowBlock(blocks, 620).block!.id).toBe('em');
  expect(nowBlock(blocks.slice(0, 1).concat(blocks[2]), 620).block!.id).toBe('p');
  expect(nowBlock([b('pul', 600, 60, { status: 'pulado' })], 620).state).toBe('livre');
});

test('próximo: menor início, depois prioridade', () => {
  const blocks = [b('late', 700, 30), b('lo', 650, 30, { priority: 1 }), b('hi', 650, 30, { priority: 4 })];
  expect(nowBlock(blocks, 640)).toEqual({ block: blocks[2], state: 'proximo', startsInMin: 10 });
});
