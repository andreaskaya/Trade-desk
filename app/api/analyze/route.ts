import { NextResponse } from "next/server";
import { z } from "zod";
import { analyze } from "@/lib/ai/engine";
import { rateLimit } from "@/lib/data/cache";
import { ASSET_IDS, type AnalyzeResponse } from "@/types/trading";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 120;

const body = z.object({ asset: z.enum(ASSET_IDS), refresh: z.boolean().optional() });

export async function POST(req: Request) {
  const ip = req.headers.get("x-forwarded-for")?.split(",")[0].trim() || "local";
  if (!rateLimit(`analyze:${ip}`, 40)) return NextResponse.json({ error: "Rate limit exceeded" }, { status: 429 });

  const parsed = body.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Invalid request" }, { status: 400 });

  try {
    const data: AnalyzeResponse = await analyze(parsed.data.asset, parsed.data.refresh);
    return NextResponse.json(data, { headers: { "cache-control": "no-store" } });
  } catch (e) {
    console.error("[api:analyze]", e);
    return NextResponse.json({ error: "Analysis failed" }, { status: 502 });
  }
}
