import { db, dbError } from "@/lib/supabase";
import { getToken, fail, type Role } from "@/lib/session";

// Returns the view for whoever is asking. The student sees everything; the
// parent gets only the aggregates the student shares (enforced in SQL).
// ?as=parent|student picks a role when one browser holds both (demo on one device).
export async function GET(req: Request, ctx: RouteContext<"/api/families/[slug]">) {
  const { slug } = await ctx.params;
  const want = new URL(req.url).searchParams.get("as") as Role | null;
  const tokens = { student: await getToken("student", slug), parent: await getToken("parent", slug) };
  const role: Role | null =
    want && tokens[want] ? want : tokens.student ? "student" : tokens.parent ? "parent" : null;
  if (!role) return fail("Open WellFed from the device you signed up on.", 403);
  const { data, error } = await db().rpc(role === "student" ? "student_view" : "parent_view", { p_slug: slug, p_token: tokens[role] });
  if (error) return fail(dbError(error.message), 403);
  return Response.json({ ...data, both_roles: !!(tokens.student && tokens.parent) }, { headers: { "Cache-Control": "no-store" } });
}
