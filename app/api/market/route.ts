import { NextResponse } from "next/server";
import { z } from "zod";
import { getSeries } from "@/lib/data/market";
import { resample, volatility } from "@/lib/quant/indicators";
import { ASSET_IDS, TIMEFRAMES, type MarketResponse, type Quote } from "@/types/trading";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const query = z.object({ asset: z.enum(ASSET_IDS), tf: z.enum(TIMEFRAMES) });

export async function GET(req: Request) {
  const parsed = query.safeParse(Object.fromEntries(new URL(req.url).searchParams));
  if (!parsed.success) return NextResponse.json({ error: "Invalid request" }, { status: 400 });
  const { asset, tf } = parsed.data;

  const all = await Promise.all(ASSET_IDS.map(async (id) => [id, await getSeries(id, id === asset)] as const));
  const quotes: Quote[] = all.map(([id, s]) => {
    const h1 = resample(s.candles, "H1");
    const last = s.candles[s.candles.length - 1];
    const ref = h1.findLast((k) => k.time <= last.time - 86400) ?? h1[0];
    return {
      asset: id,
      price: last.close,
      changePct: (last.close / ref.close - 1) * 100,
      volatility: volatility(h1),
      source: s.source,
      updatedAt: s.fetchedAt,
    };
  });
  const candles = resample(all.find(([id]) => id === asset)![1].candles, tf).slice(-300);
  const data: MarketResponse = { asset, tf, candles, quotes };
  return NextResponse.json(data, { headers: { "cache-control": "no-store" } });
}
