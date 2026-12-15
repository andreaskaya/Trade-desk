import { NextResponse } from "next/server";
import { z } from "zod";
import { getSeries } from "@/lib/data/market";
import { correlate } from "@/lib/quant/correlation";
import { resample, TF_SEC } from "@/lib/quant/indicators";
import { ASSET_IDS, type MatrixResponse } from "@/types/trading";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const WINDOW = { H1: 120, H4: 120, D1: 30 };
const query = z.enum(["H1", "H4", "D1"]);

export async function GET(req: Request) {
  const parsed = query.safeParse(new URL(req.url).searchParams.get("tf"));
  if (!parsed.success) return NextResponse.json({ error: "Invalid request" }, { status: 400 });
  const tf = parsed.data;
  const series = await Promise.all(ASSET_IDS.map((id) => getSeries(id)));
  const bars = series.map((s) => resample(s.candles, tf));
  let samples = Infinity;
  const values = ASSET_IDS.map((_, i) =>
    ASSET_IDS.map((_, j) => {
      if (i === j) return 1;
      // Live and simulated prices are never correlated with each other.
      if (series[i].source !== series[j].source) return null;
      const { r, n } = correlate(bars[i], bars[j], TF_SEC[tf], WINDOW[tf]);
      samples = Math.min(samples, n);
      return r;
    }),
  );
  const sources = Object.fromEntries(ASSET_IDS.map((id, i) => [id, series[i].source])) as MatrixResponse["sources"];
  const data: MatrixResponse = { tf, values, samples: Number.isFinite(samples) ? samples : 0, sources };
  return NextResponse.json(data, { headers: { "cache-control": "no-store" } });
}
