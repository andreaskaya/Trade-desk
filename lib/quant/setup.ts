import { TIMEFRAMES, type Candle, type Sentiment, type Side, type TfBias, type Timeframe, type TradeSetup, type Zone } from "@/types/trading";
import { ema, resample, rsi } from "./indicators";

const WEIGHT: Record<Timeframe, number> = { M15: 0.15, H1: 0.2, H4: 0.3, D1: 0.35 };
export const MIN_RR = 1.5;

export function tfBias(c: Candle[], tf: Timeframe): TfBias {
  const v = c.map((x) => x.close);
  if (v.length < 30) return { tf, bias: "neutral", score: 0, rsi: 50 };
  const f = ema(v, 20);
  const s = ema(v, 50);
  const i = v.length - 1;
  const score = 0.4 * Math.sign(v[i] - s[i]) + 0.4 * Math.sign(f[i] - s[i]) + 0.2 * Math.sign(f[i] - f[i - 5]);
  return { tf, score, rsi: Math.round(rsi(v)), bias: toBias(score, 0.5) };
}

export const toBias = (x: number, t: number): Sentiment => (x >= t ? "bullish" : x <= -t ? "bearish" : "neutral");

export function multiBias(base: Candle[]) {
  const biases = TIMEFRAMES.map((tf) => tfBias(resample(base, tf), tf));
  const total = biases.reduce((n, b) => n + b.score * WEIGHT[b.tf], 0);
  return { biases, total, bias: toBias(total, 0.25) };
}

export function riskReward(entry: number, stop: number, tp: number) {
  const r = Math.abs(entry - stop);
  return r ? Math.round((Math.abs(tp - entry) / r) * 100) / 100 : 0;
}

export function buildSetup(
  price: number,
  a: number,
  total: number,
  levels: Zone[],
): { setup: TradeSetup | null; noTrade: string | null } {
  const bias = toBias(total, 0.25);
  if (bias === "neutral" || !a) return { setup: null, noTrade: "Timeframes conflict: no directional edge." };
  const side: Side = bias === "bullish" ? "long" : "short";
  const d = side === "long" ? 1 : -1;
  const own = side === "long" ? ["support", "ob_bull", "fvg_bull"] : ["resistance", "ob_bear", "fvg_bear"];
  const opp = side === "long" ? ["resistance", "ob_bear", "fvg_bear"] : ["support", "ob_bull", "fvg_bull"];
  const near = (z: Zone) => (d > 0 ? z.high : z.low);
  const far = (z: Zone) => (d > 0 ? z.low : z.high);

  const zone = levels
    .filter((z) => own.includes(z.kind) && d * (price - near(z)) >= 0 && d * (price - near(z)) <= a)
    .sort((x, y) => d * (near(y) - near(x)))[0];
  const entry = zone ? near(zone) : price - d * 0.5 * a;
  const raw = zone ? far(zone) - d * 0.25 * a : entry - d * 1.25 * a;
  const risk = Math.min(Math.max(Math.abs(entry - raw), 0.75 * a), 2.5 * a);
  const stop = entry - d * risk;

  const walls = levels
    .filter((z) => opp.includes(z.kind) && !z.kind.startsWith("fvg") && (z.touches ?? 2) >= 2)
    .map(far)
    .map((x) => (d * (x - entry)) / risk)
    .filter((r) => r > 0)
    .sort((x, y) => x - y);
  if (walls[0] !== undefined && walls[0] < 1)
    return { setup: null, noTrade: "Opposing level sits closer than 1R: poor asymmetry." };

  const r1 = walls[0] >= MIN_RR && walls[0] <= 3 ? walls[0] : 2;
  const tp1 = entry + d * r1 * risk;
  const tp2 = entry + d * Math.max(3, r1 + 1) * risk;
  return {
    noTrade: null,
    setup: {
      side,
      entry,
      stop,
      tp1,
      tp2,
      rr: riskReward(entry, stop, tp1),
      rr2: riskReward(entry, stop, tp2),
      confidence: Math.round(35 + Math.min(Math.abs(total), 1) * 30 + (zone ? 8 : 0)),
      thesis: `Trend-following ${side} on a pullback ${zone ? `into ${zone.tf} ${zone.kind.replace("_", " ")}` : "of 0.5 ATR"}.`,
      invalidation: `H1 close ${d > 0 ? "below" : "above"} the stop.`,
      engine: "rules",
    },
  };
}

/** Geometry guard for externally proposed setups (LLM output is never trusted as-is). */
export function validSetup(s: Pick<TradeSetup, "side" | "entry" | "stop" | "tp1" | "tp2">, price: number, a: number) {
  const d = s.side === "long" ? 1 : -1;
  const vals = [s.entry, s.stop, s.tp1, s.tp2];
  if (!a || !vals.every((v) => Number.isFinite(v) && v > 0)) return false;
  const risk = d * (s.entry - s.stop);
  return (
    risk >= 0.5 * a &&
    risk <= 4 * a &&
    Math.abs(s.entry - price) <= 3 * a &&
    d * (price - s.stop) > 0 &&
    d * (s.tp1 - price) > 0 &&
    d * (s.tp2 - s.tp1) >= 0 &&
    d * (s.tp1 - s.entry) >= MIN_RR * risk * 0.999
  );
}
