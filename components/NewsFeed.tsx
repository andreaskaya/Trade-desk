import { ago } from "@/lib/format";
import { Badge, Card, Skeleton, Tag } from "./ui";
import type { AssetId, ScoredNews } from "@/types/trading";

export function NewsFeed({ news, asset }: { news?: ScoredNews[]; asset: AssetId }) {
  return (
    <Card title={`News feed · badges relative to ${asset}`}>
      {!news ? (
        <Skeleton rows={6} />
      ) : news.length === 0 ? (
        <p className="text-mut">News provider unavailable. No headlines to show.</p>
      ) : (
        <ul className="max-h-[480px] divide-y divide-line overflow-y-auto">
          {news.map((n) => {
            const i = n.impacts.find((x) => x.asset === asset);
            return (
              <li key={n.id} className="py-2">
                <div className="flex flex-wrap items-center gap-2 text-[11px] text-mut">
                  <Badge tone={i?.direction ?? n.sentiment} />
                  <span className="font-mono text-ink">Impact {i?.score ?? 0}%</span>
                  <span>{n.source} · {ago(n.publishedAt)}</span>
                  {n.origin === "sim" && <Tag className="border-warn/40 text-warn">SIM</Tag>}
                </div>
                {n.url ? (
                  <a href={n.url} target="_blank" rel="noopener noreferrer" className="mt-1 block font-medium hover:underline">{n.headline}</a>
                ) : (
                  <p className="mt-1 font-medium">{n.headline}</p>
                )}
                <p className="text-xs text-mut">{n.rationale}</p>
              </li>
            );
          })}
        </ul>
      )}
    </Card>
  );
}
