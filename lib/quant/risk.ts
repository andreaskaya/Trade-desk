import type { AssetId } from "@/types/trading";
import { ASSETS } from "../assets";

export const usdPerUnit = (a: AssetId, price: number) => (ASSETS[a].quote === "JPY" ? 1 / price : 1);

interface SizeInput {
  asset: AssetId;
  balance: number;
  riskPct: number;
  entry: number;
  stop: number;
  contract: number;
  leverage: number;
}

/** Lots are rounded DOWN to 0.01 so the chosen risk is never exceeded. */
export function positionSize({ asset, balance, riskPct, entry, stop, contract, leverage }: SizeInput) {
  const dist = Math.abs(entry - stop);
  if (![balance, riskPct, entry, stop, contract, leverage, dist].every((v) => Number.isFinite(v) && v > 0)) return null;
  const riskUsd = (balance * riskPct) / 100;
  const perLot = dist * contract * usdPerUnit(asset, stop);
  const lots = Math.floor((riskUsd / perLot) * 100 + 1e-6) / 100;
  const notional = lots * contract * entry * usdPerUnit(asset, entry);
  return {
    lots,
    units: lots * contract,
    riskUsd,
    actualRisk: lots * perLot,
    minLotRisk: 0.01 * perLot,
    pips: dist / ASSETS[asset].pip,
    pipValue: contract * ASSETS[asset].pip * usdPerUnit(asset, entry),
    notional,
    margin: notional / leverage,
  };
}
