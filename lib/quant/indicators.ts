import type { Candle, Timeframe } from "@/types/trading";

export const TF_SEC: Record<Timeframe, number> = { M15: 900, H1: 3600, H4: 14400, D1: 86400 };

export function resample(c: Candle[], tf: Timeframe): Candle[] {
  const sec = TF_SEC[tf];
  const out: Candle[] = [];
  for (const k of c) {
    const t = Math.floor(k.time / sec) * sec;
    const last = out[out.length - 1];
    if (last?.time === t) {
      last.high = Math.max(last.high, k.high);
      last.low = Math.min(last.low, k.low);
      last.close = k.close;
    } else out.push({ ...k, time: t });
  }
  return out;
}

export function ema(v: number[], n: number): number[] {
  const k = 2 / (n + 1);
  const out: number[] = [];
  v.forEach((x, i) => out.push(i ? x * k + out[i - 1] * (1 - k) : x));
  return out;
}

export function atrSeries(c: Candle[], n = 14): number[] {
  const out: number[] = [];
  c.forEach((k, i) => {
    const p = i ? c[i - 1].close : k.open;
    const tr = Math.max(k.high - k.low, Math.abs(k.high - p), Math.abs(k.low - p));
    out.push(i ? out[i - 1] + (tr - out[i - 1]) / Math.min(i + 1, n) : tr);
  });
  return out;
}

export const atr = (c: Candle[], n = 14) => atrSeries(c, n).at(-1) ?? 0;

export function rsi(v: number[], n = 14): number {
  let up = 0;
  let dn = 0;
  for (let i = 1; i < v.length; i++) {
    const d = v[i] - v[i - 1];
    const w = Math.min(i, n);
    up += (Math.max(d, 0) - up) / w;
    dn += (Math.max(-d, 0) - dn) / w;
  }
  return up + dn === 0 ? 50 : (100 * up) / (up + dn);
}

/** Percentile (0-100) of the current ATR% within its trailing window. */
export function volatility(c: Candle[], window = 500): number {
  if (c.length < 20) return 0;
  const a = atrSeries(c).map((x, i) => x / c[i].close).slice(-window);
  const now = a[a.length - 1];
  return Math.round((100 * a.filter((x) => x <= now).length) / a.length);
}
