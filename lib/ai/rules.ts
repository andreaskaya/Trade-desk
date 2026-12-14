import { ASSET_IDS, type AssetId, type NewsItem, type ScoredNews } from "@/types/trading";
import { toBias } from "../quant/setup";

interface Theme {
  re: RegExp;
  tone: number;
  sectors: string[];
  w: Partial<Record<AssetId, number>>;
}

const USD_UP = { XAUUSD: -0.8, BTCUSD: -0.5, EURUSD: -0.75, GBPUSD: -0.7, USDJPY: 0.75, US100: -0.7 };
const USD_DOWN = Object.fromEntries(Object.entries(USD_UP).map(([k, v]) => [k, -v]));

const THEMES: Theme[] = [
  { re: /\b(cpi|inflation|payrolls|jobs)\b.*\b(above|beats?|hot)\b|hawkish fed|yields (rise|surge|jump)/i, tone: -1, sectors: ["Rates", "Technology", "Precious metals"], w: USD_UP },
  { re: /dovish|rate cuts?\b|(payrolls|jobs|cpi|inflation).*(below|miss|soft|cool)|yields (fall|drop)/i, tone: 1, sectors: ["Rates", "Growth equities", "Precious metals"], w: USD_DOWN },
  { re: /\bwar\b|escalat|geopolit|\battack|sanction|tariff/i, tone: -1, sectors: ["Energy", "Defense", "Precious metals"], w: { XAUUSD: 0.85, US100: -0.6, BTCUSD: -0.35, USDJPY: -0.45 } },
  { re: /(bitcoin|crypto).*(inflow|approv|adopt|surge|rally)|etf inflows/i, tone: 1, sectors: ["Digital assets"], w: { BTCUSD: 0.85 } },
  { re: /(bitcoin|crypto).*\b(outflows?|hack\w*|bans?|banned|lawsuit|crash\w*|plunge\w*)\b/i, tone: -1, sectors: ["Digital assets"], w: { BTCUSD: -0.85 } },
  { re: /\becb\b.*(hawk|restrictive|hike)/i, tone: 0, sectors: ["European banks"], w: { EURUSD: 0.7 } },
  { re: /(bank of japan|\bboj\b).*(hike|hawk)/i, tone: -1, sectors: ["Japanese equities"], w: { USDJPY: -0.85, US100: -0.3 } },
  { re: /(\buk\b|britain|bank of england).*(miss|weak|contract|cut)/i, tone: -1, sectors: ["UK domestics"], w: { GBPUSD: -0.65 } },
  { re: /\b(chip\w*|tech\w*|ai|nvidia|apple|microsoft)\b.*\b(raises?|beats?|surges?|record)\b/i, tone: 1, sectors: ["Semiconductors", "Technology"], w: { US100: 0.75 } },
  { re: /central banks?.*gold|bullion demand/i, tone: 0, sectors: ["Precious metals"], w: { XAUUSD: 0.55 } },
];

/** Keyword fallback when no LLM is configured. */
export function ruleScore(n: NewsItem): ScoredNews {
  const text = `${n.headline} ${n.summary}`;
  const hit = THEMES.filter((t) => t.re.test(text));
  const impacts = ASSET_IDS.map((asset) => {
    const w = hit.reduce((s, t) => s + (t.w[asset] ?? 0), 0);
    return { asset, score: Math.round(Math.min(Math.abs(w), 1) * 90) || 5, direction: toBias(w, 0.2) };
  });
  return {
    ...n,
    sentiment: toBias(hit.reduce((s, t) => s + t.tone, 0), 1),
    impacts,
    sectors: [...new Set(hit.flatMap((t) => t.sectors))],
    rationale: hit.length ? "Keyword heuristic match." : "No known market theme detected.",
    engine: "rules",
  };
}
