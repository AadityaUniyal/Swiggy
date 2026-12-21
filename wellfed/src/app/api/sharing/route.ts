import { z } from "zod";
import { auth, rpc, fail } from "@/lib/api";

export async function POST(req: Request) {
  const { client, error } = await auth();
  if (error) return error;
  const parsed = z.object({ meals: z.boolean(), healthy: z.boolean(), balance: z.boolean() }).safeParse(await req.json().catch(() => null));
  if (!parsed.success) return fail("Invalid settings.");
  const s = parsed.data;
  const r = await rpc(client, "update_sharing", { p_meals: s.meals, p_healthy: s.healthy, p_balance: s.balance });
  return r.error ?? Response.json({ ok: true });
}
