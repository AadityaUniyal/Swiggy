import { z } from "zod";
import { db, dbError } from "@/lib/supabase";
import { setToken, fail } from "@/lib/session";

const Body = z.object({
  student_name: z.string().trim().min(1).max(40),
  college: z.string().trim().min(1).max(80),
  city: z.string().trim().max(40).default("Dehradun"),
  monthly_need: z.number().int().min(500).max(30000),
});

// Student signs up. Returns a one-time invite code for the parent.
export async function POST(req: Request) {
  const parsed = Body.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return fail("Please check the form fields.");
  const b = parsed.data;
  const { data, error } = await db().rpc("create_family", {
    p_student_name: b.student_name, p_college: b.college, p_city: b.city, p_monthly_need: b.monthly_need,
  });
  if (error) return fail(dbError(error.message));
  await setToken("student", data.slug, data.student_token);
  return Response.json({ slug: data.slug, invite_code: data.invite_code });
}
