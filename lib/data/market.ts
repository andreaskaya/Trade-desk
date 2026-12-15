import type { Asset, AssetId, Candle, Series } from "@/types/trading";
import { ASSETS } from "../assets";
import { cached } from "./cache";

const BAR = 900;
const BARS = 6000;

const hash = (n: number, seed: number) => {
  let x = Math.imul((n | 0) ^ seed, 0x45d9f3b);
  x = Math.imul(x ^ (x >>> 16), 0x45d9f3b);
  return (((x ^ (x >>> 16)) >>> 0) / 4294967295) * 2 - 1;
};

const noise = (t: number, period: number, seed: number) => {
  const i = Math.floor(t / period);
  const f = t / period - i;
  const w = f * f * (3 - 2 * f);
  return hash(i, seed) * (1 - w) + hash(i + 1, seed) * w;
};

const OCTAVES = [2592000, 604800, 172800, 43200, 14400, 3600, 900, 180];

const WEEK = 604_800;
const WEEKEND = 172_800;
const FIRST_CLOSE = 165_600; // Fri 1970-01-02 22:00 UTC

/** Seconds of trading time: weekends are skipped so closed markets reopen without a fake gap. */
const tradingTime = (t: number) => {
  const n = Math.floor((t - FIRST_CLOSE) / WEEK);
  return t - n * WEEKEND - Math.min(t - FIRST_CLOSE - n * WEEK, WEEKEND);
};

const walk = (t: number, seed: number) =>
  OCTAVES.reduce((n, p, i) => n + noise(t, p, seed + i * 101) * Math.sqrt(p / 86400), 0);

const shared = new Map<number, [number, number]>();

/** Common dollar and risk-appetite drivers so simulated assets co-move. */
function factors(t: number): [number, number] {
  let f = shared.get(t);
  if (!f) {
    if (shared.size > 60_000) shared.clear();
    f = [walk(t, 4242), walk(t, 9393)];
    shared.set(t, f);
  }
  return f;
}

/** Deterministic fractal price path: same timestamp, same price. */
export function simPrice(a: Asset, t: number) {
  const seed = [...a.id].reduce((n, ch) => n * 31 + ch.charCodeAt(0), 7) | 0;
  const tt = a.sim.weekend ? t : tradingTime(t);
  const { usd, risk } = a.sim;
  const [u, r] = factors(tradingTime(t));
  const x = walk(tt, seed) * Math.sqrt(1 - usd * usd - risk * risk) + usd * u + risk * r;
  return a.sim.base * Math.exp(x * a.sim.vol);
}

const closed = (t: number) => {
  const day = (Math.floor(t / 86400) + 4) % 7;
  const h = Math.floor((t % 86400) / 3600);
  return day === 6 || (day === 5 && h >= 22) || (day === 0 && h < 22);
};

const memo = new Map<string, Candle>();

function simBar(a: Asset, t: number, nowSec: number): Candle {
  const done = t + BAR <= nowSec;
  const hit = done ? memo.get(`${a.id}:${t}`) : undefined;
  if (hit) return hit;
  const end = Math.min(t + BAR, nowSec);
  const pts = [t];
  for (let s = t + 180; s < end; s += 180) pts.push(s);
  pts.push(end);
  const p = pts.map((s) => simPrice(a, s));
  const bar = { time: t, open: p[0], high: Math.max(...p), low: Math.min(...p), close: p[p.length - 1] };
  if (done) {
    if (memo.size > 60_000) memo.clear();
    memo.set(`${a.id}:${t}`, bar);
  }
  return bar;
}

export function simCandles(a: Asset, nowSec: number, bars = BARS): Candle[] {
  const out: Candle[] = [];
  for (let t = Math.floor(nowSec / BAR) * BAR; out.length < bars; t -= BAR) {
    if (a.sim.weekend || !closed(t)) out.push(simBar(a, t, nowSec));
  }
  return out.reverse();
}

async function twelveData(a: Asset, key: string): Promise<Series> {
  const q = new URLSearchParams({ symbol: a.td, interval: "15min", outputsize: "5000", timezone: "UTC", order: "asc", apikey: key });
  const res = await fetch(`https://api.twelvedata.com/time_series?${q}`, { cache: "no-store", signal: AbortSignal.timeout(8000) });
  const body = (await res.json()) as { status?: string; message?: string; values?: Record<string, string>[] };
  if (!res.ok || body.status !== "ok" || !body.values?.length) throw new Error(body.message ?? `TwelveData ${res.status}`);
  const candles = body.values.map((v) => ({
    time: Date.parse(`${v.datetime.replace(" ", "T")}Z`) / 1000,
    open: Number(v.open),
    high: Number(v.high),
    low: Number(v.low),
    close: Number(v.close),
  }));
  return { candles, source: "live", fetchedAt: Date.now() };
}

const sim = (a: Asset) =>
  cached<Series>(`sim:${a.id}`, 3000, async () => ({
    candles: simCandles(a, Math.floor(Date.now() / 1000)),
    source: "sim",
    fetchedAt: Date.now(),
  }));

const retryAt = new Map<AssetId, number>();

/** 15m base series. `focus` = selected asset, refreshed 10x more often than the rest to save API credits. */
export async function getSeries(id: AssetId, focus = false): Promise<Series> {
  const a = ASSETS[id];
  const key = process.env.TWELVEDATA_API_KEY;
  if (!key || Date.now() < (retryAt.get(id) ?? 0)) return sim(a);
  const ttl = (Number(process.env.TWELVEDATA_TTL_SEC) || 180) * 1000 * (focus ? 1 : 10);
  try {
    return await cached(`td:${id}`, ttl, () => twelveData(a, key));
  } catch (e) {
    retryAt.set(id, Date.now() + 300_000);
    console.warn(`[market] ${id}: ${(e as Error).message}`);
    return sim(a);
  }
}
