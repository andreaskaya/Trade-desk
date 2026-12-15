import { ArrowDownRight, ArrowUpRight, Minus } from "lucide-react";
import type { Sentiment } from "@/types/trading";

export const TONE: Record<Sentiment, string> = {
  bullish: "text-bull bg-bull/10 border-bull/30",
  bearish: "text-bear bg-bear/10 border-bear/30",
  neutral: "text-mut bg-mut/10 border-mut/30",
};
const ICON = { bullish: ArrowUpRight, bearish: ArrowDownRight, neutral: Minus };

export function Card({ title, right, className = "", children }: { title: string; right?: React.ReactNode; className?: string; children: React.ReactNode }) {
  return (
    <section className={`min-w-0 rounded-lg border border-line bg-card ${className}`}>
      <header className="flex flex-wrap items-center justify-between gap-2 border-b border-line px-3 py-2">
        <h2 className="text-xs font-semibold text-mut">{title}</h2>
        {right}
      </header>
      <div className="p-3">{children}</div>
    </section>
  );
}

export function Badge({ tone, children }: { tone: Sentiment; children?: React.ReactNode }) {
  const I = ICON[tone];
  return (
    <span className={`inline-flex items-center gap-1 rounded border px-1.5 py-0.5 text-[11px] font-medium ${TONE[tone]}`}>
      <I size={12} />
      {children ?? tone[0].toUpperCase() + tone.slice(1)}
    </span>
  );
}

export function Tag({ className = "text-mut border-line", children }: { className?: string; children: React.ReactNode }) {
  return <span className={`rounded border px-1.5 py-0.5 text-[10px] font-semibold ${className}`}>{children}</span>;
}

export function Meter({ value, color, label }: { value: number; color?: string; label: string }) {
  const c = color ?? (value >= 70 ? "bg-bear" : value >= 40 ? "bg-warn" : "bg-ai");
  return (
    <div role="meter" aria-label={label} aria-valuenow={value} aria-valuemin={0} aria-valuemax={100} className="h-1.5 w-full overflow-hidden rounded bg-line">
      <div className={`h-full rounded ${c}`} style={{ width: `${value}%` }} />
    </div>
  );
}

export function Skeleton({ rows = 4 }: { rows?: number }) {
  return (
    <div className="space-y-2">
      {Array.from({ length: rows }, (_, i) => (
        <div key={i} className="h-5 animate-pulse rounded bg-line/60" />
      ))}
    </div>
  );
}

export const INPUT = "w-full min-w-0 rounded border border-line bg-bg px-2 py-1.5 text-sm text-ink outline-none focus:border-ai";
export const BTN = "inline-flex items-center justify-center gap-1 rounded border border-line px-2.5 py-1.5 text-xs text-ink hover:bg-line disabled:opacity-50";

export function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="block min-w-0">
      <span className="mb-1 block text-xs text-mut">{label}</span>
      {children}
    </label>
  );
}

export function Stat({ k, v, cls = "" }: { k: string; v: React.ReactNode; cls?: string }) {
  return (
    <div className="min-w-0 rounded border border-line bg-card p-2">
      <div className="text-[11px] text-mut">{k}</div>
      <div className={`truncate font-mono text-base ${cls}`}>{v}</div>
    </div>
  );
}

export function Seg<T extends string>({ label, value, options, onChange }: { label: string; value: T; options: readonly (readonly [T, string])[]; onChange: (v: T) => void }) {
  return (
    <div role="group" aria-label={label} className="inline-flex flex-wrap rounded border border-line p-0.5">
      {options.map(([v, text]) => (
        <button key={v} type="button" aria-pressed={v === value} onClick={() => onChange(v)} className={`rounded px-2 py-1 text-xs ${v === value ? "bg-line text-ink" : "text-mut"}`}>
          {text}
        </button>
      ))}
    </div>
  );
}

export function Notice({ tone = "warn", children }: { tone?: "warn" | "bear" | "ai"; children: React.ReactNode }) {
  const c = { warn: "border-warn/40 bg-warn/10 text-warn", bear: "border-bear/40 bg-bear/10 text-bear", ai: "border-ai/40 bg-ai/10 text-ai" }[tone];
  return <div role={tone === "bear" ? "alert" : "status"} className={`rounded-lg border p-2 text-xs ${c}`}>{children}</div>;
}
