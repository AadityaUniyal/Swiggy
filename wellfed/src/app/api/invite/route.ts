import { auth, rpc } from "@/lib/api";

// Student creates a fresh one-time parent invite (valid 7 days).
export async function POST() {
  const { client, error } = await auth();
  if (error) return error;
  const r = await rpc<string>(client, "new_invite");
  return r.error ?? Response.json({ code: r.data });
}
