import type { Block, Interval } from './types';
import type { DayPlan, Settings, Checkin } from '../state/models';
import { subtract } from './freeWindows';
import { workOn } from './routine';
import { hm } from '../state/time';

export type Variant = NonNullable<DayPlan['variant']>;
export interface ContextDay {
  now: number; settings: Settings; plan: DayPlan; feeling?: Checkin;
  waterMl?:number; protein?:number; sleep?: number; shortNights: number; lastMeal?: number; loggedMeals: string[];
  trained: boolean; sessionOpen: boolean; studied: number; due: number;
  habit?: string; tomorrow: Interval[];
  estimate: (id: string, variant: Variant) => number | undefined;
}
const end = (b:Block) => b.start+b.durationMin;
const nearest = (free: Interval[], duration:number, preferred:number) =>
  free.filter(w=>w.end-w.start>=duration)
    .map(w=>Math.min(Math.max(preferred,w.start), w.end-duration))
    .sort((a,b)=>Math.abs(a-preferred)-Math.abs(b-preferred)||a-b)[0];
const clock = (min:number) => min===1440 ? '24:00' : hm(min);
export function composeDay(c: ContextDay) {
  const {settings:s, plan, feeling:f, now} = c;
  const on=s.modules;
  const tired=f?.energy===1 || f?.strain===3;
  const short=on.sono && c.sleep!==undefined && c.sleep>0 && c.sleep<s.sleepGoalMin-90;
  // Uma noite curta sozinha não decide: precisa se repetir ou vir com cansaço relatado.
  const gentle=tired || (short && c.shortNights>=2 && f?.energy!==3);
  const gap=on.dieta && on.treino ? s.mealGapMin ?? 0 : 0;
  const wake=on.sono ? s.wakeMin : 0;
  const bed=on.sono && s.bedtimeMin>wake ? s.bedtimeMin : 1440;
  const morning = on.agenda && on.sono ? c.tomorrow.filter(e=>e.start>60 && e.start<s.wakeMin+60).sort((a,b)=>a.start-b.start)[0] : undefined;
  const earlyBed = morning ? 1440+morning.start-60-s.sleepGoalMin : bed;
  const limit = Math.min(bed,earlyBed);
  const range={start:Math.max(wake,now),end:limit};
  const warnings:string[]=[];
  const changes:{before:Block;after:Block;why:string}[]=[];
  const blocks=plan.blocks.map(b=>({...b}));
  const tasks=blocks.filter(b=>b.status==='pendente' && !b.fixed);
  const train=tasks.find(b=>b.kind==='treino');
  const meals=tasks.filter(b=>b.kind==='refeicao' && !c.loggedMeals.includes(b.id.slice(5)) && end(b)>now);
  const study=tasks.filter(b=>(b.kind==='estudo' && c.studied<b.durationMin)||(b.kind==='revisao' && c.due>0));
  const enabled=(b:Block)=>b.kind==='evento'?on.agenda:b.kind==='treino'?on.treino:b.kind==='refeicao'?on.dieta:
    b.kind==='estudo'||b.kind==='revisao'?on.estudos:true;
  const busy: Interval[]=[];
  const work=workOn(s,plan.id);
  const left:{id:string;title:string;why:string}[]=[];
  const occupy=(b:Block)=>busy.push({start:b.start,end:end(b)});
  const free=(extra:Interval[]=[])=>subtract(range,[...busy,...extra]);
  const canTrain = train && on.treino && !c.trained && !c.sessionOpen && !f?.signal &&
    blocks.filter(b=>b.kind==='treino'&&b.status!=='pulado').length===1;
  const move=(b:Block,start:number,durationMin:number,why:string,subtitle=b.subtitle)=>{
    if(start!==b.start||durationMin!==b.durationMin||subtitle!==b.subtitle) {
      const before={...b};
      Object.assign(b,{start,durationMin,subtitle});
      changes.push({before,after:b,why});
    }
    occupy(b);
  };
  for(const b of blocks){
    if(!enabled(b)||b.status==='pulado'||b.status==='feito') continue;
    if((b===train&&canTrain)||meals.includes(b)||study.includes(b)) continue;
    occupy(b);
  }
  const nightConflict = on.sono && on.agenda && (blocks.some(b=>b.kind==='evento' && end(b)>limit) ||
    (s.bedtimeMin>wake && c.tomorrow.some(e=>e.start<wake)));
  if (nightConflict) warnings.push('Há um compromisso no período de sono. Confira a agenda antes de definir o descanso.');
  if (f?.signal) warnings.push('Você relatou um sinal de alerta hoje. Os ajustes ficam suspensos enquanto ele estiver marcado.');
  else if (short && !gentle && c.shortNights<2) warnings.push('A última noite foi curta. Uma noite só não muda o plano. Se houver cansaço, conte em “Algo mudou hoje?”.');
  if (range.start>=range.end || f?.signal) range.end=range.start;
  // Refeições podem coincidir com o intervalo de trabalho. Nunca inferir que um registro ausente é jejum.
  const mealWindows:Interval[]=[];
  for(const b of meals.filter(enabled).sort((a,b)=>a.start-b.start)){
    const slot=b.start<now ? undefined : nearest(free(),b.durationMin,b.start);
    if(slot!==undefined && Math.abs(slot-b.start)<=60) move(b,slot,b.durationMin,'Evita um compromisso sem mudar o cardápio.');
    else {
      if(b.start>=now && !f?.signal) warnings.push(b.title+' precisa de uma pausa combinada com você.');
      occupy(b);
    }
    mealWindows.push({start:b.start,end:end(b)+gap});
  }
  busy.push(...work);
  let variant=plan.variant;
  if(canTrain && train){
    const rest = gap && c.lastMeal!==undefined ? [{start:c.lastMeal,end:c.lastMeal+gap}] : [];
    const room=free([...mealWindows,...rest]).map(w=>({...w,start:Math.ceil(w.start/5)*5}));
    const longest=Math.max(0,...room.map(w=>w.end-w.start));
    const cap=Math.min(f?.minutes ?? 1440,longest);
    let duration=train.durationMin, note=train.subtitle;
    let choice=variant;
    if(!variant && gentle){
      const light:Variant={kind:'leve',cut:tired && on.sono && c.shortNights>=2 ? 30 : 15};
      const minutes=c.estimate(train.id,light);
      if(minutes && minutes<=duration){ choice=light; duration=minutes; note='Versão leve'; }
    }
    if(!choice && cap<duration && cap>=20){
      const compact:Variant={kind:'curta',minutes:Math.floor(cap/5)*5};
      const minutes=c.estimate(train.id,compact);
      if(minutes && minutes<=cap){choice=compact;duration=minutes;note='Versão curta';}
    }
    const start=duration>0 && duration<=cap ? nearest(room,duration,train.start) : undefined;
    if(start===undefined){
      occupy(train);
      left.push({id:train.id,title:train.title,why:longest<20 ? 'Nenhum intervalo livre de 20 min até o fim do dia.' : 'O maior intervalo livre tem '+Math.floor(longest)+' min e a ficha precisa de '+duration+'.'});
    } else {
      const why=[choice?.kind==='leve' && !variant ? (!tired ? 'Mais de uma noite bem abaixo da sua meta. Confira como se sente antes de aceitar.' : c.shortNights>=2 && on.sono ? 'Cansaço e noites abaixo da meta.' : 'Você relatou cansaço ou esforço alto.') : '',
        choice?.kind==='curta' && !variant ? 'A ficha completa não cabe no tempo livre.' : '',
        start!==train.start ? 'Horário compatível com a agenda e os outros blocos.' : '',
        gap && start!==train.start ? 'Intervalo pessoal após refeições incluído.' : ''].filter(Boolean).join(' ');
      move(train,start,duration,why,note);
      variant=choice;
    }
  }
  for(const b of study.filter(enabled).sort((a,b)=>(c.due ? Number(b.kind==='revisao')-Number(a.kind==='revisao') : 0)||a.start-b.start)){
    const gaps=free(on.treino && train ? [{start:train.start-5,end:end(train)+5}]:[]);
    const max=Math.max(0,...gaps.map(w=>w.end-w.start));
    const duration=Math.min(b.durationMin,gentle ? 25 : 50,Math.floor(max/5)*5);
    const start=duration>=10 ? nearest(gaps,duration,b.start) : undefined;
    if(start===undefined){occupy(b);if(!f?.signal)left.push({id:b.id,title:b.title,why:'Sem intervalo livre de 10 min.'});continue;}
    move(b,start,duration,[gentle && duration<b.durationMin?'Bloco menor pelo cansaço ou pelas noites curtas.':'',start!==b.start?'Encaixe entre os compromissos, as refeições e o treino.':duration<b.durationMin && !gentle?'Cabe inteiro no intervalo livre.':''].filter(Boolean).join(' '));
  }
  // Um bloco sem encaixe mantém o original. Não crie uma colisão nova com ele.
  const collision=changes.some(({after:a})=>blocks.some(b=>b.id!==a.id && enabled(b) &&
    b.status!=='feito' && b.status!=='pulado' && a.start < end(b) && b.start < end(a)));
  if(collision) {
    warnings.push('Os ajustes se sobrepõem a um bloco sem encaixe. Resolva o conflito na agenda.');
    changes.length=0;
    variant=plan.variant;
    blocks.forEach((b,i)=>Object.assign(b,plan.blocks[i]));
  }
  const habitSlot=!collision && c.habit && !f?.signal ? free().find(w=>w.end-w.start>=10):undefined;
  const result:DayPlan={...plan,variant,blocks:blocks.sort((a,b)=>a.start-b.start)};
  const nextMeal=Math.min(...meals.map(m=>m.start));
  const mealRelation=on.treino && !c.trained && !c.sessionOpen && train && Number.isFinite(nextMeal) ?
    (nextMeal>=end(train)?' Depois do treino.':nextMeal<train.start?' Antes do treino.':''):'';
  const summary={
    treino:!on.treino?'':f?.signal?'Adaptação suspensa pelo seu relato.':c.sessionOpen?'Sessão em andamento preservada.':c.trained?'Atividade já registrada hoje.':train?
      train.title+' · '+hm(train.start)+' · '+train.durationMin+' min'+(variant?.kind==='leve'?' · leve':variant?.kind==='curta'?' · curta':''):'Sem treino pendente hoje.',
    dieta:!on.dieta?'':(c.lastMeal===undefined?'Sem refeição registrada até agora.':'Último registro às '+hm(c.lastMeal)+'.')+
      (meals.length?' Próxima no plano às '+hm(nextMeal)+'.'+mealRelation:'')+
      (c.protein!==undefined?' Proteína registrada: '+Math.round(c.protein)+' g.':'')+
      (c.waterMl!==undefined?' Água registrada: '+c.waterMl+' ml.':''),
    estudos:!on.estudos?'':c.studied+' min registrados · '+(c.due===1?'1 cartão disponível':c.due+' cartões disponíveis')+(study.length?' · plano às '+hm(Math.min(...study.map(b=>b.start))):''),
    sono:!on.sono?'':(c.sleep ? 'Sono registrado · '+Math.floor(c.sleep/60)+'h '+c.sleep%60+'min.':'Sem registro de sono.')+
      (nightConflict?' Confira o turno.':limit<bed?' Agenda de amanhã antecipa o limite para '+clock(limit)+'.':' Atividades até '+clock(limit)+'.'),
    rotina:c.habit&&habitSlot ? 'Pausa livre às '+hm(habitSlot.start)+' · '+c.habit : 'Agenda, blocos fixos e atividades em andamento preservados.',
  };
  const events=on.agenda ? blocks.filter(b=>b.kind==='evento' && b.status!=='pulado').length : 0;
  const energy=f?.energy ? {1:'cansaço',2:'normal',3:'com energia'}[f.energy] : undefined;
  /** Só o que pesou nesta conta, para a pessoa conferir e corrigir. */
  const used=[
    ...work.map(w=>'Trabalho ou aula: '+hm(w.start)+' às '+clock(w.end)),
    events ? (events===1?'1 compromisso na agenda':events+' compromissos na agenda') : '',
    on.dieta && c.lastMeal!==undefined ? 'Última refeição: '+hm(c.lastMeal)+(gap?' · espera de '+gap+' min':'') : '',
    on.sono ? (c.sleep ? 'Sono: '+Math.floor(c.sleep/60)+'h'+String(c.sleep%60).padStart(2,'0')+(c.shortNights>1?' · '+c.shortNights+' noites curtas em 4 dias':'') : 'Sono de hoje: sem registro, não pesou') : '',
    energy ? 'Disposição: '+energy : '', f?.strain===3 ? 'Dia puxado' : '', f?.minutes ? 'Tempo para treinar: '+f.minutes+' min' : '',
    on.estudos && c.due ? (c.due===1?'1 cartão para revisar':c.due+' cartões para revisar') : '',
  ].filter(Boolean);
  return {result,changes,warnings,left,used,summary,short,tired};
}
