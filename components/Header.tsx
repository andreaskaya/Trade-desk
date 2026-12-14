"use client";
import { useEffect, useState } from "react";
import { Activity, RefreshCw } from "lucide-react";
import { Tag } from "./ui";
import type { Analysis } from "@/types/trading";

export function Header({ analysis, busy, onRefresh }: { analysis?: Analysis; busy: boolean; onRefresh: () => void }) {
  const [now, setNow] = useState<Date | null>(null);
  useEffect(() => {
    const tick = () => setNow(new Date());
    tick();
    const t = setInterval(tick, 1000);
    return () => clearInterval(t);
  }, []);

  return (
    <header className="flex flex-wrap items-center justify-between gap-2 border-b border-line bg-card px-3 py-2">
      <div className="flex items-center gap-2">
        <Activity size={18} className="text-bull" />
        <h1 className="text-base font-bold">TradeDesk AI</h1>
        {analysis && (
          <>
            <Tag className={analysis.source === "sim" ? "border-warn/40 text-warn" : "border-bull/40 text-bull"}>
              {analysis.source === "sim" ? "SIMULATED DATA" : "LIVE DATA"}
            </Tag>
            <Tag className="border-ai/40 text-ai">{analysis.engine === "llm" ? "AI ENGINE" : "RULES ENGINE"}</Tag>
          </>
        )}
      </div>
      <div className="flex items-center gap-3 text-xs text-mut">
        <time>{now ? `${now.toISOString().slice(11, 19)} UTC` : ""}</time>
        <button onClick={onRefresh} disabled={busy} className="inline-flex items-center gap-1 rounded border border-line px-2 py-1 text-ink hover:bg-line disabled:opacity-50">
          <RefreshCw size={12} className={busy ? "animate-spin" : ""} />
          Re-analyze
        </button>
      </div>
    </header>
  );
}
