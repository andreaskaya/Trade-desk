"use client";
import { useMemo, useState } from "react";
import { getJson, usePoll } from "@/hooks/usePoll";
import { AnalystPanel } from "@/components/AnalystPanel";
import { Briefing } from "@/components/Briefing";
import { Header } from "@/components/Header";
import { aggregate, ImpactMatrix } from "@/components/ImpactMatrix";
import { NewsFeed } from "@/components/NewsFeed";
import { PriceChart } from "@/components/PriceChart";
import { Watchlist } from "@/components/Watchlist";
import type { AnalyzeResponse, AssetId, MarketResponse, Timeframe } from "@/types/trading";

export default function Dashboard() {
  const [asset, setAsset] = useState<AssetId>("XAUUSD");
  const [tf, setTf] = useState<Timeframe>("H1");

  const market = usePoll(
    `${asset}:${tf}`,
    (signal) => getJson<MarketResponse>(`/api/market?asset=${asset}&tf=${tf}`, { signal }),
    3000,
  );
  const ai = usePoll(
    asset,
    (signal, refresh) =>
      getJson<AnalyzeResponse>("/api/analyze", {
        method: "POST",
        signal,
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ asset, refresh }),
      }),
    60_000,
  );

  // Keep the watchlist visible while a newly selected asset is loading.
  const [quotes, setQuotes] = useState<MarketResponse["quotes"]>();
  if (market.data && market.data.quotes !== quotes) setQuotes(market.data.quotes);

  const rows = useMemo(() => ai.data && aggregate(ai.data.news), [ai.data]);
  const impact = useMemo(() => Object.fromEntries((rows ?? []).map((r) => [r.asset, r.score])), [rows]);
  const a = ai.data?.analysis;
  const error = ai.error ?? market.error;

  return (
    <>
      <Header analysis={a} busy={ai.busy} onRefresh={ai.reload} />
      {error && (
        <p role="alert" className="border-b border-bear/40 bg-bear/10 px-3 py-1 text-xs text-bear">
          {error}
        </p>
      )}
      <main className="mx-auto grid max-w-[1800px] grid-cols-1 items-start gap-3 p-3 lg:grid-cols-[230px_minmax(0,1fr)] xl:grid-cols-[230px_minmax(0,1fr)_340px]">
        <div className="min-w-0 lg:row-span-3 xl:row-span-2">
          <Watchlist quotes={quotes} selected={asset} impact={impact} onSelect={setAsset} />
        </div>
        <div className="min-w-0 lg:col-start-2">
          <PriceChart asset={asset} tf={tf} onTf={setTf} candles={market.data?.candles} levels={a?.levels} setup={a?.setup} />
        </div>
        <div className="min-w-0 lg:col-start-2 xl:col-start-3 xl:row-span-2 xl:row-start-1">
          <AnalystPanel a={a} live={market.data?.quotes.find((q) => q.asset === asset)?.price} />
        </div>
        <div className="flex min-w-0 flex-col gap-3 lg:col-start-2">
          <Briefing a={a} />
          <div className="grid gap-3 2xl:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
            <ImpactMatrix rows={rows ?? undefined} sim={ai.data?.news.some((n) => n.origin === "sim")} selected={asset} onSelect={setAsset} />
            <NewsFeed news={ai.data?.news} asset={asset} />
          </div>
        </div>
      </main>
      <footer className="px-3 pb-3 text-xs text-mut">Analysis tool only, not financial advice.</footer>
    </>
  );
}
