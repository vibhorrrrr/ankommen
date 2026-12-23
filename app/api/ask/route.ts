import Anthropic from "@anthropic-ai/sdk";
import { buildAnswer, type RawBlock } from "@/lib/answer";
import { loadKb } from "@/lib/kb";
import { MODEL, SYSTEM } from "@/lib/prompt";

export const runtime = "nodejs";
export const maxDuration = 60;

type Turn = { role: "user" | "assistant"; content: string };

const hits = new Map<string, number[]>();
const LIMIT = Number(process.env.ASK_LIMIT_PER_HOUR ?? 30);

function rateLimited(ip: string): boolean {
  const now = Date.now();
  const recent = (hits.get(ip) ?? []).filter((t) => now - t < 3_600_000);
  recent.push(now);
  hits.set(ip, recent);
  return recent.length > LIMIT;
}

export async function POST(req: Request) {
  if (!process.env.ANTHROPIC_API_KEY) {
    return Response.json({ error: "The server has no ANTHROPIC_API_KEY configured." }, { status: 503 });
  }
  const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "local";
  if (rateLimited(ip)) return Response.json({ error: "Too many questions in the last hour. Please try again later." }, { status: 429 });

  const body = (await req.json().catch(() => null)) as { question?: unknown; history?: unknown } | null;
  const question = typeof body?.question === "string" ? body.question.trim() : "";
  if (!question || question.length > 1500) return Response.json({ error: "Ask a question of up to 1500 characters." }, { status: 400 });
  const history: Turn[] = Array.isArray(body?.history)
    ? (body!.history as Turn[]).filter((t) => (t.role === "user" || t.role === "assistant") && typeof t.content === "string").slice(-6)
    : [];

  const docs = loadKb();
  const documents = docs.map((d, i) => ({
    type: "document" as const,
    source: { type: "text" as const, media_type: "text/plain" as const, data: d.text },
    title: d.title.slice(0, 250),
    context: `Publisher: ${d.publisher}. URL: ${d.url}. Snapshot taken ${d.fetched}.`,
    citations: { enabled: true },
    ...(i === docs.length - 1 ? { cache_control: { type: "ephemeral" as const } } : {}),
  }));

  // The documents always lead the first user turn, so the cached prefix is identical across questions.
  const messages = [
    { role: "user" as const, content: [...documents, { type: "text" as const, text: history[0]?.role === "user" ? history[0].content : question }] },
    ...(history[0]?.role === "user" ? history.slice(1).map((t) => ({ role: t.role, content: t.content })) : []),
    ...(history[0]?.role === "user" ? [{ role: "user" as const, content: question }] : []),
  ];

  const client = new Anthropic();
  try {
    const response = await client.beta.messages.create({
      model: MODEL,
      max_tokens: 4000,
      betas: ["server-side-fallback-2026-07-01"],
      fallbacks: "default",
      system: SYSTEM,
      output_config: { effort: "medium" },
      messages,
    });
    if (response.stop_reason === "refusal") {
      return Response.json({ error: "This question could not be answered. Please rephrase it." }, { status: 422 });
    }
    const answer = buildAnswer(response.content as unknown as RawBlock[], docs);
    return Response.json({ ...answer, truncated: response.stop_reason === "max_tokens" });
  } catch (e) {
    const status = e instanceof Anthropic.APIError && e.status ? e.status : 500;
    console.error("ask failed", status, e instanceof Error ? e.message : e);
    return Response.json({ error: "The assistant is unavailable right now. Please try again in a minute." }, { status: 502 });
  }
}
