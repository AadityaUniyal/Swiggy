import { NextResponse, type NextRequest } from "next/server";
import { createServerClient } from "@supabase/ssr";

// Keeps the Supabase session fresh and sends signed-out visitors of the app to /login.
export async function proxy(request: NextRequest) {
  // An email link (sign-up confirmation, password reset) can land on any page, not just
  // /auth/callback: Supabase falls back to its Site URL when the requested redirect isn't on its
  // allow-list. Send the one-time code, or the link's error, to the callback so it's never lost.
  const q = request.nextUrl.searchParams;
  if (q.has("code") || q.has("error_description")) {
    const url = request.nextUrl.clone();
    url.pathname = q.has("code") ? "/auth/callback" : "/login";
    url.search = q.has("code")
      ? `?code=${encodeURIComponent(q.get("code")!)}&next=${encodeURIComponent(q.get("next") ?? "/app")}`
      : "?mode=signin&error=link";
    return NextResponse.redirect(url);
  }
  // The landing page only needed the check above.
  if (request.nextUrl.pathname === "/") return NextResponse.next();

  let response = NextResponse.next({ request });
  const client = createServerClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!, {
    cookies: {
      getAll: () => request.cookies.getAll(),
      setAll: (list) => {
        list.forEach(({ name, value }) => request.cookies.set(name, value));
        response = NextResponse.next({ request });
        list.forEach(({ name, value, options }) => response.cookies.set(name, value, options));
      },
    },
  });
  const { data } = await client.auth.getUser();
  const path = request.nextUrl.pathname;
  if (!data.user && (path.startsWith("/app") || path.startsWith("/onboarding"))) {
    const url = request.nextUrl.clone();
    url.pathname = "/login";
    url.search = `?next=${encodeURIComponent(path)}`;
    return NextResponse.redirect(url);
  }
  // Already signed in: skip the sign-in page (keeps any same-site ?next=).
  if (data.user && path === "/login") {
    const url = request.nextUrl.clone();
    const next = url.searchParams.get("next");
    url.pathname = next && /^\/(?![/\\])/.test(next) ? next.split("?")[0] : "/app";
    url.search = "";
    return NextResponse.redirect(url);
  }
  return response;
}

export const config = {
  matcher: ["/", "/app/:path*", "/onboarding", "/login"],
};
