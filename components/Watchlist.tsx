import { ASSETS } from "@/lib/assets";
import { pct, price } from "@/lib/format";
import { Card, Meter, Skeleton, Tag } from "./ui";
import type { AssetId, Quote } from "@/types/trading";

export function Watchlist({ quotes, selected, impact, onSelect }: { quotes?: Quote[]; selected: AssetId; impact: Partial<Record<AssetId, number>>; onSelect: (a: AssetId) => void }) {
  return (
    <Card title="Watchlist" className="self-start">
      {!quotes ? (
        <Skeleton rows={6} />
      ) : (
        <ul className="-m-1 grid grid-cols-2 gap-1 md:grid-cols-3 lg:grid-cols-1">
          {quotes.map((q) => (
            <li key={q.asset}>
              <button
                onClick={() => onSelect(q.asset)}
                aria-pressed={q.asset === selected}
                className={`w-full rounded border p-2 text-left hover:bg-line/50 ${q.asset === selected ? "border-ai bg-line/40" : "border-transparent"}`}
              >
                <div className="flex items-baseline justify-between gap-2">
                  <span className="font-semibold">{q.asset}</span>
                  <span className={`text-xs ${q.changePct >= 0 ? "text-bull" : "text-bear"}`}>{pct(q.changePct)}</span>
                </div>
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono text-base">{price(q.asset, q.price)}</span>
                  {q.source === "sim" && <Tag className="border-warn/40 text-warn">SIM</Tag>}
                </div>
                <div className="mt-1 flex justify-between text-[10px] text-mut">
                  <span>Vol {q.volatility}</span>
                  <span>Impact {impact[q.asset] ?? "–"}%</span>
                </div>
                <Meter value={q.volatility} label={`${ASSETS[q.asset].name} volatility`} />
              </button>
            </li>
          ))}
        </ul>
      )}
    </Card>
  );
}
