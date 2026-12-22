import { z } from "zod";
import { auth, rpc, fail } from "@/lib/api";

// Student asks their parent for a top-up. A reason is optional: nobody should have to justify every rupee.
export async function POST(req: Request) {
  const { client, error } = await auth();
  if (error) return error;
  const parsed = z.object({ amount: z.number().int().min(50).max(5000), reason: z.string().trim().max(120).optional() })
    .safeParse(await req.json().catch(() => null));
  if (!parsed.success) return fail("Ask for ₹50 to ₹5,000.");
  const r = await rpc(client, "request_topup", { p_amount: parsed.data.amount, p_reason: parsed.data.reason || null });
  return r.error ?? Response.json({ ok: true });
}
