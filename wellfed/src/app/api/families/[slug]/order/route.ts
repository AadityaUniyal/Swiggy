import { z } from "zod";
import { db, dbError } from "@/lib/supabase";
import { getToken, fail } from "@/lib/session";
import { DELIVERY_FEE, findItem, healthyItem, placeOrder } from "@/lib/swiggy-mcp";

const Body = z.object({ item_id: z.string().max(40) });

// Student orders one suggestion. Price and "healthy" come from the catalogue
// on the server, never from the browser. The database refuses the spend if
// the allowance can't cover it. (Live version: reserve the amount first, call
// place_food_order, and release the reservation if Swiggy rejects the order.)
export async function POST(req: Request, ctx: RouteContext<"/api/families/[slug]/order">) {
  const { slug } = await ctx.params;
  const token = await getToken("student", slug);
  if (!token) return fail("Only the student can order.", 403);
  const parsed = Body.safeParse(await req.json().catch(() => null));
  const item = parsed.success ? findItem(parsed.data.item_id) : null;
  if (!item) return fail("That item isn't available any more.");

  const amount = item.price + DELIVERY_FEE[item.server];
  const order = placeOrder(item);
  const details = { title: item.name, vendor: item.vendor, server: item.server, order_ref: order.ref, kcal: item.kcal, protein: item.protein };
  const { data, error } = await db().rpc("record_meal", { p_slug: slug, p_token: token, p_amount: amount, p_healthy: healthyItem(item), p_details: details });
  if (error) return fail(dbError(error.message));
  return Response.json({ ...data, order_ref: order.ref, eta: order.eta, amount, trace: order.trace });
}
