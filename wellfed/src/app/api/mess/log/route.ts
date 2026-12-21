import { z } from "zod";
import { auth, rpc, fail } from "@/lib/api";
import { readTicket, signSpend } from "@/lib/sign";

type Ticket = { uid: string; healthy: boolean; score: number; items: string[] };

// Student ate at the mess: counts as a meal (₹0 from the allowance) and keeps the streak going.
export async function POST(req: Request) {
  const { client, user, error } = await auth();
  if (error) return error;
  const parsed = z.object({ ticket: z.string().max(4000).optional(), quick: z.boolean().optional() }).safeParse(await req.json().catch(() => null));
  if (!parsed.success) return fail("Invalid request.");
  let details: Record<string, unknown> = { title: "Mess meal" };
  let healthy: boolean | null = null; // quick log: unknown, so it neither helps nor breaks the streak
  if (parsed.data.ticket) {
    const t = readTicket<Ticket>(parsed.data.ticket);
    if (!t || t.uid !== user.id) return fail("That check has expired. Check the menu again.");
    healthy = t.healthy;
    details = { title: t.items.length ? `Mess: ${t.items.slice(0, 3).join(", ")}` : "Mess meal", score: t.score };
  }
  const r = await rpc<{ balance: number; bonus: number; streak: number }>(client, "record_signed",
    signSpend({ uid: user.id, kind: "mess", amount: 0, healthy, details }));
  return r.error ?? Response.json(r.data);
}
