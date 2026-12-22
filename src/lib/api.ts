import "server-only";
import { currentUser } from "./supabase/server";

const MESSAGES: Record<string, string> = {
  not_signed_in: "Please sign in again.",
  no_family: "Finish setting up your account first.",
  not_allowed: "You don't have access to this.",
  role_locked: "Your account type can't be changed.",
  students_only: "Only students can do this.",
  parents_only: "Sign in with a parent account to accept an invite.",
  bad_invite: "That invite code is wrong or has expired. Ask for a new one.",
  parent_already_joined: "A parent is already connected.",
  insufficient_balance: "Not enough left in your allowance for this.",
  mess_too_soon: "You logged a mess meal less than 2 hours ago. Log the next one at your next meal.",
  mess_daily_limit: "That's 3 mess meals today already: breakfast, lunch and dinner.",
  bad_amount: "That amount isn't allowed.",
  bad_signature: "This action couldn't be verified. Please try again.",
  expired: "That took too long. Please try again.",
  no_parent: "Invite a parent first.",
  too_many_requests: "You already have 3 requests waiting. Give your parent a moment.",
  already_decided: "This request was already answered.",
  duplicate: "Already recorded.",
  no_hostel: "Add your hostel under Me first, so hostel-mates can share your rider.",
  pool_closed: "That hostel run has already left. Order on your own or start a new run.",
  pool_not_yours: "That run isn't going to your hostel.",
  pool_already_in: "You're already in this run.",
};

export function dbError(message: string) {
  if (message.includes("duplicate key")) return MESSAGES.duplicate;
  const key = Object.keys(MESSAGES).find((k) => message.includes(k));
  return key ? MESSAGES[key] : "Something went wrong. Please try again.";
}

export const fail = (error: string, status = 400) => Response.json({ error }, { status });

// Every API route starts here: a signed-in user and their Supabase client.
export async function auth() {
  const { client, user } = await currentUser();
  return user ? { client, user, error: null } : { client, user: null, error: fail("Please sign in.", 401) };
}

export async function rpc<T = unknown>(client: Awaited<ReturnType<typeof currentUser>>["client"], fn: string, args?: Record<string, unknown>) {
  const { data, error } = await client.rpc(fn, args);
  if (error) return { data: null as T | null, error: fail(dbError(error.message)) };
  return { data: data as T, error: null };
}
