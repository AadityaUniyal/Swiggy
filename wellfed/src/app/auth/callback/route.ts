import { NextResponse } from "next/server";
import { supa } from "@/lib/supabase/server";

// OAuth (Google) and email-link sign-ins land here with a one-time code.
export async function GET(req: Request) {
  const url = new URL(req.url);
  const code = url.searchParams.get("code");
  const next = url.searchParams.get("next") ?? "/app";
  if (code) await (await supa()).auth.exchangeCodeForSession(code);
  return NextResponse.redirect(new URL(next.startsWith("/") ? next : "/app", url.origin));
}
