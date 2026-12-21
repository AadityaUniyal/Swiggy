import { NextResponse, type NextRequest } from "next/server";
import { auth } from "@/lib/api";
import { startAuth, swiggyAvailable } from "@/lib/swiggy-live";

const safeNext = (n: string | null) => (n && /^\/app(\/[\w-]*)*$/.test(n) ? n : "/app/order");

// Sends the student to Swiggy's own sign-in page (phone + OTP). WellFed never sees the OTP.
export async function GET(req: NextRequest) {
  const { user } = await auth();
  const origin = req.nextUrl.origin;
  if (!user) return NextResponse.redirect(`${origin}/login`);
  const next = safeNext(req.nextUrl.searchParams.get("next"));
  if (!swiggyAvailable(req.headers.get("host"))) return NextResponse.redirect(`${origin}${next}?swiggy=unavailable`);
  try {
    return NextResponse.redirect(await startAuth(user.id, origin, next));
  } catch {
    return NextResponse.redirect(`${origin}${next}?swiggy=error`);
  }
}
