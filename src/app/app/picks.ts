"use client";

import { api } from "@/components/ui";
import { todayBudget } from "@/lib/money";
import type { PlanResult } from "@/lib/planner";
import type { StudentFamily } from "@/lib/types";

// Client cache for meal picks, so Home, Order and the mess verdict share one
// answer and taps feel instant. Live Swiggy searches take 2–3 s; a cached
// answer is reused for 5 minutes (its signed prices last 30).

export type PickQuery = { request: string; veg: boolean; budget: number; count?: number };

export const MESS_REQUEST = "Mess food was bad tonight, I need a proper filling dinner";

const TTL = 5 * 60_000;
const cache = new Map<string, { at: number; p: Promise<PlanResult> }>();
const key = (q: PickQuery) => JSON.stringify([q.request, q.veg, q.budget, q.count ?? 3]);

export function getPicks(q: PickQuery) {
  const k = key(q);
  const hit = cache.get(k);
  if (hit && Date.now() - hit.at < TTL) return hit.p;
  const p = api<PlanResult>("/api/plan", q);
  cache.set(k, { at: Date.now(), p });
  p.catch(() => cache.delete(k));
  return p;
}

// Start a search early (hover, page open) without waiting for it.
export const prefetchPicks = (q: PickQuery) => { getPicks(q).catch(() => {}); };

// After an order or a Swiggy connect/disconnect the old answers are stale.
export const clearPicks = () => cache.clear();

// Budget steps shown on Order, and the default one: what's left of today's budget,
// rounded up to a step, between ₹150 and ₹400.
export function budgetSteps(family: Pick<StudentFamily, "balance" | "ledger">) {
  const balance = family.balance;
  const perDay = todayBudget(balance, family.ledger).left;
  const max = Math.max(60, Math.min(balance, 1000));
  const steps = [...new Set([150, 250, 400].filter((x) => x < max).concat(max))];
  return { perDay, max, steps, initial: steps.find((x) => x >= Math.min(Math.max(perDay, 150), 400)) ?? max };
}
