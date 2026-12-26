import { useContext, useEffect, useState } from 'react';
import { Reduced } from './motion';

/** Relógio em segundos, ~30 quadros. Parado para quem reduz movimento. */
export function useClock(on = true) {
  const reduced = useContext(Reduced);
  const [t, setT] = useState(0);
  useEffect(() => {
    if (!on || reduced) return;
    const start = Date.now(); let last = 0; let id = 0;
    const tick = () => { const n = Date.now() - start; if (n - last >= 32) { last = n; setT(n / 1000); } id = requestAnimationFrame(tick); };
    id = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(id);
  }, [on, reduced]);
  return t;
}
