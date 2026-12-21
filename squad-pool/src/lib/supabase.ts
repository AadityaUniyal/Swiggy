import "server-only";
import { createClient } from "@supabase/supabase-js";

// All data access goes through Postgres RPC functions that enforce the rules
// (see supabase/migrations). Tables are not reachable with this key.
export function db() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  if (!url || !key) throw new Error("Supabase env vars are missing");
  return createClient(url, key, { auth: { persistSession: false } });
}

// Map Postgres exceptions raised in the RPC functions to friendly messages.
const MESSAGES: Record<string, string> = {
  pool_not_found: "This pool doesn't exist.",
  not_organizer: "Only the organiser can do this.",
  pool_closed: "Orders are already placed for this pool.",
  pool_full: "This pool already has 40 contributors.",
  not_planned: "Create a plan before placing orders.",
  event_in_past: "The celebration time is in the past.",
};

export function dbError(message: string) {
  const key = Object.keys(MESSAGES).find((k) => message.includes(k));
  return key ? MESSAGES[key] : "Something went wrong. Please try again.";
}
