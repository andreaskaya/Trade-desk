import type { Asset, AssetId } from "@/types/trading";

export const ASSETS: Record<AssetId, Asset> = {
  XAUUSD: { id: "XAUUSD", name: "Gold", digits: 2, pip: 0.1, td: "XAU/USD", sim: { base: 3720, vol: 0.011, weekend: false } },
  BTCUSD: { id: "BTCUSD", name: "Bitcoin", digits: 0, pip: 1, td: "BTC/USD", sim: { base: 46500, vol: 0.027, weekend: true } },
  EURUSD: { id: "EURUSD", name: "Euro / Dollar", digits: 5, pip: 0.0001, td: "EUR/USD", sim: { base: 1.078, vol: 0.0045, weekend: false } },
  US100: { id: "US100", name: "Nasdaq 100", digits: 1, pip: 1, td: "NDX", sim: { base: 26300, vol: 0.013, weekend: false } },
  GBPUSD: { id: "GBPUSD", name: "Pound / Dollar", digits: 5, pip: 0.0001, td: "GBP/USD", sim: { base: 1.291, vol: 0.005, weekend: false } },
  USDJPY: { id: "USDJPY", name: "Dollar / Yen", digits: 3, pip: 0.01, td: "USD/JPY", sim: { base: 161.4, vol: 0.0055, weekend: false } },
};
