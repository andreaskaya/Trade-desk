import type { NewsItem } from "@/types/trading";
import { cached } from "./cache";

/** Hypothetical scenarios, never presented as real events. */
const SCENARIOS: [string, string][] = [
  ["Scenario: US core CPI prints above consensus", "Hot inflation lifts Treasury yields and trims rate-cut expectations."],
  ["Scenario: Fed speakers turn dovish on labour softness", "Rate cut pricing increases; dollar offered."],
  ["Scenario: Geopolitical escalation hits risk appetite", "Safe-haven demand rises while equities slip."],
  ["Scenario: Spot Bitcoin ETF inflows accelerate", "Institutional crypto demand picks up."],
  ["Scenario: ECB signals restrictive policy for longer", "Hawkish tone supports the euro."],
  ["Scenario: Mega-cap chipmaker raises AI revenue guidance", "Technology earnings momentum broadens."],
  ["Scenario: Bank of Japan hints at a rate hike", "Yen strengthens as carry trades unwind."],
  ["Scenario: UK GDP misses expectations", "Sterling softens on weaker growth outlook."],
  ["Scenario: Central banks add to gold reserves", "Official sector bullion demand stays firm."],
  ["Scenario: US payrolls far below forecast", "Weak jobs data drags yields lower."],
];
const SLOT = 240_000;

function simNews(now = Date.now()): NewsItem[] {
  const slot = Math.floor(now / SLOT);
  return Array.from({ length: 8 }, (_, i) => {
    const s = slot - i;
    const [headline, summary] = SCENARIOS[s % SCENARIOS.length];
    return { id: `sim-${s}`, headline, summary, source: "SIMWIRE", url: null, publishedAt: new Date(s * SLOT).toISOString(), origin: "sim" };
  });
}

interface FinnhubNews {
  id: number;
  datetime: number;
  headline: string;
  summary: string;
  source: string;
  url: string;
}

async function finnhub(key: string): Promise<NewsItem[]> {
  const res = await fetch("https://finnhub.io/api/v1/news?category=general", {
    headers: { "X-Finnhub-Token": key },
    cache: "no-store",
    signal: AbortSignal.timeout(8000),
  });
  if (!res.ok) throw new Error(`Finnhub ${res.status}`);
  const list = (await res.json()) as FinnhubNews[];
  return list
    .sort((a, b) => b.datetime - a.datetime)
    .slice(0, 12)
    .map((n) => ({
      id: `fh-${n.id}`,
      headline: n.headline.slice(0, 240),
      summary: n.summary.slice(0, 400),
      source: n.source,
      url: /^https?:\/\//.test(n.url) ? n.url : null,
      publishedAt: new Date(n.datetime * 1000).toISOString(),
      origin: "live" as const,
    }));
}

/** With a Finnhub key, a failed fetch returns nothing rather than substituting fake headlines. */
export function getNews(): Promise<NewsItem[]> {
  const key = process.env.FINNHUB_API_KEY;
  if (!key) return Promise.resolve(simNews());
  return cached("news", 60_000, () => finnhub(key)).catch((e) => {
    console.warn(`[news] ${(e as Error).message}`);
    return [];
  });
}
