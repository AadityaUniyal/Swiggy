import { z } from "zod";
import { auth, rpc, fail } from "@/lib/api";

export async function POST(req: Request) {
  const { client, error } = await auth();
  if (error) return error;
  const parsed = z.object({ code: z.string().trim().min(4).max(16) }).safeParse(await req.json().catch(() => null));
  if (!parsed.success) return fail("Enter the 8-letter invite code.");
  const r = await rpc<string>(client, "claim_invite", { p_code: parsed.data.code });
  return r.error ?? Response.json({ family_id: r.data });
}
