import { db, dbError } from "@/lib/supabase";
import { getOrganizerToken } from "@/lib/organizer";
import { placeOrderRef } from "@/lib/swiggy-mcp";
import type { Plan } from "@/lib/planner";

export async function POST(_req: Request, ctx: RouteContext<"/api/pools/[slug]/confirm">) {
  const { slug } = await ctx.params;
  const token = await getOrganizerToken(slug);
  if (!token) return Response.json({ error: "Only the organiser can place orders." }, { status: 403 });

  const supa = db();
  const { data: pool, error } = await supa.rpc("get_pool", { p_slug: slug });
  if (error || !pool) return Response.json({ error: dbError(error?.message ?? "pool_not_found") }, { status: 400 });
  const plan = pool.plan as Plan | null;
  if (!plan) return Response.json({ error: "Create a plan first." }, { status: 400 });
  // Never spend money that isn't in the pool.
  if (plan.total > pool.collected) {
    return Response.json({ error: `The pool has ₹${pool.collected}; this plan needs ₹${plan.total}. Wait for more friends to chip in or re-plan.` }, { status: 400 });
  }

  // Simulated placement, one order per Swiggy server (real: place_food_order, checkout, book_table, place_event_order).
  const orders = plan.sections.map((s) => {
    const { ref } = placeOrderRef(s.server);
    const when = Date.parse(s.when);
    return { server: s.server, title: s.title, amount: s.subtotal, scheduled_for: Number.isNaN(when) ? "" : new Date(when).toISOString(), external_ref: ref };
  });
  const { error: placeErr } = await supa.rpc("place_orders", { p_slug: slug, p_token: token, p_orders: orders });
  if (placeErr) return Response.json({ error: dbError(placeErr.message) }, { status: 400 });
  return Response.json({ ok: true });
}
