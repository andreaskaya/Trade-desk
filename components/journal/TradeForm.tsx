"use client";
import { useState } from "react";
import { num } from "@/lib/format";
import { BTN, Card, Field, INPUT, Notice } from "../ui";
import { ASSET_IDS, type AssetId, type Side, type Trade } from "@/types/trading";

const localNow = () => new Date(Date.now() - new Date().getTimezoneOffset() * 60_000).toISOString().slice(0, 16);
const BLANK = { entry: "", stop: "", target: "", exit: "", lots: "", notes: "" };

export function TradeForm({ onAdd }: { onAdd: (t: Trade) => void }) {
  const [asset, setAsset] = useState<AssetId>("XAUUSD");
  const [side, setSide] = useState<Side>("long");
  const [at, setAt] = useState(localNow);
  const [f, setF] = useState(BLANK);
  const [error, setError] = useState<string | null>(null);

  function submit(e: React.FormEvent) {
    e.preventDefault();
    const entry = num(f.entry);
    const exit = num(f.exit);
    const lots = num(f.lots);
    const stop = f.stop.trim() ? num(f.stop) : null;
    const target = f.target.trim() ? num(f.target) : null;
    const d = side === "long" ? 1 : -1;
    const date = new Date(at);
    if (![entry, exit, lots].every((v) => v > 0) || Number.isNaN(date.getTime())) return setError("Date, entry, exit and lots are required.");
    if (stop !== null && !(stop > 0 && d * (entry - stop) > 0)) return setError(`Stop must be ${d > 0 ? "below" : "above"} entry for a ${side}.`);
    if (target !== null && !(target > 0 && d * (target - entry) > 0)) return setError(`Target must be ${d > 0 ? "above" : "below"} entry for a ${side}.`);
    setError(null);
    onAdd({ id: `t-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`, asset, side, openedAt: date.toISOString(), entry, stop, target, exit, lots, notes: f.notes.trim() });
    setF(BLANK);
  }

  const input = (label: string, k: keyof typeof BLANK) => (
    <Field label={label}>
      <input className={INPUT} inputMode={k === "notes" ? "text" : "decimal"} maxLength={300} value={f[k]} onChange={(e) => setF((s) => ({ ...s, [k]: e.target.value }))} />
    </Field>
  );

  return (
    <Card title="Log a closed trade">
      <form onSubmit={submit} className="grid grid-cols-2 gap-2 md:grid-cols-4">
        <Field label="Asset">
          <select className={INPUT} value={asset} onChange={(e) => setAsset(e.target.value as AssetId)}>
            {ASSET_IDS.map((a) => (
              <option key={a}>{a}</option>
            ))}
          </select>
        </Field>
        <Field label="Side">
          <select className={INPUT} value={side} onChange={(e) => setSide(e.target.value as Side)}>
            <option value="long">Long</option>
            <option value="short">Short</option>
          </select>
        </Field>
        <div className="col-span-2">
          <Field label="Opened (your local time)">
            <input type="datetime-local" className={INPUT} value={at} onChange={(e) => setAt(e.target.value)} />
          </Field>
        </div>
        {input("Entry", "entry")}
        {input("Exit", "exit")}
        {input("Stop-loss (optional)", "stop")}
        {input("Target (optional)", "target")}
        {input("Lots", "lots")}
        <div className="col-span-2">{input("Notes", "notes")}</div>
        <div className="flex items-end">
          <button type="submit" className={`${BTN} w-full !border-ai`}>
            Add trade
          </button>
        </div>
      </form>
      {error && (
        <div className="mt-2">
          <Notice tone="bear">{error}</Notice>
        </div>
      )}
    </Card>
  );
}
