// Utilidades de data/hora no fuso do aparelho. Os motores recebem tudo já convertido.
const pad = (n: number) => String(n).padStart(2, '0');

export const todayISO = (d = new Date()) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
export const nowMin = (d = new Date()) => d.getHours() * 60 + d.getMinutes();
export const addDays = (iso: string, n: number) => {
  const [y, m, d] = iso.split('-').map(Number);
  return todayISO(new Date(y, m - 1, d + n));
};
export const weekdayOf = (iso: string) => {
  const [y, m, d] = iso.split('-').map(Number);
  return new Date(y, m - 1, d).getDay() as 0 | 1 | 2 | 3 | 4 | 5 | 6;
};
export const hm = (min: number) => `${pad(Math.floor(((min % 1440) + 1440) % 1440 / 60))}:${pad(((min % 60) + 60) % 60)}`;
export const parseHM = (s: string) => {
  const m = /^(\d{1,2})[:h](\d{2})$/.exec(s.trim());
  return m && Number(m[1]) < 24 && Number(m[2]) < 60 ? Number(m[1]) * 60 + Number(m[2]) : null;
};
export const dur = (min: number) => `${Math.floor(min / 60)}h ${pad(Math.round(min % 60))}m`;
export const mmss = (sec: number) => `${pad(Math.floor(Math.max(0, sec) / 60))}:${pad(Math.floor(Math.max(0, sec) % 60))}`;

export const WEEK_SHORT = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'];
const MONTHS = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'];
const MONTHS_LONG = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];
const WEEK_LONG = ['Domingo', 'Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta', 'Sábado'];

export const longDate = (iso: string) => {
  const [y, m, d] = iso.split('-').map(Number);
  const dt = new Date(y, m - 1, d);
  return `${WEEK_LONG[dt.getDay()]}, ${d} de ${MONTHS[m - 1]}`;
};
export const fullDate = (iso: string) => {
  const [, m, d] = iso.split('-').map(Number);
  return `${d} de ${MONTHS_LONG[m - 1]}`;
};
export const greeting = (min = nowMin()) => (min < 300 ? 'Boa noite' : min < 720 ? 'Bom dia' : min < 1080 ? 'Boa tarde' : 'Boa noite');

// Semana corrente começando na segunda.
export const weekOf = (iso: string) => {
  const wd = weekdayOf(iso);
  const monday = addDays(iso, wd === 0 ? -6 : 1 - wd);
  return Array.from({ length: 7 }, (_, i) => addDays(monday, i));
};

export const fmtInt = (n: number) => Math.round(n).toLocaleString('pt-BR');
export const fmt1 = (n: number) => n.toLocaleString('pt-BR', { minimumFractionDigits: 1, maximumFractionDigits: 1 });
