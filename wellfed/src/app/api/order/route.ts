import { z } from "zod";
import { auth, rpc, fail } from "@/lib/api";
import { readTicket, signSpend } from "@/lib/sign";
import { findItem, healthyItem, placeOrder } from "@/lib/swiggy-mcp";
import { priceFees } from "@/lib/fees";

type LiveTicket = { uid: string; kind: string; name: string; vendor: string; server: "food" | "instamart"; price: number; fee: number; healthy: boolean; kcal: number; protein: number; eta: number };

// Order one item with the allowance. Price and "healthy" always come from the server:
// the demo catalogue, or a signed ticket made when the live Swiggy price was fetched.
// The database re-verifies the signature and the balance.
// Test mode: nothing is sent to Swiggy's cart or order tools. (Live version: reserve
// the amount, call update_food_cart + place_food_order, release if Swiggy rejects.)
export async function POST(req: Request) {
  const { client, user, error } = await auth();
  if (error) return error;
  const parsed = z.union([z.object({ ticket: z.string().max(4000) }), z.object({ item_id: z.string().max(40), expect: z.number().int().positive().optional() })])
    .safeParse(await req.json().catch(() => null));
  if (!parsed.success) return fail("That item isn't available any more.");

  if ("ticket" in parsed.data) {
    const t = readTicket<LiveTicket>(parsed.data.ticket);
    if (!t || t.uid !== user.id || t.kind !== "swiggy") return fail("That price has expired. Refresh the picks and try again.");
    const amount = t.price + t.fee;
    const ref = `SW-TEST-${Math.random().toString(36).slice(2, 7).toUpperCase()}`;
    const details = { title: t.name, vendor: t.vendor, server: t.server, order_ref: ref, kcal: t.kcal || null, protein: t.protein || null, eta: t.eta || null, source: "swiggy-live", test_mode: true };
    const r = await rpc<{ balance: number; bonus: number; streak: number }>(client, "record_signed",
      signSpend({ uid: user.id, kind: "meal", amount, healthy: t.healthy, details }));
    if (r.error) return r.error;
    return Response.json({ ...r.data, order_ref: ref, eta: t.eta, amount, healthy: t.healthy, test: true, trace: [] });
  }

  const item = findItem(parsed.data.item_id);
  if (!item) return fail("That item isn't available any more.");
  const amount = priceFees(item.server, item.price).total;
  // Fees can change between showing the pick and paying (the late-night fee starts at 11 pm).
  if (parsed.data.expect && parsed.data.expect !== amount) return fail(`The price is now ₹${amount} with fees. Check it and order again.`);
  const order = placeOrder(item);
  const details = { title: item.name, vendor: item.vendor, server: item.server, order_ref: order.ref, kcal: item.kcal, protein: item.protein, eta: item.eta };
  const r = await rpc<{ balance: number; bonus: number; streak: number }>(client, "record_signed",
    signSpend({ uid: user.id, kind: "meal", amount, healthy: healthyItem(item), details }));
  if (r.error) return r.error;
  return Response.json({ ...r.data, order_ref: order.ref, eta: order.eta, amount, healthy: healthyItem(item), trace: order.trace });
}
