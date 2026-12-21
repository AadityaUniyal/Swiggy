import { z } from "zod";
import { db, dbError } from "@/lib/supabase";
import { setToken, fail } from "@/lib/session";

const Body = z.object({ code: z.string().trim().min(4).max(16), parent_name: z.string().trim().min(1).max(40) });

// Parent redeems the one-time invite code from the student.
export async function POST(req: Request, ctx: RouteContext<"/api/families/[slug]/join">) {
  const { slug } = await ctx.params;
  const parsed = Body.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return fail("Enter your name and the invite code.");
  const { data, error } = await db().rpc("claim_parent", {
    p_slug: slug, p_invite: parsed.data.code, p_parent_name: parsed.data.parent_name,
  });
  if (error) return fail(dbError(error.message));
  await setToken("parent", slug, data.parent_token);
  return Response.json({ ok: true });
}
