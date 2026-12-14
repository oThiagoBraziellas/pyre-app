/** Limite simples por janela fixa de 1 minuto, em memória (uma única instância da API). */
export class RateLimiter {
  private hits = new Map<string, { windowStart: number; count: number }>();
  private perMinute: number;
  constructor(perMinute: number) {
    this.perMinute = perMinute;
  }

  allow(key: string, now = Date.now()): boolean {
    const w = this.hits.get(key);
    if (!w || now - w.windowStart >= 60_000) {
      this.hits.set(key, { windowStart: now, count: 1 });
      if (this.hits.size > 50_000) this.sweep(now);
      return true;
    }
    w.count += 1;
    return w.count <= this.perMinute;
  }

  private sweep(now: number) {
    for (const [k, w] of this.hits) if (now - w.windowStart >= 60_000) this.hits.delete(k);
  }
}
