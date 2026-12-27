// Edição pontual das preferências: grava de uma vez e refaz no plano de hoje só o que a mudança afeta.
import { refreshKinds } from '@/engines/routine';
import type { BlockKind } from '@/engines/types';
import type { ModuleKey, PlannedMeal, Profile, Settings } from './models';
import { freshPlan } from './plan';
import { getState, saveAll } from './store';
import { addDays, todayISO } from './time';

export const KINDS: Record<ModuleKey, BlockKind[]> = { treino: ['treino'], dieta: ['refeicao'], estudos: ['estudo', 'revisao'], sono: [], agenda: [] };

export async function savePrefs(patch: { settings?: Partial<Settings>; profile?: Partial<Profile>; meals?: PlannedMeal[] }, kinds: BlockKind[] = []) {
  const { data } = getState();
  const settings = data.settings.main; const profile = data.profile.me;
  if (!settings || !profile) throw new Error('Seus dados ainda não chegaram neste aparelho.');
  const next = {
    ...data,
    settings: { main: { ...settings, ...patch.settings } }, profile: { me: { ...profile, ...patch.profile } },
    mealplan: { ...data.mealplan, ...Object.fromEntries((patch.meals ?? []).map((m) => [m.id, m])) },
  };
  // Exceções vencidas não ficam acumulando; ontem ainda vale para o turno que vira a noite.
  const { dayWork } = next.settings.main;
  if (patch.settings?.dayWork && dayWork) next.settings.main.dayWork = Object.fromEntries(Object.entries(dayWork).filter(([d]) => d >= addDays(todayISO(), -1)));
  const date = todayISO(); const plan = data.blocks[date];
  const fresh = plan && kinds.length ? freshPlan(date, next) : null;
  const blocks = plan && fresh ? refreshKinds(plan.blocks, fresh.blocks, kinds) : null;
  const reset = kinds.includes('treino') && !plan?.blocks.some((b) => b.kind === 'treino' && b.status !== 'pendente');
  await saveAll([
    ...(patch.settings ? [{ c: 'settings' as const, item: next.settings.main }] : []),
    ...(patch.profile ? [{ c: 'profile' as const, item: next.profile.me }] : []),
    ...(patch.meals ?? []).map((item) => ({ c: 'mealplan' as const, item })),
    ...(plan && blocks ? [{ c: 'blocks' as const, item: { ...plan, blocks, ...(reset ? { variant: undefined } : null) } }] : []),
  ]);
}
