import "server-only";
import { generateText, Output, tool, isStepCount } from "ai";
import { z } from "zod";
import { createMcpSession, priceOf, type McpSession, type ServerName, type TraceEntry } from "./swiggy-mcp";

export type PoolInput = {
  occasion: string;
  honoree: string;
  event_at: string;
  expected_members: number;
  per_person: number;
  brief: string;
  city: string;
};

export type PlanItem = { id: string; name: string; vendor: string; qty: number; unit_price: number; line_total: number };
export type PlanSection = { server: ServerName; title: string; when: string; items: PlanItem[]; subtotal: number; note?: string };
export type Plan = {
  source: "ai" | "rules";
  summary: string;
  budget: number;
  total: number;
  left_over: number;
  per_head: number;
  sections: PlanSection[];
  warnings: string[];
};

const Selection = z.object({
  summary: z.string().describe("2-3 friendly sentences for the group explaining the plan"),
  items: z.array(z.object({ id: z.string(), qty: z.number().int().min(1).max(20) })).describe("Food and Instamart item ids from tool results"),
  dineout: z.object({ restaurant_id: z.string(), slot: z.string() }).nullable().describe("Optional table booking for the next day"),
  event: z.object({ event_id: z.string(), tickets: z.number().int().min(1).max(40) }).nullable(),
});
type Selection = z.infer<typeof Selection>;

// ---------- shared: turn a selection into a priced, validated plan ----------

function buildPlan(pool: PoolInput, budget: number, sel: Selection, source: Plan["source"], warnings: string[] = []): Plan {
  const eventAt = new Date(pool.event_at);
  const delivery = new Date(eventAt.getTime() - 10 * 60 * 1000).toISOString();
  const food: PlanItem[] = [];
  const mart: PlanItem[] = [];

  for (const s of sel.items) {
    const { item } = priceOf(s.id);
    if (!item) { warnings.push(`Ignored unknown item ${s.id}`); continue; }
    const line = { id: item.id, name: item.name, vendor: item.vendor, qty: s.qty, unit_price: item.price, line_total: item.price * s.qty };
    (item.id.startsWith("im-") ? mart : food).push(line);
  }

  const sections: PlanSection[] = [];
  const sum = (xs: PlanItem[]) => xs.reduce((a, x) => a + x.line_total, 0);
  if (mart.length) sections.push({ server: "instamart", title: "Cake & party kit", when: delivery, items: mart, subtotal: sum(mart), note: "Arrives 10 min before the surprise" });
  if (food.length) sections.push({ server: "food", title: "Party food", when: eventAt.toISOString(), items: food, subtotal: sum(food) });

  if (sel.event) {
    const ev = priceOf(sel.event.event_id).event;
    if (ev) {
      const it = { id: ev.id, name: `${ev.name} · ${ev.when}`, vendor: "Swiggy Scenes", qty: sel.event.tickets, unit_price: ev.price, line_total: ev.price * sel.event.tickets };
      sections.push({ server: "scenes", title: "Weekend plan", when: ev.when, items: [it], subtotal: it.line_total });
    }
  }

  if (sel.dineout) {
    const r = priceOf(sel.dineout.restaurant_id).dineout;
    if (r) {
      const next = new Date(eventAt.getTime() + 24 * 3600 * 1000);
      sections.push({
        server: "dineout", title: "Celebration dinner", when: `${next.toDateString()}, ${sel.dineout.slot}`,
        items: [{ id: r.id, name: `Table for ${pool.expected_members} at ${r.name}`, vendor: "Swiggy Dineout", qty: 1, unit_price: 0, line_total: 0 }],
        subtotal: 0, note: `Free booking · ${r.deal} · about ₹${Math.round(r.costForTwo / 2)} per person, paid at the table`,
      });
    }
  }

  const total = sections.reduce((a, s) => a + s.subtotal, 0);
  return {
    source, summary: sel.summary, budget, total, left_over: budget - total,
    per_head: Math.ceil(total / Math.max(1, pool.expected_members)), sections, warnings,
  };
}

// ---------- rule-based planner (always available) ----------

function rulesSelection(pool: PoolInput, budget: number, mcp: McpSession): Selection {
  const b = pool.brief.toLowerCase();
  const n = pool.expected_members;
  const veg = /\b(pure veg|veg only|vegetarian|all veg)\b/.test(b);
  const flavor = /red velvet/.test(b) ? "red velvet" : /butterscotch/.test(b) ? "butterscotch" : "chocolate";
  const items: Selection["items"] = [];
  let left = budget;
  const take = (id: string, qty: number, price: number) => { items.push({ id, qty }); left -= qty * price; };

  // 1. Cake (≤ ~35% of budget): the requested flavour first, sized so most of the group gets a slice.
  const allCakes = mcp.searchProducts({ query: `${flavor} cake` }).filter((c) => c.tags.includes("cake"));
  const flavourCakes = allCakes.filter((c) => c.tags.includes(flavor));
  const slicesNeeded = Math.ceil(n * 0.6);
  const pickCake = (list: typeof allCakes) =>
    list.filter((c) => c.price <= budget * 0.35 && (c.serves ?? 0) >= slicesNeeded).sort((a, z) => a.price - z.price)[0] ??
    list.filter((c) => c.price <= budget * 0.35).sort((a, z) => (z.serves ?? 0) - (a.serves ?? 0))[0];
  // Birthdays always get a cake: fall back to the cheapest one within ~half the pool.
  const cheapest = pool.occasion === "birthday"
    ? [...flavourCakes, ...allCakes].filter((c) => c.price <= budget * 0.55).sort((a, z) => a.price - z.price)[0]
    : undefined;
  const cake = pickCake(flavourCakes) ?? pickCake(allCakes) ?? cheapest;
  if (cake) take(cake.id, n > 12 && cake.price * 2 <= budget * 0.35 ? 2 : 1, cake.price);
  const extras = mcp.searchProducts({ query: "candles decor drinks" });
  const candles = extras.find((x) => x.tags.includes("candles"));
  if (candles && candles.price <= left) take(candles.id, 1, candles.price);

  // 2. Food: follow the brief's cue. Sharing items are sized at party portions (~¾ of the group).
  const cue = ["pizza", "momos", "biryani", "burger"].find((c) => b.includes(c)) ?? "pizza";
  const options = mcp.searchMenu({ query: cue, veg_only: veg }).concat(mcp.searchMenu({ query: "snack", veg_only: veg }));
  const drinks = extras.find((x) => x.tags.includes("drinks"));
  const reserve = drinks ? drinks.price : 0;
  for (const f of options) {
    const serves = f.serves ?? 1;
    const q = serves > 1 ? Math.max(1, Math.ceil((n * 0.75) / serves)) : n;
    if (q * f.price <= left - reserve) { take(f.id, q, f.price); break; }
  }

  // 3. Drinks and decor with whatever is left.
  if (drinks) {
    const q = Math.min(Math.ceil(n / (drinks.serves ?? 6)), Math.floor(left / drinks.price));
    if (q > 0) take(drinks.id, q, drinks.price);
  }
  const decor = extras.find((x) => x.tags.includes("decor"));
  if (pool.occasion === "birthday" && decor && decor.price <= left) take(decor.id, 1, decor.price);

  // Dineout next day if the brief asks for a dinner or outing.
  let dineout: Selection["dineout"] = null;
  if (/dinner|dine|outing|restaurant|tomorrow|treat/.test(b)) {
    const r = mcp.searchDineout({ max_cost_for_two: Math.max(500, pool.per_person * 4) })[0];
    if (r) { mcp.getSlots({ restaurant_id: r.id, party_size: n }); dineout = { restaurant_id: r.id, slot: "8:00 PM" }; }
  }

  // Scenes if they mention an event and the pool can cover tickets.
  let event: Selection["event"] = null;
  if (/comedy|music|concert|event|show|gig/.test(b)) {
    const ev = mcp.discoverEvents({ query: b })[0];
    if (ev && ev.price * n <= left) event = { event_id: ev.id, tickets: n };
  }

  // Describe only what actually made it into the plan.
  const names = (ids: string[]) => ids.map((id) => priceOf(id).item?.name).filter(Boolean) as string[];
  const mart = names(items.filter((i) => i.id.startsWith("im-")).map((i) => i.id));
  const food = names(items.filter((i) => i.id.startsWith("f-")).map((i) => i.id));
  const parts = [
    mart.length ? `${mart.join(", ")} from Instamart, arriving 10 minutes before the surprise` : "",
    food.length ? `${food.join(" and ")} for ${n} at the party` : "",
    dineout ? "a table for everyone the next evening" : "",
    event ? `${n} tickets for ${priceOf(event.event_id).event?.name}` : "",
  ].filter(Boolean);
  const summary = parts.length
    ? `The plan: ${parts.join("; ")}. It stays inside the pool, so nobody pays extra.`
    : "The pool is too small for this group yet. Ask more friends to chip in, then re-plan.";
  return { summary, items, dineout, event };
}

// ---------- AI planner (Vercel AI Gateway) ----------

function aiAvailable() {
  return Boolean(process.env.AI_GATEWAY_API_KEY || process.env.VERCEL_OIDC_TOKEN);
}

async function aiSelection(pool: PoolInput, budget: number, mcp: McpSession): Promise<Selection> {
  const { output } = await generateText({
    model: process.env.AI_MODEL || "anthropic/claude-sonnet-5.5",
    abortSignal: AbortSignal.timeout(45_000),
    stopWhen: isStepCount(10),
    tools: {
      search_menu: tool({
        description: "Swiggy Food MCP: search dishes from delivery restaurants. Returns ids, prices and how many people each serves.",
        inputSchema: z.object({ query: z.string(), veg_only: z.boolean().default(false) }),
        execute: async (a) => mcp.searchMenu(a),
      }),
      search_products: tool({
        description: "Swiggy Instamart MCP: search cakes, decorations, candles, drinks and snacks.",
        inputSchema: z.object({ query: z.string() }),
        execute: async (a) => mcp.searchProducts(a),
      }),
      search_restaurants_dineout: tool({
        description: "Swiggy Dineout MCP: find restaurants for a table booking, filtered by cost for two.",
        inputSchema: z.object({ max_cost_for_two: z.number() }),
        execute: async (a) => mcp.searchDineout(a),
      }),
      get_available_slots: tool({
        description: "Swiggy Dineout MCP: available booking slots for a restaurant and party size.",
        inputSchema: z.object({ restaurant_id: z.string(), party_size: z.number() }),
        execute: async (a) => mcp.getSlots(a),
      }),
      discover_events: tool({
        description: "Swiggy Scenes MCP: find local events (comedy, music).",
        inputSchema: z.object({ query: z.string() }),
        execute: async (a) => mcp.discoverEvents(a),
      }),
    },
    output: Output.object({ schema: Selection }),
    system: [
      "You plan college celebrations paid from a shared pool of money that friends chipped into.",
      "Use the tools to find real item ids. Only select ids returned by tools.",
      "Hard rules: the sum of price × qty for items and event tickets must be at most the budget.",
      "Size quantities to the group (use 'serves'). Always include a cake and candles for birthdays.",
      "Respect dietary cues in the brief. Add a Dineout table only if the brief asks for dinner or an outing.",
      "Prefer leaving a little money unspent over exceeding the budget.",
    ].join(" "),
    prompt: JSON.stringify({ ...pool, budget_inr: budget }),
  });
  return output;
}

export async function makePlan(pool: PoolInput, budget: number): Promise<{ plan: Plan; trace: TraceEntry[] }> {
  const mcp = createMcpSession();
  if (aiAvailable()) {
    try {
      const sel = await aiSelection(pool, budget, mcp);
      const plan = buildPlan(pool, budget, sel, "ai");
      if (plan.total <= budget && plan.sections.length > 0) return { plan, trace: mcp.trace };
      const fallback = createMcpSession();
      const p = buildPlan(pool, budget, rulesSelection(pool, budget, fallback), "rules", [`AI plan was over budget (₹${plan.total}); used the rule-based plan instead.`]);
      return { plan: p, trace: [...mcp.trace, ...fallback.trace] };
    } catch (e) {
      console.error("AI planner failed, falling back to rules", e);
      const fallback = createMcpSession();
      const p = buildPlan(pool, budget, rulesSelection(pool, budget, fallback), "rules", ["AI planner unavailable; used the rule-based plan."]);
      return { plan: p, trace: [...mcp.trace, ...fallback.trace] };
    }
  }
  return { plan: buildPlan(pool, budget, rulesSelection(pool, budget, mcp), "rules"), trace: mcp.trace };
}
