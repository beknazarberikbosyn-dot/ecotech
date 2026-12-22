// Vercel Function: phrases a collective appeal to the akimat from facts computed by the site.
// The model never invents numbers: every figure arrives in the request and the prompt forbids new ones.
// The key lives only in the server env (ANTHROPIC_API_KEY).
import Anthropic from "@anthropic-ai/sdk";

const client = new Anthropic();

const LANG_NAME: Record<string, string> = { kk: "Kazakh", ru: "Russian", en: "English" };

const SYSTEM = `You draft formal collective appeals from village residents in Kazakhstan to the rural district akim and the sanitary-epidemiological service (СЭС) about drinking water in private wells.
Rules:
- Use ONLY the facts in the JSON you receive. Never add numbers, names, laws or sources that are not in it.
- State plainly that the data is indicative home screening (filter + Nile Red dye + test strips), not a laboratory analysis, and ask for laboratory sampling.
- "particles" are visible glowing particles; their composition is NOT established. Never call them microplastics or plastic.
- null means "not measured": say so or leave it out, never write 0 or "normal".
- "possibleSource" is a spatial hypothesis to verify, not an established cause; never accuse it.
- Do not mention "status" or "synthetic"; the site adds those labels itself.
- Structure: addressee and sender lines, title, short context, key findings as a list, numbered requests (lab sampling at the listed wells, publish results, inspect the probable source if confirmed, secure safe drinking water), attachment line, date.
- Polite, firm, official register. Under 320 words. Plain text, no markdown.`;

type Facts = Record<string, unknown> & { lang?: string };

export async function POST(request: Request): Promise<Response> {
  let facts: Facts;
  try {
    facts = (await request.json()) as Facts;
  } catch {
    return Response.json({ error: "bad json" }, { status: 400 });
  }
  const body = JSON.stringify(facts);
  if (body.length > 12000) return Response.json({ error: "too large" }, { status: 413 });
  const lang = LANG_NAME[String(facts.lang ?? "ru")] ?? "Russian";

  try {
    const response = await client.beta.messages.create({
      model: "claude-opus-5-5",
      max_tokens: 4000,
      output_config: { effort: "low" },
      betas: ["server-side-fallback-2026-07-01"],
      fallbacks: "default",
      system: SYSTEM,
      messages: [{ role: "user", content: `Write the appeal in ${lang}.\n\nFacts (JSON):\n${body}` }],
    });
    if (response.stop_reason === "refusal") {
      return Response.json({ error: "refused" }, { status: 502 });
    }
    const text = response.content
      .map((b) => (b.type === "text" ? b.text : ""))
      .join("")
      .trim();
    return Response.json({ text });
  } catch (err) {
    if (err instanceof Anthropic.RateLimitError) {
      return Response.json({ error: "rate limited" }, { status: 429 });
    }
    if (err instanceof Anthropic.APIError) {
      return Response.json({ error: "upstream" }, { status: 502 });
    }
    return Response.json({ error: "internal" }, { status: 500 });
  }
}
