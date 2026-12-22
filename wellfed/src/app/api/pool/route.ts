import { z } from "zod";
import { auth, rpc, fail } from "@/lib/api";
import type { Pool } from "@/lib/types";

// The open hostel run from this vendor to the student's hostel, if there is one.
export async function GET(req: Request) {
  const { client, error } = await auth();
  if (error) return error;
  const url = new URL(req.url);
  const q = z.object({ vendor: z.string().trim().min(1).max(120), server: z.enum(["food", "instamart"]) })
    .safeParse({ vendor: url.searchParams.get("vendor"), server: url.searchParams.get("server") });
  if (!q.success) return fail("Missing vendor.");
  const r = await rpc<Pool | null>(client, "pool_find", { p_vendor: q.data.vendor, p_server: q.data.server });
  if (r.error) return r.error;
  return Response.json({ pool: r.data }, { headers: { "Cache-Control": "no-store" } });
}
