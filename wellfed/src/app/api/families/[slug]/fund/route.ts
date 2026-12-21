import { z } from "zod";
import { db, dbError } from "@/lib/supabase";
import { getToken, fail } from "@/lib/session";

const Body = z.object({
  kind: z.enum(["allowance", "topup", "treat"]),
  amount: z.number().int().min(50).max(30000),
  note: z.string().trim().max(120).optional(),
});

// Parent adds money. The payment is simulated (DEMO-UPI ref); production would
// credit the ledger only after a UPI gateway confirms the payment.
export async function POST(req: Request, ctx: RouteContext<"/api/families/[slug]/fund">) {
  const { slug } = await ctx.params;
  const token = await getToken("parent", slug);
  if (!token) return fail("Only the parent can add money.", 403);
  const parsed = Body.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return fail("Amount must be between ₹50 and ₹30,000.");
  const b = parsed.data;
  const { data, error } = await db().rpc("fund", { p_slug: slug, p_token: token, p_kind: b.kind, p_amount: b.amount, p_note: b.note ?? null });
  if (error) return fail(dbError(error.message));
  return Response.json(data);
}
