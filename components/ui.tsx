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
