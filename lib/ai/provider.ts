import Anthropic from "@anthropic-ai/sdk";
import { zodOutputFormat } from "@anthropic-ai/sdk/helpers/zod";
import { z } from "zod";

const hasKeys = () =>
  Boolean(process.env.ANTHROPIC_API_KEY || (process.env.LLM_BASE_URL && process.env.LLM_API_KEY && process.env.LLM_MODEL));

/** Paid AI calls stay off on a production server that anyone could open. */
export const llmLocked = () => hasKeys() && process.env.NODE_ENV === "production" && !process.env.APP_PASSWORD;
export const llmEnabled = () => hasKeys() && !llmLocked();

interface Job<S extends z.ZodType> {
  schema: S;
  system: string;
  input: unknown;
  task: "news" | "analysis";
}

export async function llmJson<S extends z.ZodType>({ schema, system, input, task }: Job<S>): Promise<z.infer<S>> {
  const content = JSON.stringify(input);

  if (process.env.ANTHROPIC_API_KEY) {
    const model =
      task === "news"
        ? process.env.ANTHROPIC_NEWS_MODEL || "claude-haiku-5-5"
        : process.env.ANTHROPIC_MODEL || "claude-sonnet-5-5";
    const client = new Anthropic({ timeout: 60_000, maxRetries: 1 });
    const res = await client.messages.parse({
      model,
      max_tokens: 16_000,
      system,
      messages: [{ role: "user", content }],
      output_config: { format: zodOutputFormat(schema), effort: task === "news" ? "low" : "medium" },
    });
    if (res.stop_reason !== "end_turn" || !res.parsed_output) throw new Error(`LLM stopped: ${res.stop_reason}`);
    return res.parsed_output as z.infer<S>;
  }

  const res = await fetch(`${process.env.LLM_BASE_URL!.replace(/\/$/, "")}/chat/completions`, {
    method: "POST",
    headers: { "content-type": "application/json", authorization: `Bearer ${process.env.LLM_API_KEY}` },
    signal: AbortSignal.timeout(60_000),
    body: JSON.stringify({
      model: process.env.LLM_MODEL,
      response_format: { type: "json_object" },
      messages: [
        { role: "system", content: `${system}\nReply with JSON only, matching this schema:\n${JSON.stringify(z.toJSONSchema(schema))}` },
        { role: "user", content },
      ],
    }),
  });
  if (!res.ok) throw new Error(`LLM ${res.status}`);
  const body = (await res.json()) as { choices?: { message?: { content?: string } }[] };
  const text = body.choices?.[0]?.message?.content ?? "";
  return schema.parse(JSON.parse(text.replace(/^\s*```(?:json)?|```\s*$/g, ""))) as z.infer<S>;
}
