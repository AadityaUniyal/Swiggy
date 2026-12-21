import { z } from "zod";
import { auth, rpc, fail } from "@/lib/api";
import { signSpend } from "@/lib/sign";
import { DELIVERY_FEE, findItem, healthyItem, placeOrder } from "@/lib/swiggy-mcp";

// Order one item with the allowance. Price and "healthy" come from the catalogue
// on the server; the database re-verifies the signature and the balance.
// (Live version: reserve the amount, call place_food_order, release if Swiggy rejects.)
export async function POST(req: Request) {
  const { client, user, error } = await auth();
  if (error) return error;
  const parsed = z.object({ item_id: z.string().max(40) }).safeParse(await req.json().catch(() => null));
  const item = parsed.success ? findItem(parsed.data.item_id) : null;
  if (!item) return fail("That item isn't available any more.");

  const amount = item.price + DELIVERY_FEE[item.server];
  const order = placeOrder(item);
  const details = { title: item.name, vendor: item.vendor, server: item.server, order_ref: order.ref, kcal: item.kcal, protein: item.protein, eta: item.eta };
  const r = await rpc<{ balance: number; bonus: number; streak: number }>(client, "record_signed",
    signSpend({ uid: user.id, kind: "meal", amount, healthy: healthyItem(item), details }));
  if (r.error) return r.error;
  return Response.json({ ...r.data, order_ref: order.ref, eta: order.eta, amount, healthy: healthyItem(item), trace: order.trace });
}
