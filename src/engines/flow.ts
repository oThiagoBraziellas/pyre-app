import { memoryOf, type HasMemory } from './memory';

export function reviewQueue(cards: (HasMemory & { id:string })[], at:number) {
  return cards.map(c => ({id:c.id, due:memoryOf(c).due}))
    .filter(c => c.due <= at).sort((a,b) => a.due-b.due || a.id.localeCompare(b.id)).map(c=>c.id);
}

export function nextPending<T extends {exerciseId:string;done:boolean}>(sets:T[], current:string) {
  const ids = Array.from(new Set(sets.map(r => r.exerciseId)));
  const i = ids.indexOf(current);
  for (const id of [...ids.slice(i+1), ...ids.slice(0, Math.max(0,i))]) {
    const row = sets.find(r=>r.exerciseId===id && !r.done);
    if (row) return row;
  }
  return undefined;
}

export function overlapsNight(bed:number, wake:number, today:{fromMin:number;toMin:number}[], tomorrow:{fromMin:number;toMin:number}[]) {
  if (bed < wake) return today.some(e=>e.fromMin < wake && e.toMin > bed);
  return today.some(e=>e.toMin > bed) || tomorrow.some(e=>e.fromMin < wake);
}

export const fraction = (value:number,goal:number) => goal > 0 && Number.isFinite(value/goal) ? Math.max(0, Math.min(1,value/goal)) : 0;
