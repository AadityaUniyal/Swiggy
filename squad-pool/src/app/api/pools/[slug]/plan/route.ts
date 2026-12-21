import { db, dbError } from "@/lib/supabase";
import { getOrganizerToken } from "@/lib/organizer";
import { makePlan } from "@/lib/planner";

export const maxDuration = 60;

export async function POST(_req: Request, ctx: RouteContext<"/api/pools/[slug]/plan">) {
  const { slug } = await ctx.params;
  const token = await getOrganizerToken(slug);
  if (!token) return Response.json({ error: "Only the organiser can plan." }, { status: 403 });

  const supa = db();
  const { data: pool, error } = await supa.rpc("get_pool", { p_slug: slug });
  if (error || !pool) return Response.json({ error: dbError(error?.message ?? "pool_not_found") }, { status: 400 });
  if (pool.status === "ordered") return Response.json({ error: "Orders are already placed." }, { status: 400 });

  // Plan against the pool's target (or more, if friends over-contributed).
  // Ordering is separately blocked until the collected money covers the plan.
  const budget = Math.max(pool.collected, pool.per_person * pool.expected_members);
  const { plan, trace } = await makePlan(pool, budget);

  const { error: saveErr } = await supa.rpc("save_plan", { p_slug: slug, p_token: token, p_plan: plan, p_trace: trace });
  if (saveErr) return Response.json({ error: dbError(saveErr.message) }, { status: 400 });
  return Response.json({ plan, trace });
}
