import { fraction, nextPending, overlapsNight, reviewQueue } from './flow';
import { newMemory } from './memory';
import { AVOID, RECIPES, allowed, compatibleMeals, optionsForSlot } from '../state/taco';

test('metas ausentes não aparecem como concluídas',()=>{
  expect([fraction(20,0),fraction(0,0),fraction(1,2),fraction(120,100)]).toEqual([0,0,.5,1]);
});
test('fila mais antiga primeiro, inclusive vencendo agora',()=>{
  const cards = [5,1,3,2].map(n=>({id:String(n),memory:newMemory(n)}));
  expect(reviewQueue(cards,3)).toEqual(['1','2','3']);
});
test('treino volta ao exercício pendente mesmo após saltar para o último',()=>{
  const sets=['a','b','c'].map(exerciseId=>({exerciseId,done:exerciseId==='b'}));
  expect(nextPending(sets,'c')?.exerciseId).toBe('a');
  expect(nextPending(sets,'a')?.exerciseId).toBe('c');
  expect(nextPending(sets.map(s=>({...s,done:true})),'a')).toBeUndefined();
});
test('agenda respeita o começo, o meio e os limites do sono',()=>{
  expect(overlapsNight(1320,400,[{fromMin:1100,toMin:1350}],[])).toBe(true);
  expect(overlapsNight(1320,400,[],[{fromMin:60,toMin:120}])).toBe(true);
  expect(overlapsNight(1320,400,[],[{fromMin:400,toMin:500}])).toBe(false);
  expect(overlapsNight(540,940,[{fromMin:500,toMin:600}],[])).toBe(true);
});
test('plano antigo troca opção e descarta alternativas excluídas',()=>{
  const bad=RECIPES.find(r=>!allowed(r,['Leite']))!;
  const good=RECIPES.find(r=>allowed(r,['Leite']))!;
  expect(compatibleMeals([{option:bad,alternatives:[good,bad]}],['Leite'])).toEqual([{option:good,alternatives:[]}]);
  expect(compatibleMeals([{option:bad,alternatives:[]}],['Leite'])).toEqual([]);
});
test('combinações dos oito filtros nunca reintroduzem uma receita rejeitada',()=>{
  for(let n=0;n<2**AVOID.length;n++){
    const avoid=AVOID.filter((_,i)=>n & (1<<i)).map(([k])=>k);
    for (const slot of ['cafe','almoco','lanche','jantar'] as const) {
      expect(optionsForSlot(slot,avoid).every(r=>allowed(r,avoid))).toBe(true);
    }
  }
});

import { balanceMeals } from './mealBalance';
import { nutrientsOf } from './dietSwap';
test('combinação compara quatro metas sem alterar o plano original nem perder alternativas',()=>{
  const plan = (['cafe','almoco','lanche','jantar'] as const).map((slot,i)=>{
    const [option,...alternatives]=optionsForSlot(slot);
    return {id:slot, timeMin:400+i*180,title:slot,option,alternatives};
  });
  const snapshot=JSON.stringify(plan);
  const target=nutrientsOf(plan.flatMap(m=>m.alternatives[0].items));
  const changed=balanceMeals(plan,target);
  expect(nutrientsOf(changed.flatMap(m=>m.option.items))).toEqual(target);
  expect(JSON.stringify(plan)).toBe(snapshot);
  changed.forEach((m,i)=>{
    expect(m.timeMin).toBe(plan[i].timeMin);
    expect(m.alternatives.length).toBe(plan[i].alternatives.length);
  });
  expect(balanceMeals(plan,{...target,kcal:0})).toBe(plan);
});
