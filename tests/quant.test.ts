import assert from "node:assert/strict";
import { test } from "node:test";
import { ASSETS } from "../lib/assets";
import { simCandles, simPrice } from "../lib/data/market";
import { ruleScore } from "../lib/ai/rules";
import { atr, resample, volatility } from "../lib/quant/indicators";
import { buildSetup, multiBias, validSetup } from "../lib/quant/setup";
import { fairValueGaps, keyLevels, orderBlocks, supportResistance } from "../lib/quant/structure";
import { ASSET_IDS, type Candle } from "../types/trading";

const bar = (time: number, open: number, high: number, low: number, close: number): Candle => ({ time, open, high, low, close });
const flat = (n: number, from = 0) => Array.from({ length: n }, (_, i) => bar((from + i) * 3600, 100, 101, 99, 100));

test("resample aggregates OHLC", () => {
  const r = resample([bar(0, 1, 3, 1, 2), bar(900, 2, 5, 0.5, 4), bar(3600, 4, 4, 4, 4)], "H1");
  assert.deepEqual(r[0], bar(0, 1, 5, 0.5, 4));
  assert.equal(r.length, 2);
});

test("bullish FVG detected, removed once filled", () => {
  const c = [...flat(20), bar(72000, 100, 101, 99, 100), bar(75600, 101, 110, 101, 109), bar(79200, 109, 112, 106, 111)];
  const z = fairValueGaps(c, "H1");
  assert.equal(z[0].kind, "fvg_bull");
  assert.deepEqual([z[0].low, z[0].high], [101, 106]);
  assert.equal(fairValueGaps([...c, bar(82800, 111, 111, 100, 101)], "H1").length, 0);
});

test("order block invalidated by close through it", () => {
  const c = [...flat(20), bar(72000, 100, 100.5, 98, 99), bar(75600, 99, 108, 99, 107), bar(79200, 107, 109, 106, 108)];
  assert.ok(orderBlocks(c, "H1").some((z) => z.kind === "ob_bull" && z.low === 98));
  assert.ok(!orderBlocks([...c, bar(82800, 108, 108, 95, 96)], "H1").some((z) => z.low === 98));
});

test("validator rejects inverted or low-RR setups", () => {
  const ok = { side: "long", entry: 100, stop: 98, tp1: 104, tp2: 106 } as const;
  assert.ok(validSetup(ok, 101, 2));
  assert.ok(!validSetup({ ...ok, stop: 103 }, 101, 2));
  assert.ok(!validSetup({ ...ok, tp1: 101 }, 101, 2));
  assert.ok(!validSetup({ ...ok, entry: 200, stop: 198, tp1: 204, tp2: 206 }, 101, 2));
});

test("every generated setup passes the validator", () => {
  let n = 0;
  for (const id of ASSET_IDS)
    for (let d = 0; d < 60; d++) {
      const c = simCandles(ASSETS[id], 1_780_000_000 + d * 123_456, 5000);
      const h1 = resample(c, "H1");
      const price = c[c.length - 1].close;
      const a = atr(h1);
      const levels = [...keyLevels(h1, "H1"), ...keyLevels(resample(c, "H4"), "H4")];
      const { setup } = buildSetup(price, a, multiBias(c).total, levels);
      for (const z of supportResistance(h1, "H1")) assert.ok(z.low <= z.high);
      if (!setup) continue;
      n++;
      assert.ok(validSetup(setup, price, a), `${id} #${d} ${JSON.stringify({ setup, price, a })}`);
      assert.ok(setup.rr >= 1.5);
      assert.ok(volatility(h1) >= 0 && volatility(h1) <= 100);
    }
  assert.ok(n > 50, `only ${n} setups`);
});

test("sim history is stable as time advances", () => {
  const a = simCandles(ASSETS.XAUUSD, 1_780_000_000, 200);
  const b = simCandles(ASSETS.XAUUSD, 1_780_003_600, 200);
  const at = new Map(b.map((k) => [k.time, k.close]));
  for (const k of a.slice(20, -1)) assert.equal(at.get(k.time), k.close);
});

test("sim has no weekend gap", () => {
  const fri = Date.UTC(2026, 11, 11, 22) / 1000;
  const sun = Date.UTC(2026, 11, 13, 22) / 1000;
  assert.equal(simPrice(ASSETS.XAUUSD, fri), simPrice(ASSETS.XAUUSD, sun));
  assert.notEqual(simPrice(ASSETS.BTCUSD, fri), simPrice(ASSETS.BTCUSD, sun));
});

test("hot CPI is scored bearish gold, bullish USDJPY", () => {
  const n = ruleScore({ id: "1", headline: "US core CPI prints above consensus", summary: "", source: "t", url: null, publishedAt: new Date().toISOString(), origin: "sim" });
  assert.equal(n.impacts.find((i) => i.asset === "XAUUSD")?.direction, "bearish");
  assert.equal(n.impacts.find((i) => i.asset === "USDJPY")?.direction, "bullish");
});
