import { db, dbError } from "@/lib/supabase";
import { getOrganizerToken } from "@/lib/organizer";

export async function GET(_req: Request, ctx: RouteContext<"/api/pools/[slug]">) {
  const { slug } = await ctx.params;
  const { data, error } = await db().rpc("get_pool", { p_slug: slug });
  if (error) return Response.json({ error: dbError(error.message) }, { status: 400 });
  if (!data) return Response.json({ error: "This pool doesn't exist." }, { status: 404 });
  // UI hint only; every privileged action is re-checked in the database.
  const is_organizer = Boolean(await getOrganizerToken(slug));
  return Response.json({ ...data, is_organizer }, { headers: { "Cache-Control": "no-store" } });
}
