import Link from "next/link";
import { AlertTriangle } from "lucide-react";
import { price } from "@/lib/format";
import { Badge, BTN, Card, Meter, Skeleton, Tag } from "./ui";
import { zoneLabel } from "./zones";
import type { Analysis, TradeSetup } from "@/types/trading";

function status(s: TradeSetup, p: number) {
  const d = s.side === "long" ? 1 : -1;
  if (d * (p - s.stop) <= 0) return { text: "Stop breached: invalid", cls: "border-bear/40 text-bear" };
  if (d * (p - s.tp1) >= 0) return { text: "Past TP1: stale, re-analyze", cls: "border-bull/40 text-bull" };
  if (d * (p - s.entry) <= 0) return { text: "At or past entry", cls: "border-ai/40 text-ai" };
  return { text: "Waiting for entry", cls: "border-line text-mut" };
}

const Row = ({ k, v, cls = "" }: { k: string; v: string; cls?: string }) => (
  <div className="flex justify-between gap-2 border-b border-line/60 py-1">
    <dt className="text-mut">{k}</dt>
    <dd className={`font-mono ${cls}`}>{v}</dd>
  </div>
);

export function AnalystPanel({ a, live }: { a?: Analysis; live?: number }) {
  if (!a)
    return (
      <Card title="AI market analyst">
        <Skeleton rows={10} />
      </Card>
    );
  const f = (v: number) => price(a.asset, v);
  const s = a.setup;
  const st = s && status(s, live ?? a.price);
  const levels = [...a.levels].sort((x, y) => y.high - x.high);

  return (
    <div className="flex min-w-0 flex-col gap-3">
      <Card title="Multi-timeframe bias" right={<Badge tone={a.bias} />}>
        <ul className="grid grid-cols-4 gap-1 text-center">
          {a.biases.map((b) => (
            <li key={b.tf} className="rounded border border-line p-1">
              <div className="text-xs font-semibold">{b.tf}</div>
              <Badge tone={b.bias}>{b.bias === "bullish" ? "Bull" : b.bias === "bearish" ? "Bear" : "Flat"}</Badge>
              <div className="text-[10px] text-mut">RSI {b.rsi}</div>
            </li>
          ))}
        </ul>
      </Card>

      <Card title="Trade setup" right={s && <Tag className={s.side === "long" ? "border-bull/40 text-bull" : "border-bear/40 text-bear"}>{s.side.toUpperCase()} · {s.engine === "llm" ? "AI" : "RULES"}</Tag>}>
        {s && st ? (
          <>
            <Tag className={st.cls}>{st.text}</Tag>
            <dl className="mt-1">
              <Row k="Entry" v={f(s.entry)} cls="text-ai" />
              <Row k="Stop-loss" v={f(s.stop)} cls="text-bear" />
              <Row k="Take-profit 1" v={`${f(s.tp1)}  (1:${s.rr})`} cls="text-bull" />
              <Row k="Take-profit 2" v={`${f(s.tp2)}  (1:${s.rr2})`} cls="text-bull" />
            </dl>
            <div className="mt-2 flex justify-between text-xs text-mut">
              <span>Confidence (uncalibrated estimate)</span>
              <span>{s.confidence}%</span>
            </div>
            <Meter value={s.confidence} color="bg-ai" label="Confidence" />
            <p className="mt-2">{s.thesis}</p>
            <p className="mt-1 text-xs text-mut">Invalid if: {s.invalidation}</p>
            <Link href={`/risk?asset=${a.asset}&entry=${s.entry}&stop=${s.stop}`} className={`${BTN} mt-2`}>
              Size this trade
            </Link>
          </>
        ) : (
          <p>
            <span className="font-semibold text-warn">No trade. </span>
            {a.noTrade}
          </p>
        )}
      </Card>

      <Card title="Key liquidity levels">
        <ul className="max-h-56 overflow-y-auto">
          {levels.map((z, i) => (
            <li key={i} className="flex justify-between gap-2 border-b border-line/60 py-1 text-xs">
              <span className={z.kind.includes("bull") || z.kind === "support" ? "text-bull" : "text-bear"}>{zoneLabel(z)}</span>
              <span className="font-mono">
                {f(z.low)} – {f(z.high)}
              </span>
            </li>
          ))}
        </ul>
      </Card>

      {a.warnings.length > 0 && (
        <ul className="space-y-1 rounded-lg border border-warn/40 bg-warn/10 p-2 text-xs text-warn">
          {a.warnings.map((w) => (
            <li key={w} className="flex items-start gap-1.5">
              <AlertTriangle size={14} className="shrink-0" />
              {w}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
