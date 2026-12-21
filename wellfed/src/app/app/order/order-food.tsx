"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { BookOpen, ChevronDown, Clock, Dumbbell, House, Leaf, Pizza, Search, ShoppingBasket, Thermometer, UtensilsCrossed } from "lucide-react";
import { Alert, Empty, Spinner, api, type Icon } from "@/components/ui";
import { ART } from "@/lib/food-art";
import { daysLeftInMonth, inr, safePerDay } from "@/lib/money";
import type { PlanResult } from "@/lib/planner";
import type { Profile, StudentFamily } from "@/lib/types";
import { PickCard, nowRequest, useCheckout } from "../checkout";
import { SwiggyLink } from "../swiggy-link";

export type Mood = { key: string; icon: Icon; label: string; text: string };
export const MOODS: Mood[] = [
  { key: "mess", icon: UtensilsCrossed, label: "Mess was bad", text: "Mess food was bad tonight, I need a proper filling dinner" },
  { key: "gym", icon: Dumbbell, label: "Gym day", text: "Gym day, need high protein" },
  { key: "home", icon: House, label: "Miss home food", text: "Missing home food, want something like ghar ka khana" },
  { key: "exam", icon: BookOpen, label: "Exam night", text: "Late night exam study, need snacks" },
  { key: "unwell", icon: Thermometer, label: "Feeling unwell", text: "Feeling sick, want something light" },
  { key: "treat", icon: Pizza, label: "Treat myself", text: "Craving a treat, pizza or biryani" },
  { key: "stock", icon: ShoppingBasket, label: "Stock my room", text: "Stock up my room with fruit, eggs and healthy stuff for the week" },
];

type Query = { mood: string; text: string; veg: boolean; budget: number };

export default function OrderFood({ profile, family, initialMood }: { profile: Profile; family: StudentFamily; initialMood?: Mood }) {
  const perDay = safePerDay(family.balance, daysLeftInMonth());
  const maxBudget = Math.max(60, Math.min(family.balance, 1000));
  const budgets = [...new Set([150, 250, 400].filter((x) => x < maxBudget).concat(maxBudget))];
  const now = nowRequest();
  const [q, setQ] = useState<Query>({
    mood: initialMood?.key ?? "now", text: initialMood?.text ?? now.text, veg: profile.veg,
    budget: budgets.find((x) => x >= Math.min(Math.max(perDay, 150), 400)) ?? maxBudget,
  });
  const [search, setSearch] = useState("");
  const [plan, setPlan] = useState<PlanResult | null>(null);
  const [loading, setLoading] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [showTrace, setShowTrace] = useState(false);
  const seq = useRef(0);
  const checkout = useCheckout(family, () => setPlan(null));

  async function load(next: Query) {
    setQ(next); setErr(null); setLoading(true);
    const id = ++seq.current; // ignore answers to older filters
    try {
      const r = await api<PlanResult>("/api/plan", { request: next.text, veg: next.veg, budget: next.budget });
      if (id === seq.current) setPlan(r);
    } catch (e) { if (id === seq.current) setErr((e as Error).message); }
    if (id === seq.current) setLoading(false);
  }

  useEffect(() => {
    if (family.balance < 60) return;
    const t = setTimeout(() => load(q), 0);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  if (family.balance < 60) {
    return (
      <Empty art={ART.money} title="Your allowance is almost empty"
        body={`Mess meals are still free to log. Ask ${family.parent?.full_name.split(" ")[0] ?? "your parent"} for a top-up to order.`}
        action={<Link href={family.parent ? "/app/wallet?ask=1" : "/app/family"} className="btn btn-sm">Ask for a top-up</Link>} />
    );
  }

  const heading = q.mood === "now" ? now.label : q.mood === "search" ? `“${q.text}”` : MOODS.find((m) => m.key === q.mood)?.label;
  const chip = (on: boolean) => `inline-flex h-10 shrink-0 items-center gap-1.5 rounded-full border-2 border-ink px-3.5 text-sm font-bold transition active:scale-[0.97] ${on ? "bg-ink text-white" : "bg-surface text-ink hover:bg-lime-soft"}`;

  return (
    <div className="grid grid-cols-1 gap-5">
      <SwiggyLink compact next="/app/order" onChange={() => load(q)} />
      <form className="relative" onSubmit={(e) => { e.preventDefault(); if (search.trim()) load({ ...q, mood: "search", text: search.trim() }); }}>
        <Search className="pointer-events-none absolute left-4 top-1/2 size-5 -translate-y-1/2 text-ink" strokeWidth={2.4} aria-hidden />
        <input className="field h-13 rounded-full pl-12 pr-24" maxLength={300} value={search} onChange={(e) => setSearch(e.target.value)}
          placeholder="Craving something? “paneer, not spicy”" aria-label="Search for food" />
        <button className="btn btn-sm absolute right-1.5 top-1/2 h-10 -translate-y-1/2 rounded-full shadow-none" disabled={!search.trim() || loading}>Find</button>
      </form>

      <div className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1 no-scrollbar lg:mx-0 lg:flex-wrap lg:px-0" role="tablist" aria-label="Mood">
        <button role="tab" aria-selected={q.mood === "now"} className={chip(q.mood === "now")} onClick={() => load({ ...q, mood: "now", text: now.text })}>
          <Clock className="size-4" strokeWidth={2.4} aria-hidden />Right now
        </button>
        {MOODS.map((m) => (
          <button key={m.key} role="tab" aria-selected={q.mood === m.key} className={chip(q.mood === m.key)} onClick={() => load({ ...q, mood: m.key, text: m.text })}>
            <m.icon className="size-4" strokeWidth={2.4} aria-hidden />{m.label}
          </button>
        ))}
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <span className="text-[13px] font-bold text-muted">Budget</span>
        {budgets.map((x) => (
          <button key={x} onClick={() => load({ ...q, budget: x })}
            className={`num h-8 rounded-full border-2 border-ink px-3 text-[13px] font-bold transition ${q.budget === x ? "bg-lime" : "bg-surface hover:bg-lime-soft"}`}>
            {x === maxBudget && x > 400 ? "Any" : `≤ ${inr(x)}`}
          </button>
        ))}
        <button onClick={() => load({ ...q, veg: !q.veg })} aria-pressed={q.veg}
          className={`ml-auto inline-flex h-8 items-center gap-1 rounded-full border-2 border-ink px-3 text-[13px] font-bold transition ${q.veg ? "bg-ok text-white" : "bg-surface"}`}>
          <Leaf className="size-3.5" aria-hidden />Veg only
        </button>
      </div>
      <p className="-mt-2 text-xs text-muted">
        {perDay > 0 ? <>Safe to spend today: <b className="num text-ink">{inr(perDay)}</b>. {q.budget > perDay ? "This budget goes over it, fine once in a while." : ""}</>
          : "You've used today's safe amount. Ordering now borrows from the rest of the month."}
      </p>

      <section className="grid grid-cols-1 gap-3" aria-busy={loading}>
        <div className="flex items-baseline justify-between gap-3 px-1">
          <h2 className="truncate font-display text-xl font-extrabold tracking-tight">{heading} <span className="num text-muted">· under {inr(q.budget)}</span></h2>
          {loading && <Spinner className="size-4 shrink-0" />}
        </div>
        {err && <Alert kind="err">{err}</Alert>}
        {loading && !plan && <div className="grid grid-cols-1 gap-3 lg:grid-cols-2">{[0, 1, 2].map((i) => <div key={i} className="skeleton h-48" />)}</div>}
        {plan && (
          <div className={`grid grid-cols-1 gap-3 transition-opacity ${loading ? "opacity-50" : ""}`}>
            {plan.notice && <Alert kind="info">{plan.notice}</Alert>}
            {plan.note && <p className="px-1 text-[15px] text-ink-2">{plan.note}</p>}
            {plan.suggestions.length === 0 && <Alert kind="info">Nothing fits under {inr(q.budget)}. Try a higher budget.</Alert>}
            <div className="grid grid-cols-1 gap-3 lg:grid-cols-2">
              {plan.suggestions.map((s, i) => <PickCard key={s.id} s={s} i={i} primary={i === 0} busy={checkout.busy} onOrder={checkout.start} />)}
            </div>
            <button className="inline-flex items-center gap-1 justify-self-start px-1 text-xs font-bold text-muted hover:text-ink" onClick={() => setShowTrace(!showTrace)}>
              {plan.source === "swiggy" ? "How we found these · live Swiggy MCP" : `How we found these · demo menu${/rules/i.test(plan.engine) ? "" : ` + ${plan.engine}`}`}
              <ChevronDown className={`size-3.5 transition ${showTrace ? "rotate-180" : ""}`} aria-hidden />
            </button>
            {showTrace && (
              <ol className="grid gap-1 overflow-x-auto rounded-2xl border-2 border-ink bg-ink p-4 font-mono text-[11px] leading-relaxed text-white/85">
                {plan.trace.map((t, i) => <li key={i}><span className="text-lime">swiggy-{t.server}.{t.tool}</span>({JSON.stringify(t.args)}) → {t.resultSummary}</li>)}
              </ol>
            )}
          </div>
        )}
      </section>
      {checkout.sheets}
    </div>
  );
}
