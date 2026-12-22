import { auth, rpc } from "@/lib/api";

export async function GET() {
  const { client, user, error } = await auth();
  if (error) return error;
  const r = await rpc<Record<string, unknown>>(client, "me");
  if (r.error) return r.error;
  return Response.json({ ...r.data, email: user.email }, { headers: { "Cache-Control": "no-store" } });
}
