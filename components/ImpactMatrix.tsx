import { Badge, Card, Meter, Skeleton, Tag } from "./ui";
import { toBias } from "@/lib/quant/setup";
import { ASSET_IDS, type AssetId, type ScoredNews, type Sentiment } from "@/types/trading";

export interface Impact {
  asset: AssetId;
  score: number;
  direction: Sentiment;
  sectors: string[];
}

/** Score: strongest recency-decayed (6h half-life) headline. Direction: net of all headlines, neutral if mixed. */
export function aggregate(news: ScoredNews[], now = Date.now()): Impact[] {
  return ASSET_IDS.map((asset) => {
    const hits = news
      .flatMap((n) => {
        const i = n.impacts.find((x) => x.asset === asset);
        if (!i) return [];
        const decay = 0.5 ** (Math.max(0, now - Date.parse(n.publishedAt)) / 21_600_000);
        return [{ ...i, score: Math.round(i.score * decay), sectors: n.sectors }];
      })
      .sort((x, y) => y.score - x.score);
    const total = hits.reduce((s, h) => s + h.score, 0);
    const net = hits.reduce((s, h) => s + h.score * (h.direction === "bullish" ? 1 : h.direction === "bearish" ? -1 : 0), 0);
    return {
      asset,
      score: hits[0]?.score ?? 0,
      direction: toBias(total ? net / total : 0, 0.25),
      sectors: [...new Set(hits.filter((h) => h.score >= 40).flatMap((h) => h.sectors))].slice(0, 4),
    };
  });
}

export function ImpactMatrix({ rows, sim, selected, onSelect }: { rows?: Impact[]; sim?: boolean; selected: AssetId; onSelect: (a: AssetId) => void }) {
  return (
    <Card title="News impact score (estimated volatility effect)" right={sim && <Tag className="border-warn/40 text-warn">SIM NEWS</Tag>}>
      {!rows ? (
        <Skeleton rows={6} />
      ) : (
        <ul className="space-y-1">
          {rows.map((r) => (
            <li key={r.asset}>
              <button onClick={() => onSelect(r.asset)} className={`w-full rounded p-1.5 text-left hover:bg-line/50 ${r.asset === selected ? "bg-line/40" : ""}`}>
                <div className="mb-1 flex items-center justify-between gap-2">
                  <span className="w-16 font-semibold">{r.asset}</span>
                  <Badge tone={r.direction} />
                  <span className="ml-auto font-mono">{r.score}%</span>
                </div>
                <Meter value={r.score} label={`${r.asset} impact`} />
                {r.sectors.length > 0 && <div className="mt-1 text-[11px] text-mut">{r.sectors.join(" · ")}</div>}
              </button>
            </li>
          ))}
        </ul>
      )}
    </Card>
  );
}
