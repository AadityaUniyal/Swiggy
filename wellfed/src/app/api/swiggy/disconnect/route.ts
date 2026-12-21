import { auth } from "@/lib/api";
import { clearLink } from "@/lib/swiggy-live";

// Forget the Swiggy token on this device.
export async function POST() {
  const { error } = await auth();
  if (error) return error;
  await clearLink();
  return Response.json({ ok: true });
}
