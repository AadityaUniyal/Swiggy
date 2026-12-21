import { NextResponse, type NextRequest } from "next/server";
import { auth } from "@/lib/api";
import { finishAuth } from "@/lib/swiggy-live";

// Swiggy redirects here after the student signs in.
export async function GET(req: NextRequest) {
  const origin = req.nextUrl.origin;
  const { user } = await auth();
  if (!user) return NextResponse.redirect(`${origin}/login`);
  const q = req.nextUrl.searchParams;
  const code = q.get("code"), state = q.get("state");
  if (!code || !state) return NextResponse.redirect(`${origin}/app/order?swiggy=${q.get("error") === "access_denied" ? "cancelled" : "error"}`);
  try {
    const next = await finishAuth(user.id, code, state);
    return NextResponse.redirect(`${origin}${next}?swiggy=connected`);
  } catch {
    return NextResponse.redirect(`${origin}/app/order?swiggy=error`);
  }
}
