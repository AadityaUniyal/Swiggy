import { z } from "zod";
import { db, dbError } from "@/lib/supabase";
import { getToken, fail } from "@/lib/session";

const Body = z.object({ meals: z.boolean(), healthy: z.boolean(), balance: z.boolean() });

// Student decides what the parent's weekly check-in shows.
export async function POST(req: Request, ctx: RouteContext<"/api/families/[slug]/sharing">) {
  const { slug } = await ctx.params;
  const token = await getToken("student", slug);
  if (!token) return fail("Only the student can change sharing.", 403);
  const parsed = Body.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return fail("Invalid settings.");
  const s = parsed.data;
  const { error } = await db().rpc("update_sharing", { p_slug: slug, p_token: token, p_meals: s.meals, p_healthy: s.healthy, p_balance: s.balance });
  if (error) return fail(dbError(error.message));
  return Response.json({ ok: true });
}
