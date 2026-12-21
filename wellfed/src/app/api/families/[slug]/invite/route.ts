import { db, dbError } from "@/lib/supabase";
import { getToken, fail } from "@/lib/session";

// Student makes a fresh parent invite code (the old one stops working).
export async function POST(_req: Request, ctx: RouteContext<"/api/families/[slug]/invite">) {
  const { slug } = await ctx.params;
  const token = await getToken("student", slug);
  if (!token) return fail("Only the student can invite a parent.", 403);
  const { data, error } = await db().rpc("new_invite", { p_slug: slug, p_token: token });
  if (error) return fail(dbError(error.message));
  return Response.json({ invite_code: data });
}
