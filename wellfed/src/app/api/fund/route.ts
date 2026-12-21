import { z } from "zod";
import { auth, rpc, fail } from "@/lib/api";

const Body = z.object({
  family_id: z.uuid(),
  kind: z.enum(["allowance", "topup", "treat"]),
  amount: z.number().int().min(50).max(30000),
  note: z.string().trim().max(160).optional(),
});

// Parent adds money (simulated UPI). Production: credit only after the gateway webhook confirms.
export async function POST(req: Request) {
  const { client, error } = await auth();
  if (error) return error;
  const parsed = Body.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return fail("Amount must be between ₹50 and ₹30,000.");
  const b = parsed.data;
  const r = await rpc(client, "fund", { p_family: b.family_id, p_kind: b.kind, p_amount: b.amount, p_note: b.note ?? null });
  return r.error ?? Response.json(r.data);
}
