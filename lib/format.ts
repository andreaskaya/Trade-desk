import { ASSETS } from "./assets";
import type { AssetId } from "@/types/trading";

export const price = (a: AssetId, v: number) =>
  v.toLocaleString("en-US", { minimumFractionDigits: ASSETS[a].digits, maximumFractionDigits: ASSETS[a].digits });

export const pct = (v: number) => `${v >= 0 ? "+" : ""}${v.toFixed(2)}%`;

export const ago = (t: string | number, now = Date.now()) => {
  const s = Math.max(0, (now - new Date(t).getTime()) / 1000);
  if (s < 60) return `${Math.floor(s)}s`;
  if (s < 3600) return `${Math.floor(s / 60)}m`;
  if (s < 86400) return `${Math.floor(s / 3600)}h`;
  return `${Math.floor(s / 86400)}d`;
};

/** Accepts a decimal comma or spaces; returns NaN for empty input. */
export const num = (s: string) => {
  const v = s.replace(/\s/g, "").replace(",", ".");
  return v ? Number(v) : NaN;
};
