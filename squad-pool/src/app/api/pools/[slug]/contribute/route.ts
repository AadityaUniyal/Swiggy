import { z } from "zod";
import { db, dbError } from "@/lib/supabase";

const Body = z.object({ name: z.string().trim().min(1).max(40), amount: z.number().int().min(10).max(5000) });

export async function POST(req: Request, ctx: RouteContext<"/api/pools/[slug]/contribute">) {
  const { slug } = await ctx.params;
  const parsed = Body.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return Response.json({ error: "Enter your name and an amount between ₹10 and ₹5,000." }, { status: 400 });
  // Prototype: payment is simulated. Production would create a UPI collect
  // request with a payment gateway and insert the contribution from its webhook.
  const { data, error } = await db().rpc("add_contribution", { p_slug: slug, p_name: parsed.data.name, p_amount: parsed.data.amount });
  if (error) return Response.json({ error: dbError(error.message) }, { status: 400 });
  return Response.json(data);
}
