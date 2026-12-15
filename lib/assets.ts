import type { Asset, AssetId } from "@/types/trading";

export const ASSETS: Record<AssetId, Asset> = {
  XAUUSD: { id: "XAUUSD", name: "Gold", digits: 2, pip: 0.1, td: "XAU/USD", contract: 100, quote: "USD", sim: { base: 3720, vol: 0.011, weekend: false, usd: -0.6, risk: -0.2 } },
  BTCUSD: { id: "BTCUSD", name: "Bitcoin", digits: 0, pip: 1, td: "BTC/USD", contract: 1, quote: "USD", sim: { base: 46500, vol: 0.027, weekend: true, usd: -0.2, risk: 0.7 } },
  EURUSD: { id: "EURUSD", name: "Euro / Dollar", digits: 5, pip: 0.0001, td: "EUR/USD", contract: 100000, quote: "USD", sim: { base: 1.078, vol: 0.0045, weekend: false, usd: -0.9, risk: 0 } },
  US100: { id: "US100", name: "Nasdaq 100", digits: 1, pip: 1, td: "NDX", contract: 1, quote: "USD", sim: { base: 26300, vol: 0.013, weekend: false, usd: -0.2, risk: 0.8 } },
  GBPUSD: { id: "GBPUSD", name: "Pound / Dollar", digits: 5, pip: 0.0001, td: "GBP/USD", contract: 100000, quote: "USD", sim: { base: 1.291, vol: 0.005, weekend: false, usd: -0.8, risk: 0.2 } },
  USDJPY: { id: "USDJPY", name: "Dollar / Yen", digits: 3, pip: 0.01, td: "USD/JPY", contract: 100000, quote: "JPY", sim: { base: 161.4, vol: 0.0055, weekend: false, usd: 0.8, risk: 0.2 } },
};
