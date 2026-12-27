import {composeDay,type ContextDay} from './contextDay';
import type {Settings} from '../state/models';
import type {Block} from './types';

const id='2026-12-27';
const block=(kind:Block['kind'],start:number,durationMin:number):Block=>({
  id:kind,title:kind,kind,start,durationMin,status:'pendente',fixed:kind==='evento',priority:2,
});
const train=block('treino',1080,50);
const study=block('estudo',1140,50);
const meal=block('refeicao',1050,30);
const settings={wakeMin:420,bedtimeMin:1380,sleepGoalMin:480,work:null,mealGapMin:60,
 modules:{treino:true,dieta:true,sono:true,estudos:true,agenda:true}} as Settings;
function input(patch:Partial<ContextDay>={}):ContextDay{
 return {now:1020,settings,plan:{id,blocks:[train,study]},shortNights:0,loggedMeals:[],trained:false,
  sessionOpen:false,studied:0,due:0,tomorrow:[],estimate:(_,v)=>v.kind==='curta'?v.minutes:35,...patch};
}
const pick=(c:ContextDay,k:string)=>composeDay(c).result.blocks.find(b=>b.kind===k)!;
test('sem dados não cria jejum, déficit ou corte de treino',()=>{
 const day=composeDay(input());
 expect(day.changes).toHaveLength(0);
 expect(day.summary.dieta).toContain('Sem refeição registrada');
 expect(day.result.variant).toBeUndefined();
});
test('uma noite curta sozinha não muda o plano, só explica',()=>{
 const out=composeDay(input({sleep:320,shortNights:1}));
 expect(out.changes).toEqual([]);
 expect(out.warnings.join()).toContain('Uma noite só não muda o plano');
});
test('noites curtas repetidas mudam a prévia do treino e do estudo, sem escrever no original',()=>{
 const c=input({sleep:320,shortNights:2});
 const out=composeDay(c);
 expect(out.result.variant).toEqual({kind:'leve',cut:15});
 expect(pick(c,'estudo').durationMin).toBe(25);
 expect(c.plan.blocks[0].durationMin).toBe(50);
 expect(composeDay({...c,plan:out.result}).changes).toHaveLength(0);
});
test('energia boa declarada impede redução baseada apenas no sono',()=>{
 expect(composeDay(input({sleep:300,feeling:{id,energy:3}})).changes).toEqual([]);
});
test('dois registros curtos e cansaço usam o ajuste leve ampliado',()=>{
 expect(composeDay(input({shortNights:2,feeling:{id,energy:1}})).result.variant).toEqual({kind:'leve',cut:30});
});
test('refeição registrada e intervalo escolhido mudam treino e depois estudo',()=>{
 const c=input({lastMeal:1050,now:1060});
 expect(pick(c,'treino').start).toBe(1110);
 expect(pick(c,'estudo').start).toBe(1165);
 expect(pick({...c,settings:{...settings,mealGapMin:0}},'treino').start).toBe(1080);
});
test('respeita horário de refeição planejada e sua duração',()=>{
 const c=input({plan:{id,blocks:[meal,train,study]}});
 expect(pick(c,'treino').start).toBe(1140);
 // Mesmo deslocamento de 55 min antes ou depois. O desempate preserva a noite livre.
 expect(pick(c,'estudo').start).toBe(1085);
 expect(pick(c,'estudo').start+study.durationMin+5).toBe(pick(c,'treino').start);
});
test('um compromisso desloca uma refeição sem mudar sua duração',()=>{
 const c=input({plan:{id,blocks:[meal,block('evento',1050,25)]}});
 expect(pick(c,'refeicao')).toMatchObject({start:1075,durationMin:30});
});
test('sem tempo para a ficha completa, testa duração real da versão curta',()=>{
 const c=input({now:1060,plan:{id,blocks:[train,block('evento',1090,350)]}});
 expect(pick(c,'treino')).toMatchObject({start:1060,durationMin:30});
 expect(composeDay({...c,estimate:()=>40}).changes).toHaveLength(0);
});
test('módulos desligados não alteram o treino',()=>{
 const c=input({sleep:300,lastMeal:1050,shortNights:2,plan:{id,blocks:[train,meal,block('evento',1050,200)]},
  settings:{...settings,modules:{...settings.modules,sono:false,dieta:false,agenda:false}}});
 expect(composeDay(c).changes).toEqual([]);
});
test.each(['dor','mal','sono'] as const)('sinal %s suspende mudanças',signal=>{
 const c=input({sleep:300,feeling:{id,signal},lastMeal:1050});
 expect(composeDay(c).changes).toEqual([]);
});
test('nunca substitui sessão aberta, treino concluído ou atividade iniciada',()=>{
 expect(pick(input({sleep:280,sessionOpen:true}),'treino')).toEqual(train);
 expect(pick(input({sleep:280,trained:true}),'treino')).toEqual(train);
 const started={...train,status:'em_andamento' as const};
 expect(pick(input({sleep:280,plan:{id,blocks:[started]}}),'treino')).toEqual(started);
});
test('primeiro compromisso de amanhã protege o fim do dia',()=>{
 const c=input({plan:{id,blocks:[block('estudo',1330,50)]},tomorrow:[{start:360,end:420}]});
 expect(pick(c,'estudo').start).toBe(1210);
});
test('hábito só aparece em um espaço livre',()=>{
 const c=input({habit:'Ler',plan:{id,blocks:[block('evento',1020,180)]}});
 expect(composeDay(c).summary.rotina).toContain('20:00');
});

const clash=(blocks:Block[])=>blocks.some(a=>blocks.some(b=>a!==b && a.start<b.start+b.durationMin && b.start<a.start+a.durationMin));
test('refeição às 17h30 com espera de 60 min: treino 18h30 e estudo depois, sem repetir a mudança',()=>{
 const c=input({now:1051,lastMeal:1050,plan:{id,blocks:[train,study]}});
 const out=composeDay(c);
 expect(pick(c,'treino').start).toBe(1110);
 expect(pick(c,'estudo').start).toBe(1165);
 expect(out.used).toContain('Última refeição: 17:30 · espera de 60 min');
 expect(composeDay({...c,plan:out.result}).changes).toEqual([]);
});
test('plantão às 19h sem outra janela: não sobrepõe, explica e diz o que ficou de fora',()=>{
 const c=input({now:1051,lastMeal:1050,plan:{id,blocks:[train,block('evento',1140,300)]}});
 // Entre 18h30 e 19h cabem 30 min: só a versão curta, sem encostar no plantão.
 expect(pick(c,'treino')).toMatchObject({start:1110,durationMin:30});
 expect(clash(composeDay(c).result.blocks)).toBe(false);
 // Ficha que não encurta tanto fica de fora, com o motivo.
 const out=composeDay({...c,estimate:()=>40});
 expect(out.changes).toEqual([]);
 expect(out.left).toEqual([expect.objectContaining({id:'treino',why:expect.stringContaining('intervalo livre')})]);
 const work=composeDay(input({now:1051,lastMeal:1050,settings:{...settings,work:{start:1140,end:420}},plan:{id,blocks:[train]}}));
 expect(work.changes).toHaveLength(1); expect(work.result.blocks[0]).toMatchObject({start:1110,durationMin:30});
});
test('turno noturno de ontem ocupa a manhã de hoje',()=>{
 const c=input({now:0,settings:{...settings,wakeMin:0,work:{start:1320,end:480}},plan:{id,blocks:[block('treino',420,50)]}});
 expect(pick(c,'treino').start).toBeGreaterThanOrEqual(480);
});
test('sono desligado não usa o registro de sono',()=>{
 const off={...settings,modules:{...settings.modules,sono:false}};
 const out=composeDay(input({sleep:200,shortNights:3,settings:off}));
 expect(out.changes).toEqual([]); expect(out.used.join()).not.toContain('Sono');
});
test('aplicar a sugestão termina: a segunda leitura não propõe nada nem cria choque',()=>{
 for(const lastMeal of [undefined,1000,1050]) for(const shortNights of [0,2]) for(const energy of [undefined,1,3] as const) for(const start of [1050,1100,1200]) {
  const c=input({lastMeal,shortNights,sleep:300,now:1051,feeling:{id,energy},plan:{id,blocks:[train,study,block('evento',start,40)]}});
  const out=composeDay(c);
  expect(composeDay({...c,plan:out.result}).changes).toEqual([]);
  if(out.changes.length && !out.left.length) expect(clash(out.result.blocks)).toBe(false);
 }
});
