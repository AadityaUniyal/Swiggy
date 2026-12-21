"use client";
import { createBrowserClient } from "@supabase/ssr";

// Browser client: used only for sign-in / sign-up / sign-out. All data goes through /api.
export const browserSupabase = () =>
  createBrowserClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!);
