import { z } from "zod";
import { ASSET_IDS } from "@/types/trading";

const price = z.number().positive();

export const tradeSchema = z.object({
  id: z.string().max(60),
  asset: z.enum(ASSET_IDS),
  side: z.enum(["long", "short"]),
  openedAt: z.iso.datetime(),
  entry: price,
  stop: price.nullable(),
  target: price.nullable(),
  exit: price,
  lots: price,
  notes: z.string().max(300),
});

export const journalSchema = (max: number) => z.object({ balance: price, trades: z.array(tradeSchema).max(max) });
