"use client";
import { useEffect, useState } from "react";
import { marketOpen, nyClock, zoneStatus } from "@/lib/quant/sessions";
import { Card, Notice, Skeleton, Tag } from "./ui";

const hm = (m: number) => `${String(Math.floor(m / 60) % 24).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`;
const dur = (m: number) => (m >= 1440 ? `${Math.floor(m / 1440)}d ${Math.floor((m % 1440) / 60)}h` : `${Math.floor(m / 60)}h ${m % 60}m`);

export function Sessions() {
  const [now, setNow] = useState<Date | null>(null);
  useEffect(() => {
    const tick = () => setNow(new Date());
    tick();
    const t = setInterval(tick, 15_000);
    return () => clearInterval(t);
  }, []);

  if (!now)
    return (
      <Card title="Killzones">
        <Skeleton rows={4} />
      </Card>
    );

  const local = now.getHours() * 60 + now.getMinutes();
  const off = (local - nyClock(now).min + 1440) % 1440;
  const zones = zoneStatus(now).map((z) => ({ ...z, start: (z.from + off) % 1440, len: z.to - z.from }));
  const pc = (m: number) => `${(m / 1440) * 100}%`;

  return (
    <Card title="Killzones (your local time)" right={<span className="font-mono text-xs text-mut">{hm(local)}</span>}>
      {!marketOpen(now) && (
        <div className="mb-2">
          <Notice>FX and index markets are closed for the weekend.</Notice>
        </div>
      )}
      <ul className="grid gap-2 sm:grid-cols-3">
        {zones.map((z) => (
          <li key={z.id} className={`rounded border p-2 ${z.active ? "border-bull bg-bull/10" : "border-line"}`}>
            <div className="flex items-center justify-between gap-2">
              <b>{z.id}</b>
              <Tag className={z.active ? "border-bull/40 text-bull" : "border-line text-mut"}>{z.active ? "ACTIVE" : "WAITING"}</Tag>
            </div>
            <div className="font-mono text-base">{hm(z.start)} – {hm((z.start + z.len) % 1440)}</div>
            <div className="text-xs text-mut">{z.active ? `${dur(z.minutes)} left` : `starts in ${dur(z.minutes)}`}</div>
          </li>
        ))}
      </ul>
      <div className="relative mt-3 h-6 rounded bg-line/50" aria-hidden>
        {zones.flatMap((z) => {
          const over = z.start + z.len - 1440;
          const parts: [number, number][] = over > 0 ? [[z.start, z.len - over], [0, over]] : [[z.start, z.len]];
          return parts.map(([from, len]) => (
            <span key={`${z.id}-${from}`} className={`absolute inset-y-0 overflow-hidden rounded text-center text-[10px] leading-6 ${z.active ? "bg-bull/60" : "bg-ai/40"}`} style={{ left: pc(from), width: pc(len) }}>
              {z.id}
            </span>
          ));
        })}
        <span className="absolute -inset-y-1 w-0.5 bg-ink" style={{ left: pc(local) }} />
      </div>
      <div className="mt-1 flex justify-between font-mono text-[10px] text-mut" aria-hidden>
        {["00", "06", "12", "18", "24"].map((h) => <span key={h}>{h}</span>)}
      </div>
    </Card>
  );
}
