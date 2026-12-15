import { NextResponse } from "next/server";
import { reviewJournal } from "@/lib/ai/journal";
import { rateLimit } from "@/lib/data/cache";
import { journalSchema } from "@/lib/validation/trade";

export const runtime = "nodejs";
export const maxDuration = 120;

const body = journalSchema(300).refine((j) => j.trades.length > 0);

export async function POST(req: Request) {
  const ip = req.headers.get("x-forwarded-for")?.split(",")[0].trim() || "local";
  if (!rateLimit(`journal:${ip}`, 6)) return NextResponse.json({ error: "Rate limit exceeded" }, { status: 429 });
  const parsed = body.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Invalid request" }, { status: 400 });
  return NextResponse.json(await reviewJournal(parsed.data.trades, parsed.data.balance));
}
