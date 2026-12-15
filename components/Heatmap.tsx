"use client";
import { useState } from "react";
import { getJson, usePoll } from "@/hooks/usePoll";
import { Card, Notice, Seg, Skeleton, Tag } from "./ui";
import { ASSET_IDS, type MatrixResponse } from "@/types/trading";

const short = (a: string) => a.replace(/USD$/, "").replace(/^USD/, "");
const color = (r: number) => `rgb(${r >= 0 ? "96 165 250" : "245 158 11"} / ${(Math.abs(r) * 0.75).toFixed(2)})`;

export function Heatmap() {
  const [tf, setTf] = useState<"H1" | "H4" | "D1">("H1");
  const { data, error } = usePoll(tf, (signal) => getJson<MatrixResponse>(`/api/matrix?tf=${tf}`, { signal }), 60_000);
  const sim = data ? ASSET_IDS.filter((a) => data.sources[a] === "sim") : [];

  return (
    <Card title="Asset correlation (log returns)" right={<Seg label="Timeframe" value={tf} onChange={setTf} options={[["H1", "H1"], ["H4", "H4"], ["D1", "D1"]]} />}>
      {error && <Notice tone="bear">{error}</Notice>}
      {sim.length > 0 && (
        <div className="mb-2">
          <Notice>SIMULATED prices for {sim.length === ASSET_IDS.length ? "all assets" : sim.join(", ")}: these correlations are not market facts.</Notice>
        </div>
      )}
      {data ? (
        <>
          <table className="w-full table-fixed border-separate border-spacing-0.5 text-center text-[11px]">
            <thead>
              <tr>
                <th />
                {ASSET_IDS.map((a) => <th key={a} scope="col" className="font-semibold">{short(a)}</th>)}
              </tr>
            </thead>
            <tbody>
              {ASSET_IDS.map((a, i) => (
                <tr key={a}>
                  <th scope="row" className="text-left font-semibold">{short(a)}</th>
                  {data.values[i].map((r, j) => (
                    <td key={j} title={`${a} / ${ASSET_IDS[j]}`} className="h-9 rounded font-mono" style={{ background: i === j ? "#232b39" : r === null ? undefined : color(r) }}>
                      {i === j ? "1" : r === null ? <span className="text-mut">n/a</span> : r.toFixed(2)}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
          <div className="mt-2 flex flex-wrap items-center gap-2 text-[11px] text-mut">
            <Tag className="border-ai/40 text-ai">Blue: move together</Tag>
            <Tag className="border-warn/40 text-warn">Orange: move opposite</Tag>
            <span>At least {data.samples} shared {data.tf} returns per pair.</span>
          </div>
        </>
      ) : (
        !error && <Skeleton rows={7} />
      )}
    </Card>
  );
}
