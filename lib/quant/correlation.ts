import type { Candle } from "@/types/trading";

export function pearson(x: number[], y: number[]): number | null {
  const n = x.length;
  if (n < 10) return null;
  const mx = x.reduce((s, v) => s + v, 0) / n;
  const my = y.reduce((s, v) => s + v, 0) / n;
  let xy = 0;
  let xx = 0;
  let yy = 0;
  for (let i = 0; i < n; i++) {
    xy += (x[i] - mx) * (y[i] - my);
    xx += (x[i] - mx) ** 2;
    yy += (y[i] - my) ** 2;
  }
  return xx && yy ? xy / Math.sqrt(xx * yy) : null;
}

/** Log returns on timestamps both series share; multi-bar gaps are skipped. */
export function correlate(a: Candle[], b: Candle[], step: number, max: number) {
  const bm = new Map(b.map((k) => [k.time, k.close]));
  const common = a.filter((k) => bm.has(k.time));
  const x: number[] = [];
  const y: number[] = [];
  for (let i = 1; i < common.length; i++) {
    const p = common[i - 1];
    const k = common[i];
    if (k.time - p.time !== step) continue;
    x.push(Math.log(k.close / p.close));
    y.push(Math.log(bm.get(k.time)! / bm.get(p.time)!));
  }
  const xs = x.slice(-max);
  return { r: pearson(xs, y.slice(-max)), n: xs.length };
}
