import { z } from "zod";
import { getToken, fail } from "@/lib/session";
import { planMeal } from "@/lib/planner";

export const maxDuration = 60;

const Body = z.object({
  request: z.string().trim().max(300).default(""),
  veg: z.boolean().default(false),
  budget: z.number().int().min(60).max(3000),
});

// Student asks for meal ideas. Read-only: nothing is charged here.
export async function POST(req: Request, ctx: RouteContext<"/api/families/[slug]/plan">) {
  const { slug } = await ctx.params;
  if (!(await getToken("student", slug))) return fail("Only the student can plan meals.", 403);
  const parsed = Body.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return fail("Budget must be between ₹60 and ₹3,000.");
  return Response.json(await planMeal(parsed.data));
}
