import { z } from "zod";
import { auth, rpc, fail } from "@/lib/api";
import { planMeal } from "@/lib/planner";

export const maxDuration = 60;

type Me = { profile: { role: string; veg: boolean; dislikes: string } | null };

// Meal ideas for the signed-in student. Read-only: nothing is charged here.
export async function POST(req: Request) {
  const { client, error } = await auth();
  if (error) return error;
  const me = await rpc<Me>(client, "me");
  if (me.error) return me.error;
  if (me.data?.profile?.role !== "student") return fail("Only students can plan meals.", 403);
  const parsed = z.object({ request: z.string().trim().max(300).default(""), veg: z.boolean().optional(), budget: z.number().int().min(60).max(3000) })
    .safeParse(await req.json().catch(() => null));
  if (!parsed.success) return fail("Budget must be between ₹60 and ₹3,000.");
  const p = me.data.profile;
  return Response.json(await planMeal({ request: parsed.data.request, budget: parsed.data.budget, veg: parsed.data.veg ?? p.veg, dislikes: p.dislikes }));
}
