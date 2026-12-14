import type { Food } from '../types';
import taco from '../../../assets/data/taco.json';

export const TACO = taco as Food[];
export const food = (name: string): Food => {
  const f = TACO.find((x) => x.name === name);
  if (!f) throw new Error(`sem ${name}`);
  return f;
};
