import { z } from "zod";
import { auth, rpc, fail } from "@/lib/api";
import { weeklyNote } from "@/lib/digest";
import { daysLeftInMonth, weekRange } from "@/lib/money";
import type { ParentFamily } from "@/lib/types";

// The parent's weekly note, written from what the student shares about last week.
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
    student: f.student.full_name.split(" ")[0], parent: me.data!.profile.full_name, week: weekRange(f.week.start, f.week.end),
    meals: f.week.meals, mess: f.week.mess, healthy: f.week.healthy, money: f.money_status, balance: f.balance,
    daysLeft: daysLeftInMonth(), funded: f.month_funded,
  }));
}
