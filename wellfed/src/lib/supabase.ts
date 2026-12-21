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
  family_not_found: "This WellFed account doesn't exist.",
  not_allowed: "You don't have access to this. Use the link from your own device.",
  bad_invite: "That invite code is wrong or has already been used.",
  parent_already_joined: "A parent has already joined.",
  insufficient_balance: "Not enough left in the allowance for this meal.",
  bad_amount: "That amount isn't allowed.",
  bad_kind: "Unknown payment type.",
};

export function dbError(message: string) {
  const key = Object.keys(MESSAGES).find((k) => message.includes(k));
  return key ? MESSAGES[key] : "Something went wrong. Please try again.";
}
