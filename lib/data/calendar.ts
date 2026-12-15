import type { CalendarEvent, EventImpact } from "@/types/trading";
import { cached } from "./cache";

type Tpl = [string, string, EventImpact, string, number, number, number, number, number];

// title, currency, impact, unit, base, step, weekday, hourUTC, minute
const SIM: Tpl[] = [
  ["Industrial Production y/y", "CNY", "low", "%", 5.2, 0.2, 1, 2, 0],
  ["Empire State Manufacturing", "USD", "low", "", 4, 2, 1, 13, 30],
  ["ZEW Economic Sentiment", "EUR", "medium", "", 18, 3, 2, 10, 0],
  ["Claimant Count Change", "GBP", "medium", "K", 16, 5, 2, 7, 0],
  ["Core Retail Sales m/m", "USD", "medium", "%", 0.3, 0.1, 2, 13, 30],
  ["CPI y/y", "USD", "high", "%", 2.9, 0.1, 3, 13, 30],
  ["FOMC Rate Decision", "USD", "high", "%", 3.5, 0.25, 3, 19, 0],
  ["Unemployment Claims", "USD", "medium", "K", 225, 6, 4, 13, 30],
  ["Official Bank Rate", "GBP", "high", "%", 3.75, 0.25, 4, 12, 0],
  ["ECB Rate Decision", "EUR", "high", "%", 2.15, 0.25, 4, 13, 15],
  ["BoJ Policy Rate", "JPY", "high", "%", 0.75, 0.25, 5, 3, 0],
  ["Flash Manufacturing PMI", "USD", "medium", "", 51.5, 0.4, 5, 14, 45],
];

const noise = (n: number) => {
  const x = Math.sin(n * 12.9898) * 43758.5453;
  return Math.round((x - Math.floor(x)) * 4 - 2);
};

export function simCalendar(now = Date.now()): CalendarEvent[] {
  const week = Math.floor((now / 86_400_000 + 3) / 7);
  const monday = (week * 7 - 3) * 86_400_000;
  const round = (v: number) => Math.round(v * 100) / 100;
  return SIM.map(([title, currency, impact, unit, base, step, wd, h, m], i) => {
    const time = monday + (wd - 1) * 86_400_000 + h * 3_600_000 + m * 60_000;
    const val = (w: number) => round(base + noise(w * 31 + i) * step);
    const fc = (w: number) => round(val(w - 1) + Math.sign(noise(w * 17 + i)) * step);
    return {
      id: `sim-${week}-${i}`,
      title,
      currency,
      impact,
      unit,
      time: new Date(time).toISOString(),
      forecast: fc(week),
      previous: val(week - 1),
      actual: time < now ? val(week) : null,
      history: Array.from({ length: 6 }, (_, k) => round(val(week - 6 + k) - fc(week - 6 + k))),
      origin: "sim" as const,
    };
  }).sort((a, b) => a.time.localeCompare(b.time));
}

const num = (s?: string) => {
  const v = parseFloat((s ?? "").replace(/[,<>]/g, ""));
  return Number.isFinite(v) ? v : null;
};

async function forexFactory(): Promise<CalendarEvent[]> {
  const res = await fetch("https://nfs.faireconomy.media/ff_calendar_thisweek.json", { cache: "no-store", signal: AbortSignal.timeout(8000) });
  if (!res.ok) throw new Error(`Calendar feed ${res.status}`);
  const list = (await res.json()) as Record<string, string>[];
  return list
    .filter((e) => ["High", "Medium", "Low"].includes(e.impact) && e.title && Number.isFinite(Date.parse(e.date)))
    .map((e, i) => ({
      id: `ff-${Date.parse(e.date)}-${i}`,
      title: e.title.slice(0, 120),
      currency: e.country ?? e.currency,
      impact: e.impact.toLowerCase() as EventImpact,
      unit: /[%KMBT]$/.exec(e.forecast || e.previous || "")?.[0] ?? "",
      time: new Date(e.date).toISOString(),
      forecast: num(e.forecast),
      previous: num(e.previous),
      actual: num(e.actual),
      history: [],
      origin: "live" as const,
    }))
    .sort((a, b) => a.time.localeCompare(b.time));
}

let retryAt = 0;

/** Real feed by default. Simulated events only on explicit request, never as a silent fallback. */
export async function getCalendar(demo: boolean): Promise<CalendarEvent[]> {
  if (demo || process.env.CALENDAR_SOURCE === "sim") return simCalendar();
  if (Date.now() < retryAt) throw new Error("Calendar feed cooling down");
  return cached("calendar", 3_600_000, forexFactory).catch((e) => {
    retryAt = Date.now() + 600_000;
    throw e;
  });
}
