// Web: não existe central de saúde no navegador. As versões .ios e .android falam com o aparelho.
import type { Span } from '@/engines/health';

export interface HealthData { sleep: Span[]; weight: { at: number; kg: number }[]; steps: { date: string; count: number }[]; restingBpm: number | null }
export interface HealthWorkout { id: string; kind: 'forca' | 'corrida'; title: string; start: number; end: number; kcal: number; meters?: number }

export const hub: string | null = null;
/** `falta`: precisa instalar ou atualizar a central de saúde. */
export async function status(): Promise<'ok' | 'falta' | 'nao'> { return 'nao'; }
/** Pede as permissões. Falso quando a pessoa recusou tudo. */
export async function connect(): Promise<boolean> { return false; }
export async function read(_from: number, _to: number): Promise<HealthData> { return { sleep: [], weight: [], steps: [], restingBpm: null }; }
/** O que a pessoa não liberou. `all`: nada foi liberado. */
export async function missing(): Promise<{ list: string[]; all: boolean }> { return { list: [], all: false }; }
/** Repetir o mesmo `id` atualiza o registro, não cria outro. */
export async function write(_w: HealthWorkout[]): Promise<void> {}
/** Abre os ajustes de saúde do aparelho, onde a permissão é retirada. */
export async function manage(): Promise<void> {}
