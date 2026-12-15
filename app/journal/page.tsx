"use client";
import { useMemo, useState } from "react";
import { Download, Sparkles, Trash2, Upload } from "lucide-react";
import { EquityCurve } from "@/components/journal/EquityCurve";
import { TradeForm } from "@/components/journal/TradeForm";
import { BTN, Card, Field, INPUT, Notice, Skeleton, Stat, Tag } from "@/components/ui";
import { parseJournal, useJournal } from "@/hooks/useJournal";
import { getJson } from "@/hooks/usePoll";
import { num, price } from "@/lib/format";
import { analyzeTrades, edges, stats, TAG_HELP, tagCounts } from "@/lib/quant/journal";
import { sampleTrades } from "@/lib/sampleTrades";
import type { JournalReview } from "@/types/trading";

const money = (v: number) => `${v >= 0 ? "+" : "−"}$${Math.abs(v).toLocaleString("en-US", { maximumFractionDigits: 2 })}`;
const tone = (v: number) => (v > 0 ? "text-bull" : v < 0 ? "text-bear" : "");

export default function JournalPage() {
  const { journal, save, stored } = useJournal();
  const [msg, setMsg] = useState<string | null>(null);
  const [review, setReview] = useState<{ data: JournalReview; of: unknown } | null>(null);
  const [busy, setBusy] = useState(false);
  const list = useMemo(() => (journal ? analyzeTrades(journal.trades, journal.balance) : []), [journal]);

  if (!journal)
    return (
      <main className="mx-auto max-w-6xl p-3">
        <Skeleton rows={10} />
      </main>
    );

  const { balance, trades } = journal;
  const s = stats(list, balance);
  const samples = trades.filter((t) => t.id.startsWith("sample-")).length;

  function exportJson() {
    const url = URL.createObjectURL(new Blob([JSON.stringify(journal, null, 2)], { type: "application/json" }));
    const a = Object.assign(document.createElement("a"), { href: url, download: "journal.json" });
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  async function importJson(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    const next = parseJournal(await file.text());
    if (!next) return setMsg("That file is not a valid journal export.");
    if (trades.length && !window.confirm(`Replace your ${trades.length} trades with ${next.trades.length} imported ones?`)) return;
    setMsg(null);
    save(next);
  }

  async function runReview() {
    setBusy(true);
    setMsg(null);
    try {
      const data = await getJson<JournalReview>("/api/journal", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ balance, trades: list.slice(-300).map(({ id, asset, side, openedAt, entry, stop, target, exit, lots, notes }) => ({ id, asset, side, openedAt, entry, stop, target, exit, lots, notes })) }) });
      setReview({ data, of: journal });
    } catch (e) {
      setMsg((e as Error).message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="mx-auto max-w-6xl space-y-3 p-3">
      <Card title="Trade journal · stored only in this browser">
        <div className="flex flex-wrap items-end gap-2">
          <div className="w-32">
            <Field label="Start balance (USD)">
              <input className={INPUT} inputMode="decimal" key={balance} defaultValue={balance} onBlur={(e) => num(e.target.value) > 0 && save({ balance: num(e.target.value), trades })} />
            </Field>
          </div>
          <button className={BTN} onClick={exportJson} disabled={!trades.length}>
            <Download size={12} /> Export
          </button>
          <label className={`${BTN} cursor-pointer`}>
            <Upload size={12} /> Import
            <input type="file" accept="application/json,.json" className="sr-only" onChange={importJson} />
          </label>
          {!samples && (
            <button className={BTN} onClick={() => save({ balance, trades: [...trades, ...sampleTrades()] })}>
              Load sample trades
            </button>
          )}
        </div>
      </Card>

      {!stored && <Notice tone="bear">This browser is blocking storage: trades will be lost on reload. Export them.</Notice>}
      {samples > 0 && (
        <Notice>
          {samples} sample trades are included in these figures. They are not yours.{" "}
          <button className={`${BTN} ml-1`} onClick={() => save({ balance, trades: trades.filter((t) => !t.id.startsWith("sample-")) })}>
            Remove samples
          </button>
        </Notice>
      )}
      {msg && <Notice tone="bear">{msg}</Notice>}

      <div className="grid grid-cols-2 gap-2 md:grid-cols-6">
        <Stat k="Trades" v={s.n} />
        <Stat k="Win rate" v={s.n ? `${s.winRate.toFixed(1)}%` : "–"} />
        <Stat k="Profit factor" v={s.profitFactor?.toFixed(2) ?? "–"} />
        <Stat k="Expectancy" v={s.avgR === null ? "–" : `${s.avgR.toFixed(2)}R`} cls={tone(s.avgR ?? 0)} />
        <Stat k="Net P&L" v={money(s.net)} cls={tone(s.net)} />
        <Stat k="Max drawdown" v={`${s.maxDrawdown.toFixed(1)}%`} />
      </div>

      {list.length > 0 && (
        <Card title="Equity curve (USD)">
          <EquityCurve balance={balance} points={list.map((t) => t.equity)} />
        </Card>
      )}

      <TradeForm onAdd={(t) => save({ balance, trades: [...trades, t] })} />

      {list.length > 0 && (
        <div className="grid gap-3 lg:grid-cols-2">
          <Card title="Edge breakdown">
            <table className="w-full text-xs">
              <thead className="text-mut">
                <tr>
                  {["Group", "n", "Win %", "Avg R", "Net"].map((h, i) => (
                    <th key={h} className={`py-1 font-normal ${i ? "text-right" : "text-left"}`}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody className="font-mono">
                {edges(list).map((r) => (
                  <tr key={r.key} className="border-t border-line/60">
                    <td className="py-1 font-sans">{r.key}</td>
                    <td className="text-right">{r.n}</td>
                    <td className="text-right">{r.winRate.toFixed(0)}</td>
                    <td className="text-right">{r.avgR?.toFixed(2) ?? "–"}</td>
                    <td className={`text-right ${tone(r.net)}`}>{money(r.net)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </Card>

          <Card
            title="Mistakes and AI review"
            right={
              <button className={BTN} onClick={runReview} disabled={busy}>
                <Sparkles size={12} /> {busy ? "Analyzing…" : "Review my trades"}
              </button>
            }
          >
            <ul className="flex flex-wrap gap-1">
              {tagCounts(list).map(([t, n]) => (
                <li key={t}>
                  <Tag className="border-warn/40 text-warn">{TAG_HELP[t]} · {n}</Tag>
                </li>
              ))}
              {!tagCounts(list).length && <li className="text-xs text-mut">No mistake detected.</li>}
            </ul>
            {review && (
              <div className="mt-2 space-y-2 text-xs">
                <Tag className="border-ai/40 text-ai">{review.data.engine === "llm" ? "AI REVIEW" : "RULES REVIEW"}</Tag>
                {review.of !== journal && <Notice>The journal changed since this review.</Notice>}
                <p>{review.data.summary}</p>
                {([["Strengths", review.data.strengths], ["Leaks", review.data.leaks], ["Rules to apply", review.data.rules]] as const).map(([h, items]) =>
                  items.length ? (
                    <div key={h}>
                      <h3 className="font-semibold text-mut">{h}</h3>
                      <ul className="list-disc pl-4">
                        {items.map((x) => <li key={x}>{x}</li>)}
                      </ul>
                    </div>
                  ) : null,
                )}
              </div>
            )}
          </Card>
        </div>
      )}

      <Card title="Trades">
        {list.length ? (
          <ul>
            {[...list].reverse().map((t) => (
              <li key={t.id} className="flex items-start justify-between gap-2 border-b border-line/60 py-2 text-xs">
                <div className="min-w-0 space-y-1">
                  <div>
                    <b className="text-sm">{t.asset}</b> <span className={t.side === "long" ? "text-bull" : "text-bear"}>{t.side}</span> · {t.lots} lots ·{" "}
                    <span className="text-mut">{new Date(t.openedAt).toLocaleString("en-GB", { day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit" })} · {t.session}</span>
                  </div>
                  <div className="font-mono text-mut">{price(t.asset, t.entry)} → {price(t.asset, t.exit)}</div>
                  <div className="flex flex-wrap gap-1">
                    {t.tags.map((x) => <Tag key={x} className="border-warn/40 text-warn">{TAG_HELP[x]}</Tag>)}
                  </div>
                  {t.notes && <p className="break-words text-mut">{t.notes}</p>}
                </div>
                <div className="flex shrink-0 items-start gap-2">
                  <div className={`text-right font-mono ${tone(t.pnl)}`}>
                    <div>{money(t.pnl)}</div>
                    {t.r !== null && <div>{t.r.toFixed(2)}R</div>}
                  </div>
                  <button aria-label={`Delete ${t.asset} trade`} className={BTN} onClick={() => window.confirm("Delete this trade?") && save({ balance, trades: trades.filter((x) => x.id !== t.id) })}>
                    <Trash2 size={12} />
                  </button>
                </div>
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-mut">No trade yet. Log one above, or load the sample trades to explore.</p>
        )}
      </Card>
      <p className="text-xs text-mut">P&L excludes commission, swap and spread.</p>
    </main>
  );
}
