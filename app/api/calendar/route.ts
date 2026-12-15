import { NextResponse } from "next/server";
import { scoreCalendar } from "@/lib/ai/calendar";
import { getCalendar } from "@/lib/data/calendar";
import { getSeries } from "@/lib/data/market";
import { ASSET_IDS, type CalendarResponse } from "@/types/trading";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  const demo = new URL(req.url).searchParams.get("demo") === "1";
  try {
    const events = await scoreCalendar(await getCalendar(demo));
    const source = events[0]?.origin ?? "live";
    const warnings: string[] = [];
    if (source === "sim") warnings.push("SIMULATED schedule and figures: not real releases.");
    const prices = await Promise.all(ASSET_IDS.map((id) => getSeries(id)));
    if (prices.some((p) => p.source === "sim")) warnings.push("Move sizes use simulated volatility where live prices are missing.");
    const data: CalendarResponse = { events, source, warnings };
    return NextResponse.json(data, { headers: { "cache-control": "no-store" } });
  } catch (e) {
    console.warn(`[api:calendar] ${(e as Error).message}`);
    return NextResponse.json({ error: "Calendar feed unavailable" }, { status: 502 });
  }
}
