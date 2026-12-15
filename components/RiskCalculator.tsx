"use client";
import { useState } from "react";
import { getJson } from "@/hooks/usePoll";
import { ASSETS } from "@/lib/assets";
import { num, price } from "@/lib/format";
import { positionSize } from "@/lib/quant/risk";
import { BTN, Card, Field, INPUT, Notice, Stat, Tag } from "./ui";
import { ASSET_IDS, type AnalyzeResponse, type AssetId } from "@/types/trading";

const usd = (v: number) => `$${v.toLocaleString("en-US", { maximumFractionDigits: 2 })}`;

export function RiskCalculator({ init }: { init: { asset: AssetId; entry: string; stop: string } }) {
  const [f, setF] = useState({ ...init, balance: "10000", risk: "1", contract: String(ASSETS[init.asset].contract), leverage: "100" });
  const [msg, setMsg] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const set = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement>) => setF((s) => ({ ...s, [k]: e.target.value }));

  const balance = num(f.balance);
  const entry = num(f.entry);
  const stop = num(f.stop);
  const r = positionSize({ asset: f.asset, balance, riskPct: num(f.risk), entry, stop, contract: num(f.contract), leverage: num(f.leverage) });

  async function fill() {
    setBusy(true);
    setMsg(null);
    try {
      const { analysis: a } = await getJson<AnalyzeResponse>("/api/analyze", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ asset: f.asset }) });
      if (!a.setup) return setMsg(`No trade: ${a.noTrade}`);
      setF((s) => ({ ...s, entry: String(a.setup!.entry), stop: String(a.setup!.stop) }));
      if (a.source === "sim") setMsg("These levels come from SIMULATED prices. Do not trade them.");
    } catch (e) {
      setMsg((e as Error).message);
    } finally {
      setBusy(false);
    }
  }

  const input = (label: string, k: keyof typeof f) => (
    <Field label={label}>
      <input className={INPUT} inputMode="decimal" value={f[k]} onChange={set(k)} />
    </Field>
  );

  return (
    <main className="mx-auto grid max-w-5xl gap-3 p-3 md:grid-cols-2">
      <Card title="Position size calculator" right={r && <Tag className={entry > stop ? "border-bull/40 text-bull" : "border-bear/40 text-bear"}>{entry > stop ? "LONG" : "SHORT"}</Tag>}>
        <div className="grid grid-cols-2 gap-2">
          <Field label="Asset">
            <select
              className={INPUT}
              value={f.asset}
              onChange={(e) => {
                const asset = e.target.value as AssetId;
                setMsg(null);
                setF((s) => ({ ...s, asset, contract: String(ASSETS[asset].contract), entry: "", stop: "" }));
              }}
            >
              {ASSET_IDS.map((a) => (
                <option key={a}>{a}</option>
              ))}
            </select>
          </Field>
          {input("Balance (USD)", "balance")}
          {input("Risk %", "risk")}
          {input("Leverage (1:x)", "leverage")}
          {input("Entry price", "entry")}
          {input("Stop-loss price", "stop")}
          {input("Contract size per lot", "contract")}
          <div className="flex items-end">
            <button className={`${BTN} w-full`} onClick={fill} disabled={busy}>
              {busy ? "Loading…" : "Use AI setup"}
            </button>
          </div>
        </div>
        {msg && (
          <div className="mt-2">
            <Notice>{msg}</Notice>
          </div>
        )}
        <p className="mt-2 text-xs text-mut">Contract size varies by broker: check yours. Spread, commission and slippage are not included.</p>
      </Card>

      <Card title="Result">
        {r ? (
          <div className="space-y-2">
            <div className="rounded border border-ai/40 bg-ai/10 p-3 text-center">
              <div className="text-xs text-mut">Position size</div>
              <div className="font-mono text-3xl">{r.lots.toFixed(2)} lots</div>
              <div className="text-xs text-mut">{r.units.toLocaleString("en-US", { maximumFractionDigits: 2 })} units</div>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <Stat k="Risk budget" v={usd(r.riskUsd)} />
              <Stat k="Loss at stop" v={usd(r.actualRisk)} cls="text-bear" />
              <Stat k="Stop distance (pips/pts)" v={r.pips.toFixed(1)} />
              <Stat k="Pip value per lot" v={usd(r.pipValue)} />
              <Stat k="Notional" v={usd(r.notional)} />
              <Stat k="Margin required" v={usd(r.margin)} />
            </div>
            {r.lots === 0 && (
              <Notice tone="bear">
                Even 0.01 lot would lose {usd(r.minLotRisk)} ({((r.minLotRisk / balance) * 100).toFixed(2)}% of balance), above your limit. Skip the trade or use a tighter valid stop.
              </Notice>
            )}
            {num(f.risk) > 2 && <Notice>Risking more than 2% per trade makes losing streaks hard to recover from.</Notice>}
            {r.margin > balance && <Notice tone="bear">Required margin exceeds your balance.</Notice>}
          </div>
        ) : (
          <p className="text-mut">
            Enter a balance, risk, entry and a different stop price{Number.isFinite(entry) && entry > 0 ? ` (entry ${price(f.asset, entry)})` : ""}.
          </p>
        )}
      </Card>
    </main>
  );
}
