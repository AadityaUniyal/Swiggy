import { z } from "zod";
import { auth, rpc, fail } from "@/lib/api";

// Student asks their parent for a top-up.
export async function POST(req: Request) {
  const { client, error } = await auth();
  if (error) return error;
  const parsed = z.object({ amount: z.number().int().min(50).max(5000), reason: z.string().trim().min(1).max(120) })
    .safeParse(await req.json().catch(() => null));
  if (!parsed.success) return fail("Ask for ₹50 to ₹5,000 and add a short reason.");
  const r = await rpc(client, "request_topup", { p_amount: parsed.data.amount, p_reason: parsed.data.reason });
  return r.error ?? Response.json({ ok: true });
}
