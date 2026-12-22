import { headers } from "next/headers";
import { auth } from "@/lib/api";
import { readLink, swiggyAvailable } from "@/lib/swiggy-live";

// Whether live Swiggy search is on for this student (no token ever leaves the server).
export async function GET() {
  const { user, error } = await auth();
  if (error) return error;
  const available = swiggyAvailable((await headers()).get("host"));
  const link = available ? await readLink(user.id) : null;
  return Response.json({ available, connected: !!link, address: link?.address ?? null });
}
