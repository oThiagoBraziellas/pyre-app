import type { AiQuotaResult, PushCapResult } from '../types';

/** Teto diário de notificações push (padrão 4). */
export function pushCap(sentToday: number, cap = 4): PushCapResult {
  const remaining = Math.max(0, cap - Math.max(0, sentToday));
  return { allowed: remaining > 0, remaining };
}

/** Limite diário de leituras de IA (padrão 5). `label` no formato '3/5'. */
export function aiQuota(usedToday: number, limit = 5): AiQuotaResult {
  const used = Math.min(Math.max(0, usedToday), limit);
  const remaining = limit - used;
  return { allowed: remaining > 0, remaining, used, limit, label: `${used}/${limit}` };
}
