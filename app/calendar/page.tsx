"use client";
import { useState } from "react";
import { getJson, usePoll } from "@/hooks/usePoll";
import { BTN, Card, INPUT, Notice, Seg, Skeleton, Tag } from "@/components/ui";
import type { CalendarResponse, EventImpact, ScoredEvent } from "@/types/trading";

const CLS: Record<EventImpact, string> = { high: "border-bear/40 text-bear", medium: "border-warn/40 text-warn", low: "border-line text-mut" };
const when = (t: string) => new Date(t).toLocaleString("en-GB", { weekday: "short", day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit" });
const signed = (v: number) => `${v > 0 ? "+" : ""}${Math.round(v * 100) / 100}`;

function Event({ e, past }: { e: ScoredEvent; past: boolean }) {
  const cell = (v: number | null) => (v === null ? "–" : `${v}${e.unit}`);
  const diff = (a: number | null, b: number | null) => (a === null || b === null ? "–" : signed(a - b));
  const max = Math.max(...e.history.map(Math.abs), 1e-9);
  return (
    <li className={`grid gap-2 border-b border-line/60 py-2 lg:grid-cols-[150px_minmax(0,1fr)_minmax(0,1fr)] ${past ? "opacity-60" : ""}`}>
      <div>
        <time className="block text-xs text-mut">{when(e.time)}</time>
        <div className="mt-1 flex flex-wrap gap-1">
          <Tag className={CLS[e.impact]}>{e.impact.toUpperCase()}</Tag>
          <Tag>{e.currency}</Tag>
        </div>
      </div>
      <div className="min-w-0">
        <div className="font-semibold">{e.title}</div>
        <dl className="mt-1 grid grid-cols-5 gap-1 text-xs">
          {[["Prev", cell(e.previous)], ["Fcst", cell(e.forecast)], ["F − P", diff(e.forecast, e.previous)], ["Actual", cell(e.actual)], ["Surprise", diff(e.actual, e.forecast)]].map(([k, v]) => (
            <div key={k}>
              <dt className="text-[10px] text-mut">{k}</dt>
              <dd className="font-mono">{v}</dd>
            </div>
          ))}
        </dl>
        {e.history.length > 0 && (
          <div className="mt-1 flex items-center gap-2 text-[10px] text-mut">
            <span>Past surprises</span>
            <span className="flex h-5 items-center gap-0.5" role="img" aria-label={`Past surprises: ${e.history.map(signed).join(", ")}`}>
              {e.history.map((v, i) => (
                <span key={i} className="relative h-full w-1.5 bg-line/40" title={signed(v)}>
                  <span className={`absolute inset-x-0 ${v >= 0 ? "bottom-1/2 bg-ai" : "top-1/2 bg-warn"}`} style={{ height: `${Math.max(1, (Math.abs(v) / max) * 10)}px` }} />
                </span>
              ))}
            </span>
          </div>
        )}
      </div>
      <div className="min-w-0">
        {e.moves.length ? (
          <ul className="flex flex-wrap gap-1">
            {e.moves.map((m) => (
              <li key={m.asset} className="rounded border border-line px-1.5 py-0.5 text-[11px]">
                <b>{m.asset}</b> <span className="font-mono">±{m.pips}</span>{" "}
                <span className={m.ifBeat === "up" ? "text-bull" : "text-bear"}>beat {m.ifBeat === "up" ? "▲" : "▼"}</span>
              </li>
            ))}
          </ul>
        ) : (
          <span className="text-xs text-mut">No watched asset exposed.</span>
        )}
        {e.note && <p className="mt-1 text-xs text-mut">{e.note}</p>}
      </div>
    </li>
  );
}

export default function CalendarPage() {
  const [demo, setDemo] = useState(false);
  const [impact, setImpact] = useState<"all" | EventImpact>("all");
  const [view, setView] = useState<"next" | "week">("week");
  const [cur, setCur] = useState("all");
  const { data, error, busy, reload } = usePoll(
    demo ? "demo" : "feed",
    (signal) => getJson<CalendarResponse>(`/api/calendar${demo ? "?demo=1" : ""}`, { signal }),
    300_000,
  );
  const now = Date.now();
  const list = data?.events.filter(
    (e) => (impact === "all" || e.impact === impact) && (cur === "all" || e.currency === cur) && (view === "week" || Date.parse(e.time) > now),
  );

  return (
    <main className="mx-auto max-w-[1400px] space-y-3 p-3">
      <Card
        title="Economic calendar (your local time)"
        right={data && <Tag className={data.source === "sim" ? "border-warn/40 text-warn" : "border-bull/40 text-bull"}>{data.source === "sim" ? "SIMULATED" : "LIVE FEED"}</Tag>}
      >
        <div className="flex flex-wrap items-center gap-2">
          <Seg label="Impact" value={impact} onChange={setImpact} options={[["all", "All"], ["high", "High"], ["medium", "Med"], ["low", "Low"]]} />
          <Seg label="Range" value={view} onChange={setView} options={[["week", "Week"], ["next", "Upcoming"]]} />
          <select aria-label="Currency" value={cur} onChange={(e) => setCur(e.target.value)} className={`${INPUT} !w-auto`}>
            <option value="all">All currencies</option>
            {[...new Set(data?.events.map((e) => e.currency))].sort().map((c) => (
              <option key={c}>{c}</option>
            ))}
          </select>
          {demo && (
            <button className={BTN} onClick={() => setDemo(false)}>
              Back to live feed
            </button>
          )}
        </div>
      </Card>

      {error && !demo && (
        <Notice tone="bear">
          <p>Live calendar unavailable: {error}.</p>
          <div className="mt-2 flex flex-wrap gap-2">
            <button className={BTN} onClick={reload} disabled={busy}>
              Retry
            </button>
            <button className={BTN} onClick={() => setDemo(true)}>
              Show simulated demo
            </button>
          </div>
        </Notice>
      )}
      {data?.warnings.map((w) => <Notice key={w}>{w}</Notice>)}
      {data?.source === "live" && <Notice tone="ai">This feed provides no actual figures or surprise history.</Notice>}

      <Card title="Releases · expected move in pips/points">
        {list ? (
          list.length ? (
            <ul>
              {list.map((e) => (
                <Event key={e.id} e={e} past={Date.parse(e.time) <= now} />
              ))}
            </ul>
          ) : (
            <p className="text-mut">No event matches these filters.</p>
          )
        ) : error ? (
          <p className="text-mut">No data.</p>
        ) : (
          <Skeleton rows={8} />
        )}
      </Card>
      <p className="text-xs text-mut">Expected moves are heuristic estimates, not forecasts.</p>
    </main>
  );
}
