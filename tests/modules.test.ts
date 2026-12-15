import assert from "node:assert/strict";
import { test } from "node:test";
import { expectedMoves } from "../lib/ai/calendar";
import { simCalendar } from "../lib/data/calendar";
import { correlate } from "../lib/quant/correlation";
import { analyzeTrades, stats } from "../lib/quant/journal";
import { positionSize } from "../lib/quant/risk";
import { zoneAt, zoneStatus } from "../lib/quant/sessions";
import { sampleTrades } from "../lib/sampleTrades";
import { journalSchema } from "../lib/validation/trade";
import { ASSET_IDS, type AssetId, type Trade } from "../types/trading";

const size = (asset: AssetId, entry: number, stop: number, contract: number) =>
  positionSize({ asset, balance: 10000, riskPct: 1, entry, stop, contract, leverage: 100 });

test("position size rounds down and handles JPY quote", () => {
  assert.equal(size("EURUSD", 1.1, 1.095, 100000)!.lots, 0.2);
  assert.equal(size("USDJPY", 150, 149.5, 100000)!.lots, 0.29);
  assert.equal(size("XAUUSD", 3700, 3690, 100)!.lots, 0.1);
  assert.equal(size("XAUUSD", 3700, 3700, 100), null);
});

const trade = (id: string, at: string, exit: number, extra: Partial<Trade> = {}): Trade => ({ id, asset: "XAUUSD", side: "long", openedAt: at, entry: 3700, stop: 3690, target: 3730, exit, lots: 0.1, notes: "", ...extra });

test("journal P&L, R, tags and stats", () => {
  const list = analyzeTrades([trade("a", "2026-07-01T06:30:00.000Z", 3680), trade("b", "2026-07-01T06:45:00.000Z", 3720, { stop: null })], 10000);
  assert.equal(list[0].pnl, -200);
  assert.equal(list[0].r, -2);
  assert.ok(list[0].tags.includes("STOP_IGNORED"));
  assert.deepEqual(list[1].tags, ["NO_STOP", "REVENGE"]);
  const s = stats(list, 10000);
  assert.deepEqual([s.winRate, s.net, s.profitFactor], [50, 0, 1]);
  assert.equal(s.maxDrawdown, 2);
});

test("sample trades are valid journal data", () => {
  assert.ok(journalSchema(300).safeParse({ balance: 10000, trades: sampleTrades() }).success);
});

test("killzones follow New York daylight saving", () => {
  assert.equal(zoneAt(new Date("2026-07-01T06:30:00Z")), "London");
  assert.equal(zoneAt(new Date("2026-12-01T07:30:00Z")), "London");
  assert.equal(zoneAt(new Date("2026-12-05T07:30:00Z")), null);
  assert.ok(zoneStatus(new Date("2026-12-05T12:00:00Z")).every((z) => !z.active && z.minutes > 0));
});

test("correlation of identical and mirrored series", () => {
  const bars = (f: (i: number) => number) => Array.from({ length: 40 }, (_, i) => ({ time: i * 3600, open: 0, high: 0, low: 0, close: f(i) }));
  const a = bars((i) => 100 * Math.exp(Math.sin(i) / 50));
  const b = bars((i) => 100 * Math.exp(-Math.sin(i) / 50));
  assert.ok(correlate(a, a, 3600, 30).r! > 0.999);
  assert.ok(correlate(a, b, 3600, 30).r! < -0.999);
  assert.equal(correlate(a, b, 3600, 30).n, 30);
});

test("expected moves invert for unemployment data", () => {
  const events = simCalendar(Date.parse("2026-12-14T12:00:00Z"));
  assert.equal(events.length, 12);
  const pips = Object.fromEntries(ASSET_IDS.map((a) => [a, 100])) as Record<AssetId, number>;
  const up = (title: string) => expectedMoves(events.find((e) => e.title === title)!, pips).find((m) => m.asset === "EURUSD")!.ifBeat;
  assert.equal(up("CPI y/y"), "down");
  assert.equal(up("Unemployment Claims"), "up");
});
