import { createClient } from "@supabase/supabase-js";

// Public preview for the invite page: first name, college, suggested amount. Nothing else.
export async function GET(_req: Request, ctx: RouteContext<"/api/invite/[code]">) {
  const { code } = await ctx.params;
  const anon = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!, { auth: { persistSession: false } });
  const { data } = await anon.rpc("invite_preview", { p_code: code.slice(0, 16) });
  return data ? Response.json(data) : Response.json({ error: "This invite is invalid or has expired." }, { status: 404 });
}
