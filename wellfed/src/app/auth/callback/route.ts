import { NextResponse } from "next/server";
import { supa } from "@/lib/supabase/server";
import { safeNext } from "@/lib/safe-next";

// Google, email-confirmation and password-reset links land here with a one-time code.
export async function GET(req: Request) {
  const url = new URL(req.url);
  const code = url.searchParams.get("code");
  const next = safeNext(url.searchParams.get("next"));
  if (code) {
    const { error } = await (await supa()).auth.exchangeCodeForSession(code);
    // The code only works in the browser that asked for it. A sign-up link opened elsewhere (say, on a
    // phone) has still confirmed the email, so tell them to sign in rather than that the link is dead.
    if (error) {
      const why = next.startsWith("/reset-password") ? "link" : "confirmed";
      return NextResponse.redirect(new URL(`/login?mode=signin&error=${why}`, url.origin));
    }
  }
  return NextResponse.redirect(new URL(next, url.origin));
}
