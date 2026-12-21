import { z } from "zod";
import { auth, rpc, fail } from "@/lib/api";
import { weeklyNote } from "@/lib/digest";
import { daysLeftInMonth } from "@/lib/money";

type ParentFamily = {
  id: string; monthly_allowance: number | null; student: { full_name: string }; week_meals: number | null; week_mess: number | null;
  week_healthy_pct: number | null; streak: number | null; balance: number | null; month_funded: number | null;
};

// The parent's weekly note, written from shared aggregates only.
export async function POST(req: Request) {
  const { client, error } = await auth();
  if (error) return error;
  const parsed = z.object({ family_id: z.uuid() }).safeParse(await req.json().catch(() => null));
  if (!parsed.success) return fail("Invalid request.");
  const me = await rpc<{ profile: { full_name: string; role: string }; families?: ParentFamily[] }>(client, "me");
  if (me.error) return me.error;
  const f = me.data?.families?.find((x) => x.id === parsed.data.family_id);
  if (!f) return fail("Not your family.", 403);
  return Response.json(await weeklyNote({
    student: f.student.full_name.split(" ")[0], parent: me.data!.profile.full_name, meals: f.week_meals, mess: f.week_mess,
    healthyPct: f.week_healthy_pct, streak: f.streak, balance: f.balance, daysLeft: daysLeftInMonth(), allowance: f.monthly_allowance, funded: f.month_funded ?? 0,
  }));
}
