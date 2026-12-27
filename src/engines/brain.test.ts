import { learned, outcomeOf, proposals, readState, think, type BrainInput, type Decision } from './brain';
import { addDaysIso } from './util/date';

// 2026-12-22 é terça.
const T = '2026-12-22';
const back = (n: number) => addDaysIso(T, -n);
const base = (o: Partial<BrainInput> = {}): BrainInput => ({
  date: T, minute: 17 * 60, on: { treino: true, dieta: true, sono: true, agenda: true }, bedMin: 23 * 60, wakeMin: 7 * 60, sleepGoalMin: 480, work: null, trainingDays: [1, 2, 4, 6],
  feelings: [], nights: [], blocks: [], tomorrow: [], upcoming: [],
  plan: { title: 'Pernas', minutes: 50, past: [], start: 18 * 60, adapted: false, sheet: 'a' }, trainedToday: false,
  sheets: [{ id: 'a', title: 'Pernas', weakest: null }, { id: 'b', title: 'Costas', weakest: null }],
  history: [{ date: back(2), sets: 15 }], tries: [], food: null, lifts: [], decisions: [], ...o,
});
const event = (title: string, start: number, durationMin: number) => ({ id: title, kind: 'evento' as const, title, start, durationMin, fixed: true, status: 'pendente' as const, priority: 5 });
const said = (o: object, id = T) => ({ id, ...o });
const chose = (key: string, date: string, choice: string, act?: Decision['act']): Decision => ({ id: `${date}-${key}`, date, at: Date.parse(date), key, choice, act });

describe('segurança vem antes de tudo', () => {
  test.each([['mal'], ['dor'], ['sono']] as const)('%s bloqueia qualquer otimização', (signal) => {
    const all = proposals(base({ feelings: [said({ signal, energy: 1, minutes: 20 })], blocks: [event('Aula', 18 * 60 + 20, 60)] }));
    expect(all).toHaveLength(1);
    expect(all[0]).toMatchObject({ mode: 'proteger', priority: 1 });
    expect(all[0].options.some((o) => ['leve', 'curta', 'trocar'].includes(o.act.type))).toBe(false);
  });
  test('dor repetida orienta avaliação', () => {
    expect(think(base({ feelings: [said({ signal: 'dor' }), said({ signal: 'dor' }, back(3)), said({ signal: 'dor' }, back(6))] }))!.note).toMatch(/médico/);
  });
  test('dispensar outro dia não cala a proteção', () => {
    expect(think(base({ feelings: [said({ signal: 'dor' })], decisions: [chose('dor', back(1), 'dispensar')] }))!.key).toBe('dor');
  });
});

describe('silêncio é o padrão', () => {
  test('dia comum e viável não gera mensagem', () => expect(think(base())).toBeNull());
  test('uma noite curta, sem cansaço, mantém o plano', () => expect(think(base({ nights: [{ date: T, minutes: 300, watch: true }] }))).toBeNull());
  test('várias noites curtas sem relato não mexem no treino', () => {
    expect(proposals(base({ nights: [0, 1, 2, 3].map((n) => ({ date: back(n), minutes: 300, watch: true })) })).filter((p) => p.pillar === 'treino')).toEqual([]);
  });
  test('sem nenhum dado não inventa nada', () => {
    const empty = base({ plan: null, history: [], sheets: [], trainingDays: [] });
    expect(think(empty)).toBeNull();
    expect(readState(empty).find((a) => a.key === 'comida')!.reading).toBe('Sem registro hoje');
    expect(readState(empty).find((a) => a.key === 'sono')!.reading).toBe('Sem noites anotadas');
  });
});

describe('tempo real', () => {
  const class1830 = { blocks: [event('Aula', 18 * 60 + 35, 90)] };
  test('sessão que não cabe vira versão curta, outro horário ou outro dia', () => {
    const p = think(base(class1830))!;
    expect(p.key).toBe('tempo');
    expect(p.options.map((o) => o.act)).toEqual([{ type: 'curta', minutes: 35 }, { type: 'encaixar', start: 17 * 60 + 10 }, { type: 'mover', date: addDaysIso(T, 1) }, { type: 'descansar' }, { type: 'manter' }]);
  });
  test('menos de 20 minutos não oferece versão curta', () => {
    expect(think(base({ blocks: [event('Aula', 18 * 60 + 15, 60)] }))!.options.some((o) => o.act.type === 'curta')).toBe(false);
  });
  test('o tempo que a pessoa diz vale mais que a agenda', () => {
    expect(think(base({ ...class1830, feelings: [said({ minutes: 60 })] }))).toBeNull();
    expect(think(base({ feelings: [said({ minutes: 30 })] }))!.options[0].act).toEqual({ type: 'curta', minutes: 30 });
  });
  test('duração real de três sessões vale mais que a conta', () => {
    const plan = { ...base().plan!, past: [70, 75, 80] };
    expect(think(base({ plan, blocks: [event('Aula', 19 * 60, 60)] }))!.why[1].text).toContain('75 min');
  });
  test('treino tarde não invade a hora de desacelerar', () => {
    expect(think(base({ minute: 22 * 60 }))!.key).toBe('tempo');
  });
  test('depois de aceitar uma versão o plano fica quieto', () => {
    expect(think(base({ ...class1830, plan: { ...base().plan!, adapted: true } }))).toBeNull();
    expect(think(base({ ...class1830, decisions: [chose('tempo', T, 'manter', { type: 'manter' })] }))).toBeNull();
  });
});

test('cansaço sozinho alivia pouco; com noites curtas alivia mais', () => {
  expect(think(base({ feelings: [said({ energy: 1 })] }))!.options[0].act).toEqual({ type: 'leve', cut: 15 });
  const nights = [0, 1].map((n) => ({ date: back(n), minutes: 330, watch: false }));
  expect(think(base({ feelings: [said({ energy: 1 })], nights }))!.options[0].act).toEqual({ type: 'leve', cut: 30 });
});
test('jogo amanhã: pergunta a prioridade em vez de decidir', () => {
  const p = think(base({ tomorrow: [{ title: 'Futebol com a turma', start: 600 }] }))!;
  expect([p.key, p.mode]).toEqual(['jogo', 'perguntar']);
});
test('volta depois de 14 dias começa leve', () => expect(think(base({ history: [{ date: back(16), sets: 15 }] }))!.key).toBe('volta'));
test('músculo cansado aponta a ficha descansada', () => {
  const sheets = [{ id: 'a', title: 'Pernas', weakest: { muscle: 'Quadríceps', value: 0.4 } }, { id: 'b', title: 'Costas', weakest: { muscle: 'Costas', value: 1 } }];
  expect(think(base({ sheets }))!.options[0].act).toEqual({ type: 'trocar', sheet: 'b' });
});
test('semana acima do normal só pesa junto com cansaço relatado', () => {
  const history = [...[8, 15, 22, 29].map((n) => ({ date: back(n), sets: 20 })), { date: back(2), sets: 40 }];
  expect(think(base({ history }))).toBeNull();
  expect(think(base({ history, feelings: [said({ energy: 1 }, back(1)), said({ energy: 1 }, back(2))] }))!.key).toBe('carga');
});
test('treino perdido não acumula e oferece hoje', () => {
  const p = think(base({ plan: null, tries: [{ date: back(1), done: false }] }))!;
  expect(p.options.map((o) => o.act)).toEqual([{ type: 'mover', date: T }, { type: 'manter' }]);
});
test('duas faltas seguidas perguntam a causa e a resposta ajusta o próximo treino', () => {
  const tries = [{ date: back(1), done: false }, { date: back(3), done: false }];
  expect(think(base({ tries }))!.key).toBe('barreira');
  expect(think(base({ tries, feelings: [said({ barrier: 'tempo' }, back(1))] }))!.options[0].act).toEqual({ type: 'curta', minutes: 25 });
});
test('prova na agenda oferece manutenção; depois de aceitar, os treinos vêm curtos', () => {
  const upcoming = [{ title: 'Prova de cálculo', date: addDaysIso(T, 4) }];
  expect(think(base({ upcoming }))!.options[0].act).toEqual({ type: 'foco', until: addDaysIso(T, 4) });
  expect(think(base({ upcoming, focusUntil: addDaysIso(T, 4) }))!.options[0].act).toEqual({ type: 'curta', minutes: 30 });
});
test('amanhã cedo: avisa a hora da cama só à noite', () => {
  const tomorrow = [{ title: 'Voo', start: 6 * 60 }];
  expect(think(base({ tomorrow }))).toBeNull();
  expect(think(base({ tomorrow, plan: null, minute: 19 * 60 }))!.key).toBe('cedo');
});
test('dia da semana que quase nunca cabe vira pergunta, com pelo menos 4 tentativas', () => {
  const tries = [7, 14, 21, 28].map((n) => ({ date: back(n), done: false }));
  const o = { plan: null, trainedToday: true, history: [{ date: back(1), sets: 9 }] };
  expect(think(base({ ...o, tries: tries.slice(0, 3) }))?.key).not.toBe('diafraco');
  expect(proposals(base({ ...o, tries })).find((p) => p.key === 'diafraco')!.options[0].act).toMatchObject({ type: 'dia', from: 2 });
});
test('platô olha a causa antes de mandar trocar', () => {
  const lifts = [{ name: 'Supino', scores: [60, 62, 64, 64, 63, 64, 62], days: 40 }];
  const nights = Array.from({ length: 12 }, (_, n) => ({ date: back(n * 2 + 7), minutes: 390, watch: false }));
  expect(think(base({ lifts, nights }))!.options[0].act).toEqual({ type: 'abrir', route: '/sono' });
  expect(think(base({ lifts: [{ ...lifts[0], scores: [60, 62, 64, 64, 63, 64, 66] }] }))).toBeNull();
});

describe('memória', () => {
  const weak = { feelings: [said({ energy: 1 })] };
  test('dispensar cala por 7 dias; duas vezes seguidas, por 28', () => {
    expect(think(base({ ...weak, decisions: [chose('cansaco', back(6), 'dispensar')] }))).toBeNull();
    expect(think(base({ ...weak, decisions: [chose('cansaco', back(7), 'dispensar')] }))!.key).toBe('cansaco');
    expect(think(base({ ...weak, decisions: [chose('cansaco', back(20), 'dispensar'), chose('cansaco', back(10), 'dispensar')] }))).toBeNull();
  });
  test('o que virou treino com a pessoa passa na frente', () => {
    const decisions = [10, 20, 30].map((n) => chose('tempo', back(n), 'curta', { type: 'curta', minutes: 30 }));
    const tries = [10, 20, 30].map((n) => ({ date: back(n), done: false }));
    const i = base({ blocks: [event('Aula', 18 * 60 + 35, 90)], decisions, tries, trainingDays: [2] });
    expect(learned(i).curta).toEqual({ done: 0, known: 3 });
    expect(think(i)!.options[0].act.type).toBe('encaixar');
  });
  test('sem registro é desconhecido, não fracasso', () => {
    const d = chose('tempo', back(5), 'curta', { type: 'curta', minutes: 30 });
    expect(outcomeOf(d, base())).toBe('desconhecido');
    expect(outcomeOf(d, base({ history: [{ date: back(5), sets: 6 }] }))).toBe('feito');
    expect(learned(base({ decisions: [d] }))).toEqual({});
  });
});

test('toda proposta explica de onde veio, o ganho e tem saída sem mudar nada', () => {
  const cases = [
    base({ blocks: [event('Aula', 18 * 60 + 35, 90)] }), base({ feelings: [said({ energy: 1 })] }), base({ history: [{ date: back(20), sets: 9 }] }),
    base({ tomorrow: [{ title: 'Jogo', start: 600 }] }), base({ plan: null, trainedToday: true, food: { meals: 3, proteinLeft: 40 }, minute: 19 * 60 }),
  ];
  for (const c of cases) for (const p of proposals(c)) {
    expect(p.why.length).toBeGreaterThan(0); expect(p.benefit).toBeTruthy();
    expect(p.options.some((o) => o.act.type === 'manter')).toBe(true);
    expect(JSON.stringify(p)).not.toMatch(/HRV|sono profundo|testosterona|cortisol|glicog/i);
  }
});

test('seis semanas cheias pedem alívio; semana leve no meio ou escolha recente calam', () => {
  const full = Array.from({ length: 42 }, (_, n) => n + 1).filter((n) => n % 7 < 3).map((n) => ({ date: addDaysIso(base().date, -n), sets: 16 }));
  const keys = (o: Partial<BrainInput>) => proposals(base(o)).map((p) => p.key);
  expect(keys({ history: full })).toContain('semanas');
  expect(keys({ history: full.map((h, n) => (n < 3 ? { ...h, sets: 5 } : h)) })).not.toContain('semanas');
  expect(keys({ history: full.slice(0, 12) })).not.toContain('semanas');
  expect(keys({ history: full, decisions: [{ id: 'x', date: addDaysIso(base().date, -10), at: 1, key: 'semanas', choice: 'manter' }] })).not.toContain('semanas');
});

test('plantão que atravessa a noite impede sugestão incompatível de deitar', () => {
  const input = base({ tomorrow:[{title:'Voo',start:360}], plan:null, minute:1140,
    blocks:[event('Plantão',1140,300)], tomorrowBusy:[{fromMin:0,toMin:420}] });
  expect(proposals(input).some(p=>p.key==='cedo' || p.key==='noites')).toBe(false);
});

test('disponibilidade declarada não substitui um compromisso fixo simultâneo',()=>{
  const all=proposals(base({feelings:[said({minutes:30})], blocks:[event('Plantão',1080,300)]}));
  const t=all.find(p=>p.key==='tempo');
  expect(t?.note).toContain('Plantão');
  expect(t?.options.some(o=>o.act.type==='curta')).toBe(false);
});
