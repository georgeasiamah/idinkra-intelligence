// POST /api/ai  { mode: "advisor" | "brief", ... }
// Server-side AI analyst via Netlify AI Gateway (Anthropic). Streams plain text; the page parses the JSON at the end.
import type { Config } from "@netlify/functions";
import Anthropic from "@anthropic-ai/sdk";
import { logUsage } from "../lib/comtrade.mts";
import { who } from "../lib/auth.mts";

const SYSTEM = `You are a senior trade, market and regulatory analyst at iDINKRA Intelligence, the global economic, trade, market and sustainability analytics division of The iDINKRA Group.
You advise exporters, investors, governments and NGOs. Be specific, practical and honest about uncertainty.
Use the figures supplied; where you add general knowledge (trade agreements, standards, competition, consumer trends) say so briefly. Never invent statistics.
Consider currency risk (exchange-rate change and volatility) and financial stability when advising on pricing, invoicing currency and payment terms.
Never give investment advice or recommend buying or selling securities, currencies, commodities or derivatives; iDINKRA Intelligence provides information only.
Always reply with a single JSON object only, no prose or code fences around it.`;

const clip = (s: unknown, n: number) => String(s ?? "").slice(0, n);

function advisorPrompt(b: any) {
  return `A client exporter based in ${clip(b.origin, 60)} wants to sell: "${clip(b.product, 120)}"${b.hs ? ` (HS ${clip(b.hs, 6)}: ${clip(b.hsDesc, 160)})` : ""}.${b.notes ? ` Client notes: "${clip(b.notes, 300)}".` : ""}
Target region: ${clip(b.region, 60) || "any region worldwide"}. Scoring emphasis: ${clip(b.emphasis, 40)}.
Product categories detected by our rules engine: ${clip(b.cats, 200) || "none"}.

Exporter profile: ${clip(JSON.stringify(b.exporter ?? {}), 3000)}
${b.originExports ? `Exporter's current export destinations for this product: ${clip(JSON.stringify(b.originExports), 2500)}` : ""}

Candidate markets (top 20 by our opportunity score). Each has World Bank indicators (latest year in brackets), regulatory ease index, product-level import data from UN Comtrade where available (product_imports, product_growth_pa, unit_value_usd_per_kg), preferential access and barriers flagged by our rules engine, and the opportunity score (0-100, adjusted for access and barriers):
${clip(JSON.stringify(b.candidates ?? []), 24000)}

Task: choose the 6 best target markets for THIS product. Weigh real product demand (product imports and growth) most heavily where available, then regulatory and non-tariff barriers, preferential access, currency risk and financial stability, price level (unit value vs. the exporter's likely positioning), logistics from the exporter, and competition. Only pick from the candidates.

Reply with JSON exactly in this shape:
{"headline":"one sharp sentence","summary":"2-3 sentences on where the best potential lies and why","markets":[{"iso3":"XXX","fit":<integer 0-100>,"why":"1-2 sentences citing the product data","entry":"1 sentence on route to market","barriers":"1 sentence on key regulatory or non-tariff barriers and how to meet them","risks":"1 sentence on other risks"}],"watch":["2-4 regulatory, standards or sustainability points to prepare for"],"next_steps":["3 concrete actions"]}`;
}

function briefPrompt(b: any) {
  return `Write a concise country brief on ${clip(b.country, 60)} for a business audience${b.product ? `, focused on the potential for an exporter from ${clip(b.origin, 60)} selling "${clip(b.product, 120)}"` : ""}.
Data: ${clip(JSON.stringify(b.data ?? {}), 6000)}
${b.suppliers ? `Who currently supplies this market with the product: ${clip(JSON.stringify(b.suppliers), 2500)}` : ""}
Reply with JSON exactly: {"economic":"2 sentences","trade":"2 sentences","market":"2 sentences","sustainability":"2 sentences","regulatory":"2 sentences on regulatory and market-access conditions","opportunity":"2-3 sentences on the commercial opportunity${b.product ? " for this product, including competition" : ""}","caveats":"1 sentence"}`;
}

async function openStream(anthropic: Anthropic, model: string, prompt: string, maxTokens: number) {
  const stream: any = anthropic.messages.stream({ model, max_tokens: maxTokens, system: SYSTEM, messages: [{ role: "user", content: prompt }] });
  const it = stream[Symbol.asyncIterator]();
  // Wait for the first piece of text so a failing model can be swapped before anything is sent to the browser.
  const head: string[] = [];
  for (;;) {
    const { value: ev, done } = await it.next();
    if (done) break;
    if (ev.type === "content_block_delta" && ev.delta?.type === "text_delta") { head.push(ev.delta.text); break; }
  }
  return { it, head };
}

export default async (req: Request) => {
  if (!process.env.ANTHROPIC_BASE_URL && !process.env.ANTHROPIC_API_KEY)
    return Response.json({ error: "Analysis service not active yet (needs one production deploy on a credit-based plan)." }, { status: 503 });
  let body: any;
  try { body = await req.json(); } catch { return Response.json({ error: "Invalid JSON." }, { status: 400 }); }
  if (JSON.stringify(body).length > 60000) return Response.json({ error: "Request too large." }, { status: 413 });
  const brief = body.mode === "brief";
  const prompt = brief ? briefPrompt(body) : advisorPrompt(body);
  const by = who(req);
  logUsage(brief ? "ai-brief" : "ai-advisor", { product: clip(body.product, 120), hs: clip(body.hs, 6), origin: clip(body.originIso, 3), target: clip(body.iso3, 3), ...by });

  const anthropic = new Anthropic();
  const models = [Netlify.env.get("AI_MODEL") || "claude-sonnet-5-5", Netlify.env.get("AI_FALLBACK_MODEL") || "claude-haiku-5-5"];
  const maxTokens = brief ? 2500 : 6000;
  let opened: { it: any; head: string[] } | null = null, lastErr = "";
  for (const model of models) {
    try { opened = await openStream(anthropic, model, prompt, maxTokens); break; }
    catch (e) { lastErr = String((e as Error).message ?? e).slice(0, 200); logUsage("ai-error", { detail: `${model}: ${lastErr}`, ...by }); }
  }
  if (!opened) return Response.json({ error: "The analysis service is temporarily unavailable. A data-only shortlist is shown instead." }, { status: 502 });

  const enc = new TextEncoder();
  const { it, head } = opened;
  const out = new ReadableStream({
    async start(controller) {
      try {
        for (const t of head) controller.enqueue(enc.encode(t));
        for (;;) {
          const { value: ev, done } = await it.next();
          if (done) break;
          if (ev.type === "content_block_delta" && ev.delta?.type === "text_delta") controller.enqueue(enc.encode(ev.delta.text));
          if (ev.type === "message_delta" && ev.delta?.stop_reason === "max_tokens") logUsage("ai-truncated", { detail: brief ? "brief" : "advisor", ...by });
        }
      } catch (e) {
        const m = String((e as Error).message ?? e).slice(0, 200);
        logUsage("ai-error", { detail: "stream: " + m, ...by });
        controller.enqueue(enc.encode(`\n[[error:${m}]]`));
      } finally { controller.close(); }
    },
  });
  return new Response(out, { headers: { "content-type": "text/plain; charset=utf-8", "cache-control": "no-store" } });
};

export const config: Config = {
  path: "/api/ai",
  method: "POST",
  rateLimit: { windowLimit: 8, windowSize: 60, aggregateBy: ["ip", "domain"] },
};
