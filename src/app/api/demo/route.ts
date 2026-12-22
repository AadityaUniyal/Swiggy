import { NextResponse, type NextRequest } from "next/server";
import { supa } from "@/lib/supabase/server";

// One-tap demo sign-in for judges and first-time visitors. The shared demo accounts' passwords live in
// server env vars, never in the browser. Their email and password are locked in the database
// (migration 0007), so a visitor can't take them over.
const ACCOUNTS = {
  student: () => [process.env.DEMO_STUDENT_EMAIL, process.env.DEMO_STUDENT_PASSWORD],
  parent: () => [process.env.DEMO_PARENT_EMAIL, process.env.DEMO_PARENT_PASSWORD],
} as const;

export async function POST(request: NextRequest) {
  const back = (error: string) => NextResponse.redirect(new URL(`/login?mode=signin&error=${error}`, request.url), 303);
  // Same-site forms only, so another site can't silently sign a visitor into the demo.
  const origin = request.headers.get("origin");
  if (origin && origin !== new URL(request.url).origin) return back("demo");

  const as = String((await request.formData()).get("as"));
  if (as !== "student" && as !== "parent") return back("demo");
  const [email, password] = ACCOUNTS[as]();
  if (!email || !password) return back("demo");

  const client = await supa();
  // A fresh demo for each new visitor: resets the shared family if nobody has used it for 30 minutes.
  await client.rpc("demo_refresh");
  await client.auth.signOut({ scope: "local" });
  const { error } = await client.auth.signInWithPassword({ email, password });
  if (error) return back("demo");
  return NextResponse.redirect(new URL("/app", request.url), 303);
}
