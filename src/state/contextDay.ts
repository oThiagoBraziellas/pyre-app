import { nutrientsOf } from '../engines/dietSwap';
import { composeDay } from '../engines/contextDay';
import { isShort } from '../engines/brain';
import { isDue } from '../engines/memory';
import { sheetOf, workOn } from '../engines/routine';
import { slotNear } from '../engines/schedule';
import { eventsForDay, nightsByDate, previewDayPlan, versionOf } from './plan';
import { applyWithUndo, getState } from './store';
import { addDays, nowMin, todayISO } from './time';

type Data = ReturnType<typeof getState>['data'];
/** `asked`: a pessoa pediu para remarcar, então vale mesmo com as sugestões desligadas. */
export function contextAt(data: Data, at: Date, asked = false) {
  const date=todayISO(at), settings=data.settings.main, plan=data.blocks[date];
  if(!settings || !plan || (settings.brain===false && !asked)) return null;
  const on=settings.modules;
  const meals=on.dieta ? Object.values(data.meals).filter(m=>m.date===date && m.at<=at.getTime()) : [];
  const latest=meals.reduce((t,m)=>Math.max(t,m.at),0);
  const nights=on.sono ? [...nightsByDate(data.sleep).values()].filter(n=>n.date<=date && n.date>=addDays(date,-3) && n.minutes>0) : [];
  const sessions=on.treino ? Object.values(data.sessions):[];
  const habit=on.agenda ? Object.values(data.routines).find(r=>r.kind==='habit' && !r.paused && r.created<=date && !r.done.includes(date)) : undefined;
  const linked=composeDay({
    plan,settings,now:nowMin(at),feeling:data.checkins[date],
    waterMl:on.dieta ? data.water[date]?.ml : undefined,
    protein:meals.length?nutrientsOf(meals.flatMap(m=>m.items)).proteinG:undefined,
    lastMeal:latest ? nowMin(new Date(latest)) : undefined,
    loggedMeals:meals.flatMap(m=>m.mealId?[m.mealId]:[]),
    sleep:nights.find(n=>n.date===date)?.minutes,
    shortNights:nights.filter(n=>isShort(n.minutes,settings.sleepGoalMin)).length,
    tomorrow:on.agenda?eventsForDay(addDays(date,1),Object.values(data.events)).map(e=>({start:e.fromMin,end:e.toMin})):[],
    sessionOpen:sessions.some(s=>!s.endedAt && s.date===date),
    trained:on.treino && (sessions.some(s=>s.date===date && !!s.endedAt && s.sets.some(r=>r.done)) || Object.values(data.runs).some(r=>r.date===date)),
    studied:on.estudos?Object.values(data.study_sessions).filter(s=>s.date===date).reduce((sum,s)=>sum+s.minutes,0):0,
    due:on.estudos?Object.values(data.cards).filter(c=>isDue(c,at.getTime())).length:0,
    habit:habit?.title,
    estimate:(id,variant)=>{
      const t=data.templates[sheetOf(id)];
      return t ? versionOf(t,variant).estMin : undefined;
    },
  });
  return {...linked,date,plan,settings};
}

export async function acceptContext(preview: NonNullable<ReturnType<typeof contextAt>>) {
  const s=getState();
  const live=contextAt(s.data,new Date());
  if(!live || live.date!==preview.date || s.data.blocks[preview.date]!==preview.plan ||
    JSON.stringify(live.result)!==JSON.stringify(preview.result) || !live.changes.length) {
    s.showToast('Seu dia mudou. Confira a prévia atualizada.');
    return false;
  }
  return applyWithUndo([{c:'blocks',item:live.result}],'Plano de hoje atualizado. Sua rotina continua igual.');
}

/** Próximo dia com lugar para o que não coube hoje, no horário mais perto do original. */
export function laterSlot(date: string, blockId: string) {
  const {data}=getState(), settings=data.settings.main;
  const block=data.blocks[date]?.blocks.find(b=>b.id===blockId && b.status==='pendente');
  if(!block || !settings) return null;
  for(const n of [1,2,3]) {
    const day=addDays(date,n), plan=previewDayPlan(day), id=block.id+'-adiado';
    if(!plan || plan.blocks.some(b=>b.id===id || (block.kind==='treino' && b.kind==='treino' && b.status!=='pulado'))) continue;
    const start=slotNear(plan.blocks,workOn(settings,day),settings.wakeMin,settings.bedtimeMin,block.durationMin,block.start);
    if(start!==undefined) return {day,plan,block:{...block,id,start}};
  }
  return null;
}
export async function postpone(date: string, blockId: string, text: string) {
  const to=laterSlot(date,blockId), today=getState().data.blocks[date];
  if(!to || !today) { getState().showToast('O plano mudou. Confira de novo.'); return false; }
  return applyWithUndo([
    {c:'blocks',item:{...today,blocks:today.blocks.map(b=>b.id===blockId?{...b,status:'pulado' as const}:b)}},
    {c:'blocks',item:{...to.plan,blocks:[...to.plan.blocks,to.block].sort((a,b)=>a.start-b.start)}},
  ],text);
}
