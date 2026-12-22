import { z } from "zod";
import { auth, rpc, fail } from "@/lib/api";

// Parent sets the reward paid after every 5 healthy meals in a row (0 = off).
export async function POST(req: Request) {
  const { client, error } = await auth();
  if (error) return error;
  const parsed = z.object({ family_id: z.uuid(), amount: z.number().int().min(0).max(1000) }).safeParse(await req.json().catch(() => null));
  if (!parsed.success) return fail("Bonus must be ₹0 to ₹1,000.");
  const r = await rpc(client, "set_bonus", { p_family: parsed.data.family_id, p_amount: parsed.data.amount });
  return r.error ?? Response.json({ ok: true });
}
