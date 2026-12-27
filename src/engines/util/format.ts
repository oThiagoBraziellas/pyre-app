// Formatadores pt-BR sem depender de Intl (saída idêntica em qualquer runtime).

/** Separador de milhar com ponto: 2350 → '2.350'. */
export function fmtInt(n: number): string {
  const r = Math.round(n);
  const s = String(Math.abs(r)).replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  return r < 0 ? `-${s}` : s;
}

/** Minutos do dia → 'HH:MM' (com volta em 24h): 1170 → '19:30'. */
export function fmtHM(min: number): string {
  const m = ((Math.round(min) % 1440) + 1440) % 1440;
  return `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;
}

/** Duração: 438 → '7h 18m', 40 → '40m', 120 → '2h 00m'. */
export function fmtDur(min: number): string {
  const t = Math.max(0, Math.round(min));
  const h = Math.floor(t / 60);
  const m = t % 60;
  return h === 0 ? `${m} min` : m ? `${h}h ${String(m).padStart(2, '0')}m` : `${h}h`;
}

/** Peso com 1 casa e vírgula: 70 → '70,0 kg'. */
export function fmtKg(n: number): string {
  const r = Math.round(n * 10) / 10;
  const [i, d = '0'] = Math.abs(r).toFixed(1).split('.');
  return `${r < 0 ? '-' : ''}${fmtInt(Number(i))},${d} kg`;
}
