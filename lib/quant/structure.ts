import type { Candle, Timeframe, Zone } from "@/types/trading";
import { atr } from "./indicators";

interface Pivot {
  price: number;
  time: number;
}

export function pivots(c: Candle[], k = 3): Pivot[] {
  const out: Pivot[] = [];
  for (let i = k; i < c.length - k; i++) {
    const win = c.slice(i - k, i + k + 1);
    if (win.every((x) => x.high <= c[i].high)) out.push({ price: c[i].high, time: c[i].time });
    if (win.every((x) => x.low >= c[i].low)) out.push({ price: c[i].low, time: c[i].time });
  }
  return out;
}

export function supportResistance(c: Candle[], tf: Timeframe, per = 2): Zone[] {
  const a = atr(c);
  const last = c.at(-1);
  if (!last || !a) return [];
  const groups: Pivot[][] = [];
  for (const p of pivots(c).sort((x, y) => x.price - y.price)) {
    const g = groups.at(-1);
    if (g && p.price - g[0].price <= a * 0.6) g.push(p);
    else groups.push([p]);
  }
  const zones = groups.map((g) => ({
    tf,
    low: g[0].price - a * 0.05,
    high: g[g.length - 1].price + a * 0.05,
    time: Math.min(...g.map((p) => p.time)),
    touches: g.length,
  }));
  const below = zones.filter((z) => z.high < last.close).slice(-per);
  const above = zones.filter((z) => z.low > last.close).slice(0, per);
  return [
    ...below.map((z) => ({ ...z, kind: "support" as const })),
    ...above.map((z) => ({ ...z, kind: "resistance" as const })),
  ];
}

/** Unfilled 3-candle imbalances, trimmed to the part price has not revisited. */
export function fairValueGaps(c: Candle[], tf: Timeframe, per = 1): Zone[] {
  const a = atr(c);
  const out: Zone[] = [];
  for (let i = 2; i < c.length; i++) {
    const bull = c[i].low - c[i - 2].high > a * 0.25;
    const bear = c[i - 2].low - c[i].high > a * 0.25;
    if (!bull && !bear) continue;
    let low = bull ? c[i - 2].high : c[i].high;
    let high = bull ? c[i].low : c[i - 2].low;
    for (let j = i + 1; j < c.length && low < high; j++) {
      if (bull) high = Math.min(high, c[j].low);
      else low = Math.max(low, c[j].high);
    }
    if (high - low > a * 0.1) out.push({ kind: bull ? "fvg_bull" : "fvg_bear", tf, low, high, time: c[i - 1].time });
  }
  return latest(out, per);
}

/** Last opposite candle before a >1.5 ATR displacement, not yet closed through. */
export function orderBlocks(c: Candle[], tf: Timeframe, per = 1): Zone[] {
  const a = atr(c);
  const out: Zone[] = [];
  for (let i = 0; i < c.length - 1; i++) {
    const k = c[i];
    const next = c.slice(i + 1, i + 4);
    const bull = k.close < k.open && next.some((x) => x.close - k.high > a * 1.5);
    const bear = k.close > k.open && next.some((x) => k.low - x.close > a * 1.5);
    if (!bull && !bear) continue;
    const broken = c.slice(i + 1).some((x) => (bull ? x.close < k.low : x.close > k.high));
    if (!broken) out.push({ kind: bull ? "ob_bull" : "ob_bear", tf, low: k.low, high: k.high, time: k.time });
  }
  return latest(out, per);
}

const latest = (z: Zone[], per: number) => {
  const pick = (s: string) => z.filter((x) => x.kind.endsWith(s)).slice(-per);
  return [...pick("bull"), ...pick("bear")];
};

export const keyLevels = (c: Candle[], tf: Timeframe) => [
  ...supportResistance(c, tf),
  ...orderBlocks(c, tf),
  ...fairValueGaps(c, tf),
];
