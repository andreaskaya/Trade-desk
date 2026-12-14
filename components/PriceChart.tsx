"use client";
import { useEffect, useRef, useState } from "react";
import { CandlestickSeries, ColorType, createChart, LineStyle, type IChartApi, type ISeriesApi, type UTCTimestamp } from "lightweight-charts";
import { ZonesPrimitive } from "./zones";
import { Card } from "./ui";
import { ASSETS } from "@/lib/assets";
import { price } from "@/lib/format";
import { TIMEFRAMES, type AssetId, type Candle, type Timeframe, type TradeSetup, type Zone } from "@/types/trading";

const LAYERS = { sr: "S/R", ob: "Order blocks", fvg: "FVG", setup: "Setup" } as const;
type Layer = keyof typeof LAYERS;

const inLayer = (z: Zone, on: Record<Layer, boolean>) =>
  z.kind.startsWith("ob") ? on.ob : z.kind.startsWith("fvg") ? on.fvg : on.sr;

interface Props {
  asset: AssetId;
  tf: Timeframe;
  onTf: (t: Timeframe) => void;
  candles?: Candle[];
  levels?: Zone[];
  setup?: TradeSetup | null;
}

export function PriceChart({ asset, tf, onTf, candles, levels, setup }: Props) {
  const el = useRef<HTMLDivElement>(null);
  const api = useRef<{ chart: IChartApi; series: ISeriesApi<"Candlestick">; zones: ZonesPrimitive } | null>(null);
  const cursor = useRef({ key: "", time: 0 });
  const [on, setOn] = useState<Record<Layer, boolean>>({ sr: true, ob: true, fvg: true, setup: true });

  useEffect(() => {
    const chart = createChart(el.current!, {
      autoSize: true,
      layout: { background: { type: ColorType.Solid, color: "#151a23" }, textColor: "#8b95a7" },
      grid: { vertLines: { color: "#1d2431" }, horzLines: { color: "#1d2431" } },
      timeScale: { timeVisible: true, borderColor: "#232b39" },
      rightPriceScale: { borderColor: "#232b39" },
    });
    const series = chart.addSeries(CandlestickSeries, {
      upColor: "#10b981",
      downColor: "#ef4444",
      wickUpColor: "#10b981",
      wickDownColor: "#ef4444",
      borderVisible: false,
    });
    const zones = new ZonesPrimitive();
    series.attachPrimitive(zones);
    api.current = { chart, series, zones };
    return () => {
      chart.remove();
      api.current = null;
      cursor.current = { key: "", time: 0 };
    };
  }, []);

  useEffect(() => {
    const c = api.current;
    if (!c) return;
    const key = `${asset}:${tf}`;
    if (!candles?.length) {
      c.series.setData([]);
      cursor.current = { key: "", time: 0 };
      return;
    }
    const data = candles.map((k) => ({ ...k, time: k.time as UTCTimestamp }));
    if (cursor.current.key !== key) {
      const d = ASSETS[asset].digits;
      c.series.applyOptions({ priceFormat: { type: "price", precision: d, minMove: 10 ** -d } });
      c.series.setData(data);
      c.chart.priceScale("right").applyOptions({ autoScale: true });
      const bars = el.current!.clientWidth < 500 ? 50 : 90;
      c.chart.timeScale().setVisibleLogicalRange({ from: data.length - bars, to: data.length + 4 });
    } else {
      data.filter((k) => k.time >= cursor.current.time).forEach((k) => c.series.update(k));
    }
    cursor.current = { key, time: data[data.length - 1].time };
  }, [candles, asset, tf]);

  useEffect(() => {
    api.current?.zones.set((levels ?? []).filter((z) => inLayer(z, on)));
  }, [levels, on]);

  useEffect(() => {
    const s = api.current?.series;
    if (!s || !setup || !on.setup) return;
    const lines = (
      [
        ["Entry", setup.entry, "#60a5fa", LineStyle.Solid],
        ["SL", setup.stop, "#ef4444", LineStyle.Dashed],
        ["TP1", setup.tp1, "#10b981", LineStyle.Dashed],
        ["TP2", setup.tp2, "#10b981", LineStyle.Dotted],
      ] as const
    ).map(([title, p, color, lineStyle]) => s.createPriceLine({ price: p, color, lineStyle, lineWidth: 1, title }));
    return () => {
      if (api.current) lines.forEach((l) => s.removePriceLine(l));
    };
  }, [setup, on.setup]);

  const last = candles?.at(-1);
  return (
    <Card
      title={`${ASSETS[asset].name} · ${asset}${last ? ` · ${price(asset, last.close)}` : ""}`}
      right={
        <div className="flex gap-1" role="group" aria-label="Timeframe">
          {TIMEFRAMES.map((t) => (
            <button key={t} onClick={() => onTf(t)} aria-pressed={t === tf} className={`rounded px-2 py-0.5 text-xs ${t === tf ? "bg-ai text-bg" : "text-mut hover:bg-line"}`}>
              {t}
            </button>
          ))}
        </div>
      }
    >
      <div className="mb-2 flex flex-wrap gap-1">
        {(Object.keys(LAYERS) as Layer[]).map((l) => (
          <button key={l} onClick={() => setOn((s) => ({ ...s, [l]: !s[l] }))} aria-pressed={on[l]} className={`rounded border px-2 py-0.5 text-[11px] ${on[l] ? "border-ai/50 text-ink" : "border-line text-mut line-through"}`}>
            {LAYERS[l]}
          </button>
        ))}
      </div>
      <div ref={el} className="h-80 w-full sm:h-[440px]" />
    </Card>
  );
}
