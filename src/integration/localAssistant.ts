import type { Access, Proposal } from '@/engines/assistant';
import { permission } from '@/engines/assistant';
import { getState } from '@/state/store';
import { newId, writeDoc } from '@/state/db';
import { nowMin, todayISO } from '@/state/time';
import { foodById } from '@/state/taco';
import type { DayPlan, Collections } from '@/state/models';

type Target = 'meals' | 'water' | 'blocks';

async function save<K extends Target>(collection: K, item: Collections[K], message: string) {
  const before = getState().data[collection][item.id];
  const account = getState().auth?.userId;
  const current = () => getState().data[collection][item.id];
  const update = async (data: Collections[K] | undefined) => {
    const last = current();
    await writeDoc(collection, item.id, data ?? null, !data);
    if (getState().auth?.userId !== account || current() !== last) return false;
    getState().hydrateRemote([{ collection, id: item.id, data, deleted: !data }]);
    return true;
  };
  if (!await update(item)) return 'Houve outra alteração durante o registro. Confira os dados antes de tentar novamente.';
  getState().showToast(message, async () => {
    if (current() !== item || getState().auth?.userId !== account) {
      getState().showToast('O registro já mudou. Confira os dados na tela de origem.');
      return;
    }
    try {
      const undone = await update(before);
      getState().showToast(undone ? 'Registro desfeito.' : 'Confira o registro na tela de origem.');
    } catch {
      getState().showToast('Não consegui desfazer. Confira o registro.');
    }
  });
  return message;
}

export async function applyProposal(proposal: Proposal, level: Access, confirmed: boolean, date: string, plan?: DayPlan) {
  const grant = permission(level, proposal);
  const state = getState();
  if (grant === 'read' || (grant === 'confirm' && !confirmed)) throw Error('Confirmação pendente.');
  const modules = state.data.settings.main?.modules;
  if (todayISO() !== date || !modules) throw Error('O dia mudou. Envie seu pedido outra vez.');
  if (proposal.kind === 'focus') {
    const block = proposal.block;
    if (!modules.estudos || !plan || plan !== state.data.blocks[date] || block.start < nowMin() || block.durationMin !== 25 || block.kind !== 'estudo')
      throw Error('O horário ou o plano mudou. Consulte uma nova janela.');
    const blocks = [...plan.blocks, { ...block, id: newId() }].sort((a, b) => a.start - b.start);
    return save('blocks', { ...plan, blocks }, 'Estudo incluído em Hoje.');
  }
  if (!modules.dieta) throw Error('Ligue Alimentação em Áreas e metas.');
  if (proposal.kind === 'water') {
    const ml = proposal.ml;
    if (!Number.isInteger(ml) || ml < 1 || ml > 2000) throw Error('Confira a quantidade de água.');
    const total = (state.data.water[date]?.ml ?? 0) + ml;
    return save('water', { id: date, date, ml: total }, `Água registrada. Total de hoje · ${total} ml.`);
  }
  if (proposal.kind !== 'meal' || !proposal.items.length || proposal.items.some(i =>
    foodById(i.food.id) !== i.food || !Number.isFinite(i.grams) || i.grams < 1 || i.grams > 5000))
    throw Error('Confira os alimentos e as quantidades.');
  return save('meals', { id: newId(), date, items: proposal.items, mealId: null, title: 'Refeição avulsa', at: Date.now() }, 'Refeição registrada em Dieta.');
}
