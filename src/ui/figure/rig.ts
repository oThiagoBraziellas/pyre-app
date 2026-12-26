// Esqueleto da pessoa dos exercícios: puro, sem React. Cada exercício descreve só quadril, tronco, mãos e pés;
// cotovelos e joelhos saem da conta de dois ossos. Tela de 200 × 200, tornozelo no chão em y = 178.
export type XY = [number, number];
export interface Pose {
  /** quadril */ h: XY;
  /** inclinação do tronco em graus: 0 em pé, + para a frente (direita), -90 deitado de costas */ l?: number;
  /** mão de perto e de longe */ a: XY; a2?: XY;
  /** pé de perto e de longe */ f: XY; f2?: XY;
  /** giro da cabeça além do tronco */ hd?: number;
  /** lado da dobra: cotovelos e joelhos */ e?: 1 | -1; e2?: 1 | -1; k?: 1 | -1; k2?: 1 | -1;
}
export type Prop =
  | 'bar' | 'rod' | 'backbar' | 'db' | 'dbv' | 'kb' | 'disc' | 'wheel' | 'rope'
  | ['pad' | 'bench', number, number, number, number]
  | ['cable' | 'lever' | 'flever', number, number]
  | ['box', number, number, number, number]
  | ['top', number]
  | ['roll' | 'sled'];
export interface Move { /** f = de frente */ v?: 'f'; p: Pose[]; eq?: Prop[]; ms?: number; /** ciclo contínuo em vez de vai e volta */ loop?: boolean }

export const BONE = { torso: 36, arm: 22, fore: 22, thigh: 31, shin: 31 };
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const mix = (a: XY, b: XY, t: number): XY => [lerp(a[0], b[0], t), lerp(a[1], b[1], t)];

/** Junta do meio de um membro; se o alvo estiver longe demais, a ponta encosta no limite. */
export function bend(a: XY, b: XY, l1: number, l2: number, side: number): { mid: XY; end: XY } {
  const dx = b[0] - a[0]; const dy = b[1] - a[1];
  const raw = Math.hypot(dx, dy) || 0.001;
  const d = Math.min(Math.max(raw, Math.abs(l1 - l2) + 3), l1 + l2 - 0.4);
  const ux = dx / raw; const uy = dy / raw;
  const along = (l1 * l1 - l2 * l2 + d * d) / (2 * d);
  const off = Math.sqrt(Math.max(0, l1 * l1 - along * along)) * side;
  return { mid: [a[0] + ux * along + uy * off, a[1] + uy * along - ux * off], end: [a[0] + ux * d, a[1] + uy * d] };
}

const far = (p: Pose) => ({ a2: p.a2 ?? [p.a[0] + 5, p.a[1] - 1] as XY, f2: p.f2 ?? [p.f[0] + 7, p.f[1] - 1] as XY });

export interface Limb { from: XY; mid: XY; end: XY }
export interface Body { shoulder: XY; hip: XY; lean: number; head: XY; headTilt: number; arm: Limb; arm2: Limb; leg: Limb; leg2: Limb; front: boolean }

export function body(p: Pose, front: boolean): Body {
  const lean = p.l ?? 0; const r = lean * Math.PI / 180;
  const dir: XY = [Math.sin(r), -Math.cos(r)];
  const shoulder: XY = [p.h[0] + dir[0] * BONE.torso, p.h[1] + dir[1] * BONE.torso];
  const head: XY = [shoulder[0] + dir[0] * 28 + (front ? 0 : 3 * Math.cos(r)), shoulder[1] + dir[1] * 28 + (front ? 0 : 3 * Math.sin(r))];
  const headTilt = lean + (p.hd ?? 0);
  const limb = (from: XY, to: XY, l1: number, l2: number, side: number): Limb => ({ from, ...bend(from, to, l1, l2, side) });
  if (front) {
    const cx = p.h[0];
    const outer = (from: XY, to: XY, l1: number, l2: number, dirX: number, pick?: number) => {
      const a = limb(from, to, l1, l2, 1); const b = limb(from, to, l1, l2, -1);
      const out = (a.mid[0] - b.mid[0]) * dirX >= 0 ? a : b;
      return pick === -1 ? (out === a ? b : a) : out;
    };
    const flip = ([x, y]: XY): XY => [2 * cx - x, y];
    const s: XY = [shoulder[0] + 17, shoulder[1] + 4]; const s2: XY = [shoulder[0] - 17, shoulder[1] + 4];
    const h: XY = [p.h[0] + 8, p.h[1]]; const h2: XY = [p.h[0] - 8, p.h[1]];
    return { shoulder, hip: p.h, lean, head, headTilt, front,
      arm: outer(s, p.a, BONE.arm, BONE.fore, 1, p.e), arm2: outer(s2, p.a2 ?? flip(p.a), BONE.arm, BONE.fore, -1, p.e2 ?? p.e),
      leg: outer(h, p.f, BONE.thigh, BONE.shin, 1, p.k), leg2: outer(h2, p.f2 ?? flip(p.f), BONE.thigh, BONE.shin, -1, p.k2 ?? p.k) };
  }
  const o = far(p);
  return { shoulder, hip: p.h, lean, head, headTilt, front,
    arm: limb(shoulder, p.a, BONE.arm, BONE.fore, p.e ?? -1), arm2: limb([shoulder[0] + 3, shoulder[1]], o.a2, BONE.arm, BONE.fore, p.e2 ?? p.e ?? -1),
    leg: limb(p.h, p.f, BONE.thigh, BONE.shin, p.k ?? 1), leg2: limb([p.h[0] + 3, p.h[1]], o.f2, BONE.thigh, BONE.shin, p.k2 ?? p.k ?? 1) };
}

/** Pose no instante `t` (0 a 1) do ciclo: vai e volta com pausa nas pontas, ou gira pela lista. */
export function poseAt(m: Move, t: number): Pose {
  const n = m.p.length;
  if (n === 1) return m.p[0];
  let i: number; let k: number;
  if (m.loop) { const x = (t % 1) * n; i = Math.floor(x); k = x - i; }
  else {
    const u = t % 1; const tri = u < 0.5 ? u * 2 : 2 - u * 2;
    const held = Math.min(1, Math.max(0, (tri - 0.08) / 0.84)); // segura um instante nas pontas
    const x = held * held * (3 - 2 * held) * (n - 1); i = Math.min(n - 2, Math.floor(x)); k = x - i;
  }
  const a = m.p[i]; const b = m.p[(i + 1) % n]; const fa = far(a); const fb = far(b);
  const front = m.v === 'f';
  return { ...(k < 0.5 ? a : b), h: mix(a.h, b.h, k), l: lerp(a.l ?? 0, b.l ?? 0, k), a: mix(a.a, b.a, k), f: mix(a.f, b.f, k),
    a2: front && !a.a2 && !b.a2 ? undefined : front ? mix(a.a2 ?? [2 * a.h[0] - a.a[0], a.a[1]], b.a2 ?? [2 * b.h[0] - b.a[0], b.a[1]], k) : mix(fa.a2, fb.a2, k),
    f2: front && !a.f2 && !b.f2 ? undefined : front ? mix(a.f2 ?? [2 * a.h[0] - a.f[0], a.f[1]], b.f2 ?? [2 * b.h[0] - b.f[0], b.f[1]], k) : mix(fa.f2, fb.f2, k),
    hd: a.hd === undefined && b.hd === undefined ? undefined : lerp(a.hd ?? 0, b.hd ?? 0, k) };
}
