import type { AssetId, Side, Trade } from "@/types/trading";

// asset, side, days ago, UTC hour, entry, stop, target, exit, lots
const ROWS: [AssetId, Side, number, number, number, number | null, number | null, number, number][] = [
  ["XAUUSD", "long", 20, 7, 3700, 3690, 3725, 3722, 0.1],
  ["EURUSD", "short", 18, 13, 1.085, 1.0875, 1.08, 1.0877, 0.4],
  ["EURUSD", "short", 18, 13, 1.0878, 1.09, 1.083, 1.09, 0.8],
  ["US100", "long", 15, 14, 26200, 26120, 26400, 26260, 1],
  ["XAUUSD", "short", 12, 12, 3735, 3745, 3710, 3712, 0.1],
  ["BTCUSD", "long", 10, 17, 46800, null, null, 46100, 0.2],
  ["GBPUSD", "long", 8, 7, 1.288, 1.285, 1.295, 1.2948, 0.3],
  ["XAUUSD", "long", 6, 13, 3718, 3708, 3740, 3708, 0.1],
  ["US100", "short", 4, 14, 26350, 26430, 26180, 26200, 1],
  ["EURUSD", "long", 2, 7, 1.079, 1.077, 1.0835, 1.083, 0.5],
];

export const sampleTrades = (now = Date.now()): Trade[] =>
  ROWS.map(([asset, side, ago, hour, entry, stop, target, exit, lots], i) => {
    const day = new Date(now - ago * 86_400_000).toISOString().slice(0, 10);
    return { id: `sample-${i}`, asset, side, openedAt: `${day}T${String(hour).padStart(2, "0")}:${i === 2 ? "20" : "05"}:00.000Z`, entry, stop, target, exit, lots, notes: "Sample trade" };
  });
