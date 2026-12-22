import { z } from "zod";
import { auth, rpc, fail } from "@/lib/api";
import { readTicket, signSpend } from "@/lib/sign";
import { findItem, placeOrder } from "@/lib/swiggy-mcp";
import { priceFees } from "@/lib/fees";

type Ticket = { uid: string; healthy: boolean; score: number; items: string[]; addon_id?: string };
type Result = { balance: number; bonus: number; streak: number };

// Student ate at the mess: counts as a meal (₹0 from the allowance) and keeps the streak going.
// With the suggested add-on, the add-on is charged as its own order but the pair
// counts as ONE meal, and a healthy one: fixing a light mess plate is the behaviour we reward.
export async function POST(req: Request) {
  const { client, user, error } = await auth();
  if (error) return error;
  const parsed = z.object({
    ticket: z.string().max(4000).optional(), quick: z.boolean().optional(), with_addon: z.boolean().optional(),
  }).safeParse(await req.json().catch(() => null));
  if (!parsed.success) return fail("Invalid request.");

  let details: Record<string, unknown> = { title: "Mess meal" };
  let healthy: boolean | null = null; // quick log: unknown, so it neither helps nor breaks the streak
  let eta: number | undefined;
  if (parsed.data.ticket) {
    const t = readTicket<Ticket>(parsed.data.ticket);
    if (!t || t.uid !== user.id) return fail("That check has expired. Check the menu again.");
    healthy = t.healthy;
    details = { title: t.items.length ? `Mess: ${t.items.slice(0, 3).join(", ")}` : "Mess meal", score: t.score };

    if (parsed.data.with_addon) {
      const item = t.addon_id ? findItem(t.addon_id) : null;
      if (!item) return fail("That add-on isn't available any more.");
      // Check the mess log will be accepted before charging the add-on, so it's never paid for alone.
      const ok = await rpc(client, "can_log_mess");
      if (ok.error) return ok.error;
      const order = placeOrder(item);
      eta = order.eta;
      // Charge the add-on first, so a low balance fails before anything is logged.
      const paid = await rpc<Result>(client, "record_signed", signSpend({
        uid: user.id, kind: "meal", amount: priceFees(item.server, item.price).total, healthy: null,
        details: { title: item.name, vendor: item.vendor, server: item.server, order_ref: order.ref, kcal: item.kcal, protein: item.protein, eta: order.eta, addon_to_mess: true },
      }));
      if (paid.error) return paid.error;
      healthy = true;
      details = { ...details, title: `${details.title} + ${item.name}`, addon: item.name };
    }
  }
  const r = await rpc<Result>(client, "record_signed", signSpend({ uid: user.id, kind: "mess", amount: 0, healthy, details }));
  return r.error ?? Response.json({ ...r.data, eta });
}
