import { carrySlots, daySummary, eventsForDay, localTime, type Cycle } from './schedule';
import type { Block } from './types';
const date = '2026-12-31';
const turn = (cycle: Cycle, start = 1140, length = 720) => ({
  id:'one', uid:'one', title:'Plantão', source:'local' as const, recurring:cycle !== 'once', cycle,
  start:localTime(date,start),end:localTime(date,start+length),
});
const spans = (d:string,cycle:Cycle) => eventsForDay(d,[turn(cycle)]).map(e=>[e.fromMin,e.toMin]);
test('plantão noturno único fica em dois dias',()=>{
  expect(spans(date,'once')).toEqual([[1140,1440]]);
  expect(spans('2027-01-01','once')).toEqual([[0,420]]);
});
test('escala não aparece antes da origem nem durante a folga',()=>{
  expect(spans('2026-12-29','12x36')).toEqual([]);
  expect(spans('2027-01-01','12x36')).toEqual([[0,420]]);
  expect(spans('2027-01-02','12x36')).toEqual([[1140,1440]]);
});
test('diário separa continuação e novo início',()=>{
  expect(spans(date,'daily')).toEqual([[1140,1440]]);
  expect(spans('2027-01-01','daily')).toEqual([[0,420],[1140,1440]]);
});
test('diário legado respeita a origem',()=>{
  const old = {...turn('daily'),cycle:undefined,daily:true};
  expect(eventsForDay('2026-12-30',[old])).toHaveLength(0);
  expect(eventsForDay('2027-01-02',[old])).toHaveLength(2);
});
test('semanal e turnos longos',()=>{
  expect(spans('2027-01-07','weekly')).toEqual([[1140,1440]]);
  expect(spans('2027-01-01','24x48')).toEqual([[0,1140]]);
  expect(spans('2027-01-03','24x48')).toEqual([[1140,1440]]);
  expect(spans('2027-01-03','24x72')).toEqual([]);
  expect(spans('2027-01-04','24x72')).toEqual([[1140,1440]]);
});
test('meia-noite exata não cria ocupação no dia seguinte',()=>{
  expect(eventsForDay('2027-01-01',[turn('once',1380,60)])).toHaveLength(0);
});
test('iCal de vários dias ocupa somente o recorte da data',()=>{
  expect(eventsForDay('2027-01-01',[{...turn('once',600,3000),source:'ical'}])[0]).toMatchObject({fromMin:0,toMin:1440});
});
test('conflito, janela de trabalho, sono e blocos adjacentes',()=>{
  const fixed:Block={id:'1',kind:'evento',start:600,durationMin:90,title:'Aula',fixed:true,status:'pendente',priority:5};
  const train:Block={...fixed,id:'2',kind:'treino',start:660,fixed:false};
  const result=daySummary([fixed,train],{start:480,end:590},400,800,470);
  expect(result.free).toEqual([{start:750,end:800}]);
  expect(result.conflict).toBe(train);
  expect(daySummary([fixed,{...train,start:690}],null,400,800,470).conflict).toBeUndefined();
});
test('adiamento considera o fim do plantão, trabalho, outro adiamento e sono',()=>{
  const shift:Block={id:'1',kind:'evento',start:0,durationMin:600,title:'Plantão',fixed:true,status:'pendente',priority:5};
  const a:Block={...shift,id:'2',fixed:false,kind:'treino',durationMin:60};
  const b:Block={...a,id:'3'};
  const windows = carrySlots([shift],[a,b],{start:650,end:700},420,820,{});
  expect([...windows.values()].map(v=>v.start)).toEqual([700,760]);
  expect(carrySlots([shift],[a,b],null,420,660,{}).has('3')).toBe(false);
  expect(carrySlots([shift],[a,b],null,420,660,{'2':false}).get('3')?.start).toBe(600);
  expect(carrySlots([shift],[a,b],null,420,600,{}).size).toBe(0);
});

test('mudar um dia da escala não muda a série, nem a parte que vira a noite', () => {
  const night = { id: 'n', uid: 'n', title: 'Plantão', start: localTime('2026-12-20', 1140), end: localTime('2026-12-21', 420), recurring: true, source: 'local' as const, cycle: '12x36' as const };
  const on = (d: string, e = night) => eventsForDay(d, [e]).map((x) => [x.fromMin, x.toMin]);
  expect(on('2026-12-22')).toEqual([[1140, 1440]]);
  const off = { ...night, skip: ['2026-12-22'] };
  expect(on('2026-12-22', off)).toEqual([]); expect(on('2026-12-23', off)).toEqual([]);
  expect(on('2026-12-24', off)).toEqual([[1140, 1440]]); expect(on('2026-12-20', off)).toEqual([[1140, 1440]]);
});
