import { z } from "zod";
import { ASSET_IDS } from "@/types/trading";

const sentiment = z.enum(["bullish", "bearish", "neutral"]);

export const newsSchema = z.object({
  items: z.array(
    z.object({
      id: z.string(),
      sentiment: sentiment.describe("Overall risk-asset tone of the headline"),
      impacts: z.array(
        z.object({
          asset: z.enum(ASSET_IDS),
          score: z.number().describe("0-100: likelihood and size of a volatility move"),
          direction: sentiment.describe("Expected direction of this asset"),
        }),
      ),
      sectors: z.array(z.string()),
      rationale: z.string().describe("One sentence, max 25 words"),
    }),
  ),
});

export const analysisSchema = z.object({
  briefing: z.string().describe("Daily briefing for this asset, max 80 words"),
  contrarian: z.string().describe("Strongest case against the bias, max 50 words"),
  setup: z.object({
    side: z.enum(["long", "short", "none"]),
    entry: z.number(),
    stop: z.number(),
    tp1: z.number(),
    tp2: z.number(),
    confidence: z.number().describe("0-100"),
    thesis: z.string().describe("Max 30 words"),
    invalidation: z.string().describe("Max 20 words"),
  }),
});

export const calendarSchema = z.object({
  items: z.array(
    z.object({
      id: z.string(),
      multiplier: z.number().describe("Expected 1h move as a multiple of H1 ATR, 0.2-4"),
      note: z.string().describe("Max 20 words"),
      beat: z.array(z.object({ asset: z.enum(ASSET_IDS), direction: z.enum(["up", "down"]) })),
    }),
  ),
});

export const reviewSchema = z.object({
  summary: z.string().describe("Max 60 words"),
  strengths: z.array(z.string()),
  leaks: z.array(z.string()),
  rules: z.array(z.string()).describe("Concrete rules to apply to the next trades"),
});
