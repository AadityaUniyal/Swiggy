import { z } from "zod";
import { auth, rpc, fail } from "@/lib/api";

// Parent approves (pays) or declines a top-up request.
export async function POST(req: Request, ctx: RouteContext<"/api/requests/[id]">) {
  const { id } = await ctx.params;
  const { client, error } = await auth();
  if (error) return error;
  const parsed = z.object({ approve: z.boolean() }).safeParse(await req.json().catch(() => null));
  if (!parsed.success || !z.uuid().safeParse(id).success) return fail("Invalid request.");
  const r = await rpc(client, "decide_request", { p_request: id, p_approve: parsed.data.approve });
  return r.error ?? Response.json(r.data);
}
