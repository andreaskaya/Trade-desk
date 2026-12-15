import type { AnalyzedTrade, EdgeRow, JournalStats, MistakeTag, Trade } from "@/types/trading";
import { ASSETS } from "../assets";
import { usdPerUnit } from "./risk";
import { zoneAt } from "./sessions";

export const TAG_HELP: Record<MistakeTag, string> = {
  NO_STOP: "No stop-loss",
  POOR_RR: "Planned reward below 1.5R",
  STOP_IGNORED: "Loss larger than 1R",
  CUT_WINNER: "Winner closed before target under 1R",
  OVERSIZED: "Risk above 2% of equity",
  REVENGE: "Re-entry within 30 min of a loss",
  OVERTRADING: "6th trade or more that day",
  OFF_SESSION: "Outside killzones",
};

export function analyzeTrades(trades: Trade[], balance: number): AnalyzedTrade[] {
  let equity = balance;
  const perDay = new Map<string, number>();
  const out: AnalyzedTrade[] = [];
  for (const t of [...trades].sort((a, b) => Date.parse(a.openedAt) - Date.parse(b.openedAt))) {
    const d = t.side === "long" ? 1 : -1;
    const size = t.lots * ASSETS[t.asset].contract;
    const pnl = (t.exit - t.entry) * d * size * usdPerUnit(t.asset, t.exit);
    const risk = t.stop ? Math.abs(t.entry - t.stop) * size * usdPerUnit(t.asset, t.stop) : 0;
    const r = risk ? pnl / risk : null;
    const riskPct = risk && equity > 0 ? (risk / equity) * 100 : null;
    const day = t.openedAt.slice(0, 10);
    const count = (perDay.get(day) ?? 0) + 1;
    perDay.set(day, count);
    const prev = out[out.length - 1];
    const session = zoneAt(new Date(t.openedAt)) ?? "Off-session";
    const planned = t.target && t.stop ? Math.abs(t.target - t.entry) / Math.abs(t.entry - t.stop) : null;

    const tags: MistakeTag[] = [];
    if (!t.stop) tags.push("NO_STOP");
    if (planned !== null && planned < 1.5) tags.push("POOR_RR");
    if (r !== null && r < -1.15) tags.push("STOP_IGNORED");
    if (r !== null && r > 0 && r < 1 && t.target && d * (t.target - t.exit) > 0) tags.push("CUT_WINNER");
    if (riskPct !== null && riskPct > 2) tags.push("OVERSIZED");
    if (prev && prev.pnl < 0 && Date.parse(t.openedAt) - Date.parse(prev.openedAt) <= 1_800_000) tags.push("REVENGE");
    if (count >= 6) tags.push("OVERTRADING");
    if (session === "Off-session") tags.push("OFF_SESSION");

    equity += pnl;
    out.push({ ...t, pnl, r, riskPct, session, tags, equity });
  }
  return out;
}

export function edgeRow(key: string, list: AnalyzedTrade[]): EdgeRow {
  const wins = list.filter((t) => t.pnl > 0).length;
  const losses = list.filter((t) => t.pnl < 0).length;
  const rs = list.flatMap((t) => (t.r === null ? [] : [t.r]));
  return {
    key,
    n: list.length,
    winRate: wins + losses ? (wins / (wins + losses)) * 100 : 0,
    net: list.reduce((s, t) => s + t.pnl, 0),
    avgR: rs.length ? rs.reduce((s, x) => s + x, 0) / rs.length : null,
  };
}

export function stats(list: AnalyzedTrade[], balance: number): JournalStats {
  const gain = list.reduce((s, t) => s + Math.max(t.pnl, 0), 0);
  const loss = list.reduce((s, t) => s - Math.min(t.pnl, 0), 0);
  let peak = balance;
  let dd = 0;
  for (const t of list) {
    peak = Math.max(peak, t.equity);
    if (peak > 0) dd = Math.max(dd, ((peak - t.equity) / peak) * 100);
  }
  return { ...edgeRow("All", list), profitFactor: loss ? gain / loss : null, maxDrawdown: dd };
}

export function edges(list: AnalyzedTrade[]): EdgeRow[] {
  return (["asset", "side", "session"] as const).flatMap((k) =>
    [...new Set(list.map((t) => t[k]))].map((v) => edgeRow(v, list.filter((t) => t[k] === v))),
  );
}

export const tagCounts = (list: AnalyzedTrade[]) =>
  Object.entries(list.flatMap((t) => t.tags).reduce<Record<string, number>>((m, t) => ({ ...m, [t]: (m[t] ?? 0) + 1 }), {}))
    .sort((a, b) => b[1] - a[1]) as [MistakeTag, number][];
