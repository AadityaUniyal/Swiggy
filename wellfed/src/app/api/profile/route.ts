import { z } from "zod";
import { auth, rpc, fail } from "@/lib/api";

const Body = z.object({
  role: z.enum(["student", "parent"]),
  full_name: z.string().trim().min(1).max(40),
  college: z.string().trim().max(80).optional(),
  city: z.string().trim().max(40).optional(),
  veg: z.boolean().default(false),
  dislikes: z.string().trim().max(120).default(""),
  avatar: z.string().max(8).default("🙂"),
  monthly_need: z.number().int().min(500).max(30000).optional(),
});

// Create or update the profile. Students also get their family (allowance account).
export async function POST(req: Request) {
  const { client, error } = await auth();
  if (error) return error;
  const parsed = Body.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return fail("Please check the details.");
  const b = parsed.data;
  const r = await rpc(client, "save_profile", {
    p_role: b.role, p_full_name: b.full_name, p_college: b.college ?? null, p_city: b.city ?? null,
    p_veg: b.veg, p_dislikes: b.dislikes, p_avatar: b.avatar,
  });
  if (r.error) return r.error;
  if (b.role === "student" && b.monthly_need) {
    const f = await rpc(client, "start_family", { p_monthly_need: b.monthly_need });
    if (f.error) return f.error;
  }
  return Response.json({ ok: true });
}
