import { headers } from "next/headers";
import { z } from "zod";
import { auth, rpc, fail } from "@/lib/api";
import { planLive } from "@/lib/live-plan";
import { planMeal } from "@/lib/planner";
import { clearLink, readLink, swiggyAvailable, SwiggyAuthError } from "@/lib/swiggy-live";

export const maxDuration = 60;

type Me = { profile: { role: string; veg: boolean; dislikes: string } | null };

// Meal ideas for the signed-in student. Read-only: nothing is charged here.
// With a connected Swiggy account the picks are real dishes near the student;
// otherwise they come from WellFed's demo catalogue.
export async function POST(req: Request) {
  const { client, user, error } = await auth();
  if (error) return error;
  const me = await rpc<Me>(client, "me");
  if (me.error) return me.error;
  if (me.data?.profile?.role !== "student") return fail("Only students can plan meals.", 403);
  const parsed = z.object({ request: z.string().trim().max(300).default(""), veg: z.boolean().optional(), budget: z.number().int().min(60).max(3000), count: z.number().int().min(1).max(10).optional() })
    .safeParse(await req.json().catch(() => null));
  if (!parsed.success) return fail("Budget must be between ₹60 and ₹3,000.");
  const p = me.data.profile;
  const input = { request: parsed.data.request, budget: parsed.data.budget, veg: parsed.data.veg ?? p.veg, dislikes: p.dislikes, count: parsed.data.count };

  const link = swiggyAvailable((await headers()).get("host")) ? await readLink(user.id) : null;
  if (link) {
    try {
      return Response.json(await planLive(input, link, user.id));
    } catch (e) {
      if (e instanceof SwiggyAuthError) await clearLink();
      const notice = e instanceof SwiggyAuthError ? "Your Swiggy sign-in expired. Connect again for live dishes." : "Couldn't reach Swiggy just now, so these are WellFed picks.";
      return Response.json({ ...(await planMeal(input)), notice });
    }
  }
  return Response.json(await planMeal(input));
}
