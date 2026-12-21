import "server-only";
import { generateText, Output, tool, isStepCount } from "ai";
import { z } from "zod";
import { allItems, createMcpSession, DELIVERY_FEE, findItem, healthyItem, type Meal, type TraceEntry } from "./swiggy-mcp";

export type Suggestion = {
  id: string; name: string; vendor: string; server: Meal["server"]; price: number; fee: number; total: number;
  veg: boolean; kcal: number; protein: number; eta: number; healthy: boolean; why: string;
};
export type PlanResult = { suggestions: Suggestion[]; note: string; trace: TraceEntry[]; engine: "ai" | "rules" };
export type PlanInput = { request: string; veg: boolean; budget: number };

const total = (m: Meal) => m.price + DELIVERY_FEE[m.server];

function toSuggestion(m: Meal, why: string): Suggestion {
  return {
    id: m.id, name: m.name, vendor: m.vendor, server: m.server, price: m.price, fee: DELIVERY_FEE[m.server], total: total(m),
    veg: m.veg, kcal: m.kcal, protein: m.protein, eta: m.eta, healthy: healthyItem(m), why,
  };
}

/* ---------- rules: deterministic fallback, also used to fill gaps ---------- */

const INTENTS: { words: RegExp; tags: string[]; label: string }[] = [
  { words: /\b(mess|hungry|starv\w*|filling|full|dinner|lunch)\b/, tags: ["filling", "home-style", "dinner"], label: "a proper filling meal" },
  { words: /\b(sick|fever|cold|stomach|light|unwell|acidity)\b/, tags: ["light", "sick", "comfort"], label: "something light and easy on the stomach" },
  { words: /\b(gym|protein|workout|muscle)\b/, tags: ["protein", "gym"], label: "high protein" },
  { words: /\b(exams?|study|studying|late|midnight|late-night)\b/, tags: ["late-night", "exam", "snack"], label: "a late-night study fuel" },
  { words: /\b(crav\w*|treat|pizza|burger|biryani|cheat|party)\b/, tags: ["craving"], label: "a treat" },
  { words: /\b(breakfast|morning)\b/, tags: ["breakfast"], label: "breakfast" },
  { words: /\b(stock|grocer\w*|room|fruits?|instamart|eggs)\b/, tags: ["stock-up", "fruit"], label: "room stock-up" },
  { words: /\b(home|ghar|mom|maa|homesick)\b/, tags: ["home-style", "comfort"], label: "home-style food" },
];

function rulesPick(input: PlanInput, exclude = new Set<string>(), n = 3): Suggestion[] {
  const text = input.request.toLowerCase();
  const intents = INTENTS.filter((i) => i.words.test(text));
  const wanted = new Set(intents.flatMap((i) => i.tags));
  const craving = wanted.has("craving");
  const cheap = /cheap|broke|budget|save|kam/.test(text);
  const STOP = new Set(["with", "want", "need", "some", "something", "tonight", "food", "have", "from", "like", "healthy", "stuff", "week", "proper", "dinner", "lunch", "high"]);
  const named = allItems().filter((m) => text.split(/\W+/).some((w) => w.length > 3 && !STOP.has(w) && m.name.toLowerCase().includes(w)));

  const scored = allItems()
    .filter((m) => !exclude.has(m.id) && (!input.veg || m.veg) && total(m) <= input.budget)
    // Instamart packs only when the student asked for groceries or exam snacks.
    .filter((m) => m.server === "food" || m.tags.some((t) => wanted.has(t) && t !== "snack" && t !== "protein" && t !== "breakfast"))
    .map((m) => {
      const hits = m.tags.filter((t) => wanted.has(t)).length;
      const score = hits * 3 + (named.includes(m) ? 4 : 0) + (healthyItem(m) ? (craving ? 0.5 : 2) : 0) - (cheap ? total(m) / 50 : total(m) / 300);
      return { m, score, hits };
    })
    .sort((a, b) => b.score - a.score);

  const label = intents[0]?.label ?? "a balanced meal";
  return scored.slice(0, n).map(({ m, hits }) =>
    toSuggestion(m, [
      hits || named.includes(m) ? `Fits “${label}”` : "Good all-rounder",
      healthyItem(m) ? `${m.protein} g protein, ${m.kcal} kcal` : "Not the healthiest, but fits your budget",
      `${m.eta} min`,
    ].join(" · ")),
  );
}

/* ---------- AI: Claude via Vercel AI Gateway, using the Swiggy MCP tools ---------- */

const aiConfigured = () => Boolean(process.env.AI_GATEWAY_API_KEY || process.env.VERCEL_OIDC_TOKEN);

const Picks = z.object({
  picks: z.array(z.object({ id: z.string(), why: z.string().max(140) })).max(3),
  note: z.string().max(200),
});

async function aiPick(input: PlanInput) {
  const mcp = createMcpSession();
  const { output } = await generateText({
    model: process.env.AI_MODEL || "anthropic/claude-sonnet-5.5",
    abortSignal: AbortSignal.timeout(30_000),
    stopWhen: isStepCount(6),
    system:
      "You are WellFed's meal planner for an Indian hostel student whose parents fund a monthly food allowance. " +
      "Use the Swiggy tools to find real options, then pick up to 3. Rules: each option's price plus delivery " +
      `(food ₹${DELIVERY_FEE.food}, instamart ₹${DELIVERY_FEE.instamart}) must be within the budget; respect veg-only; ` +
      "prefer healthy, filling, home-style food unless the student clearly wants a treat; include at least one cheaper option. " +
      "'why' is one friendly line in plain English (no lecturing). 'note' is one short encouraging line.",
    prompt: `Student says: "${input.request || "Mess food was bad, need dinner"}". Veg only: ${input.veg}. Budget for this order: ₹${input.budget}.`,
    tools: {
      search_menu: tool({
        description: "Swiggy Food: search dishes from nearby restaurants. Returns price, kcal, protein and tags.",
        inputSchema: z.object({ query: z.string(), veg_only: z.boolean().default(false), max_price: z.number().optional() }),
        execute: async (a) => mcp.searchMenu(a),
      }),
      search_products: tool({
        description: "Swiggy Instamart: search groceries such as fruit, curd, eggs, oats or healthy snacks for the hostel room.",
        inputSchema: z.object({ query: z.string(), max_price: z.number().optional() }),
        execute: async (a) => mcp.searchProducts(a),
      }),
    },
    output: Output.object({ schema: Picks }),
  });
  return { output, trace: mcp.trace };
}

export async function planMeal(input: PlanInput): Promise<PlanResult> {
  if (aiConfigured()) {
    try {
      const { output, trace } = await aiPick(input);
      // Never trust the model on prices or rules: re-check every pick against the catalogue.
      const seen = new Set<string>();
      const valid = output.picks
        .map((p) => ({ m: findItem(p.id), why: p.why }))
        .filter((p): p is { m: Meal; why: string } => !!p.m && !seen.has(p.m.id) && !!seen.add(p.m.id))
        .filter(({ m }) => total(m) <= input.budget && (!input.veg || m.veg))
        .map(({ m, why }) => toSuggestion(m, why));
      if (valid.length) {
        const fill = rulesPick(input, seen, 3 - valid.length);
        return { suggestions: [...valid, ...fill], note: output.note, trace, engine: "ai" };
      }
    } catch (e) {
      console.warn("AI planner unavailable, using rules:", (e as Error).message);
    }
  }
  const mcp = createMcpSession();
  mcp.searchMenu({ query: input.request, veg_only: input.veg, max_price: input.budget });
  if (/stock|grocer|room|fruit|exam|instamart/i.test(input.request)) mcp.searchProducts({ query: input.request, max_price: input.budget });
  const suggestions = rulesPick(input);
  return {
    suggestions,
    note: suggestions.length ? "Picked to keep you full and on budget." : "Nothing fits this budget. Try raising it a little.",
    trace: mcp.trace, engine: "rules",
  };
}
