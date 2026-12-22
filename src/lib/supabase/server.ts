import "server-only";
import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";

// Supabase client acting as the signed-in user (session from cookies). Every
// RPC then runs with auth.uid() = that user; the database enforces the rules.
export async function supa() {
  const store = await cookies();
  return createServerClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!, {
    cookies: {
      getAll: () => store.getAll(),
      setAll: (list) => {
        try { list.forEach(({ name, value, options }) => store.set(name, value, options)); } catch { /* read-only context */ }
      },
    },
  });
}

export async function currentUser() {
  const client = await supa();
  const { data } = await client.auth.getUser();
  return { client, user: data.user };
}
