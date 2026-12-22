import { z } from "zod";
import { auth, rpc, fail } from "@/lib/api";
import { readTicket, signSpend } from "@/lib/sign";
import { findItem, healthyItem, placeOrder } from "@/lib/swiggy-mcp";
import { priceFees } from "@/lib/fees";
import type { Pool } from "@/lib/types";

type LiveTicket = { uid: string; kind: string; name: string; vendor: string; server: "food" | "instamart"; price: number; fee: number; healthy: boolean; kcal: number; protein: number; eta: number };
type Spent = { balance: number; bonus: number; streak: number };

// join: ride along in a hostel-mate's run (cheaper delivery). open: start a run others can join.
const pool = z.union([z.literal("open"), z.object({ join: z.string().uuid() })]).optional();
const expect = z.number().int().positive().optional();
const Body = z.union([
  z.object({ ticket: z.string().max(4000), pool, expect }),
  z.object({ item_id: z.string().max(40), pool, expect }),
]);

// Order one item with the allowance. Price and "healthy" always come from the server:
// the demo catalogue, or a signed ticket made when the live Swiggy price was fetched.
// The database re-verifies the signature and the balance.
// Test mode: nothing is sent to Swiggy's cart or order tools. (Live version: reserve
// the amount, call update_food_cart + place_food_order, release if Swiggy rejects.)
export async function POST(req: Request) {
  const { client, user, error } = await auth();
  if (error) return error;
  const parsed = Body.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return fail("That item isn't available any more.");
  const body = parsed.data;

  let item: { name: string; vendor: string; server: "food" | "instamart"; price: number; fee: number; healthy: boolean; kcal: number | null; protein: number | null; eta: number; source?: string };
  let ref: string, trace: unknown[] = [];
  if ("ticket" in body) {
    const t = readTicket<LiveTicket>(body.ticket);
    if (!t || t.uid !== user.id || t.kind !== "swiggy") return fail("That price has expired. Refresh the picks and try again.");
    item = { ...t, kcal: t.kcal || null, protein: t.protein || null, source: "swiggy-live" };
    ref = `SW-TEST-${Math.random().toString(36).slice(2, 7).toUpperCase()}`;
  } else {
    const m = findItem(body.item_id);
    if (!m) return fail("That item isn't available any more.");
    const order = placeOrder(m);
    item = { name: m.name, vendor: m.vendor, server: m.server, price: m.price, fee: priceFees(m.server, m.price).fee, healthy: healthyItem(m), kcal: m.kcal, protein: m.protein, eta: order.eta };
    ref = order.ref; trace = order.trace;
  }

  // Joining a run is checked (and saved) before paying, so the cheaper price is never charged without it.
  let joined: Pool | null = null;
  if (body.pool && body.pool !== "open") {
    const j = await rpc<Pool>(client, "pool_join", { p_pool: body.pool.join, p_vendor: item.vendor });
    if (j.error) return j.error;
    joined = j.data;
  }
  const amount = item.price + (joined ? priceFees(item.server, item.price, new Date(), { pooled: true }).fee : item.fee);
  const undo = () => (joined ? rpc(client, "pool_leave", { p_pool: joined.id }) : null);
  // Fees can change between showing the pick and paying (the late-night fee starts at 11 pm).
  if (body.expect && body.expect !== amount) {
    await undo();
    return fail(`The price is now ₹${amount} with fees. Check it and order again.`);
  }

  const details = {
    title: item.name, vendor: item.vendor, server: item.server, order_ref: ref, kcal: item.kcal, protein: item.protein, eta: item.eta || null,
    ...(item.source ? { source: item.source, test_mode: true } : {}), ...(joined ? { pool: "joined" } : body.pool === "open" ? { pool: "opened" } : {}),
  };
  const r = await rpc<Spent>(client, "record_signed", signSpend({ uid: user.id, kind: "meal", amount, healthy: item.healthy, details }));
  if (r.error) { await undo(); return r.error; }

  // Opening a run happens after paying; if it fails the order still stands.
  let opened: Pool | null = null;
  if (body.pool === "open") opened = (await rpc<Pool>(client, "pool_open", { p_vendor: item.vendor, p_server: item.server })).data;

  return Response.json({ ...r.data, order_ref: ref, eta: item.eta, amount, healthy: item.healthy, test: "ticket" in body || undefined, trace, pool: joined ?? opened });
}
