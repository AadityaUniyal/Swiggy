"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  ArrowRight, Bike, BookOpen, Check, ChevronDown, Dumbbell, House, Leaf, Pizza, ShoppingBasket, Thermometer, UtensilsCrossed, WalletMinimal,
} from "lucide-react";
import { Alert, Empty, Sheet, Spinner, Switch, VegMark, api, type Icon } from "@/components/ui";
import { daysLeftInMonth, inr, safePerDay } from "@/lib/money";
import type { PlanResult, Suggestion } from "@/lib/planner";
import type { Profile, StudentFamily } from "@/lib/types";
import { useApp } from "../app-context";

export type Mood = { key: string; icon: Icon; label: string; text: string };
export const MOODS: Mood[] = [
  { key: "mess", icon: UtensilsCrossed, label: "Mess was bad", text: "Mess food was bad tonight, I need a proper filling dinner" },
  { key: "gym", icon: Dumbbell, label: "Gym day", text: "Gym day, need high protein" },
  { key: "unwell", icon: Thermometer, label: "Feeling unwell", text: "Feeling sick, want something light" },
  { key: "exam", icon: BookOpen, label: "Exam night", text: "Late night exam study, need snacks" },
  { key: "home", icon: House, label: "Miss home food", text: "Missing home food, want something like ghar ka khana" },
  { key: "treat", icon: Pizza, label: "Treat myself", text: "Craving a treat, pizza or biryani" },
  { key: "stock", icon: ShoppingBasket, label: "Stock my room", text: "Stock up my room with fruit, eggs and healthy stuff for the week" },
];

export default function OrderFood({ profile, family, initialMood }: { profile: Profile; family: StudentFamily; initialMood?: Mood }) {
  const { refresh, toast } = useApp();
  const perDay = safePerDay(family.balance, daysLeftInMonth());
  const maxBudget = Math.max(60, Math.min(family.balance, 800));
  const [request, setRequest] = useState(initialMood?.text ?? "");
  const [veg, setVeg] = useState(profile.veg);
  const [budget, setBudget] = useState(Math.min(maxBudget, Math.max(150, Math.min(perDay, 400))));
  const [plan, setPlan] = useState<PlanResult | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [confirm, setConfirm] = useState<Suggestion | null>(null);
  const [done, setDone] = useState<{ s: Suggestion; eta: number; ref: string; bonus: number; balance: number } | null>(null);
  const [showTrace, setShowTrace] = useState(false);
  const b = Math.min(budget, maxBudget);
  const resultsRef = useRef<HTMLDivElement>(null);

  async function suggest(text = request) {
    setBusy("plan"); setErr(null); setPlan(null);
    // On phones the results sit below the controls: bring them into view.
    if (window.innerWidth < 1024) requestAnimationFrame(() => resultsRef.current?.scrollIntoView({ behavior: "smooth", block: "start" }));
    try { setPlan(await api<PlanResult>("/api/plan", { request: text, veg, budget: b })); }
    catch (e) { setErr((e as Error).message); }
    setBusy(null);
  }

  // Coming from the mess check: start searching straight away.
  useEffect(() => {
    if (!initialMood || family.balance < 60) return;
    const t = setTimeout(() => suggest(initialMood.text), 0);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function order(s: Suggestion) {
    setBusy(s.id); setErr(null);
    try {
      const r = await api<{ eta: number; order_ref: string; bonus: number; balance: number; streak: number }>("/api/order", { item_id: s.id });
      setConfirm(null);
      setDone({ s, eta: r.eta, ref: r.order_ref, bonus: r.bonus, balance: r.balance });
      if (r.bonus) toast(`5 healthy in a row · +${inr(r.bonus)} bonus`, "party");
      else if (s.healthy && r.streak > 1) toast(`${r.streak} healthy meals in a row`);
      setPlan(null);
      await refresh();
    } catch (e) { setErr((e as Error).message); setConfirm(null); }
    setBusy(null);
  }

  if (family.balance < 60) {
    return (
      <Empty icon={WalletMinimal} title="Your allowance is almost empty"
        body={`Log mess meals for free, or ask ${family.parent?.full_name.split(" ")[0] ?? "your parent"} for a top-up.`}
        action={<Link href={family.parent ? "/app/wallet?ask=1" : "/app/family"} className="btn btn-sm">Ask for a top-up</Link>} />
    );
  }

  const activeMood = MOODS.find((m) => m.text === request);

  return (
    <div className="grid gap-6 lg:grid-cols-[360px_1fr] lg:items-start">
      <div className="card grid gap-5 p-5 lg:sticky lg:top-10">
        <div>
          <div className="mb-2.5 text-[13px] font-medium text-muted">What&apos;s the mood?</div>
          <div className="flex flex-wrap gap-2">
            {MOODS.map((m) => {
              const on = activeMood?.key === m.key;
              return (
                <button key={m.key} disabled={!!busy} onClick={() => { setRequest(m.text); suggest(m.text); }}
                  className={`inline-flex h-9 items-center gap-1.5 rounded-full px-3.5 text-sm font-medium transition active:scale-[0.97] ${on ? "bg-accent text-white" : "bg-sunken text-ink-2 hover:bg-accent-soft hover:text-accent-ink"}`}>
                  <m.icon className="size-4" strokeWidth={2} aria-hidden />{m.label}
                </button>
              );
            })}
          </div>
        </div>

        <form className="flex gap-2" onSubmit={(e) => { e.preventDefault(); suggest(); }}>
          <input className="field" maxLength={300} value={request} onChange={(e) => setRequest(e.target.value)}
            placeholder="Or describe it: “like home, not spicy”" aria-label="What do you feel like eating" />
          <button className="btn w-12 shrink-0 px-0" disabled={!!busy || !request.trim()} aria-label="Find food">
            {busy === "plan" ? <Spinner /> : <ArrowRight className="size-5" />}
          </button>
        </form>

        <div className="grid gap-2">
          <div className="flex items-baseline justify-between">
            <span className="text-[13px] font-medium text-muted">Budget for this order</span>
            <span className={`num font-display text-xl font-semibold ${b > perDay ? "text-warn" : "text-ink"}`}>{inr(b)}</span>
          </div>
          <input type="range" min={60} max={maxBudget} step={10} value={b} onChange={(e) => setBudget(Number(e.target.value))} className="w-full" aria-label="Budget" />
          <div className="text-xs text-muted">{b > perDay ? `Above today's safe amount of ${inr(perDay)}. Fine once in a while.` : `Within today's safe amount of ${inr(perDay)}.`}</div>
        </div>

        <label className="flex cursor-pointer items-center justify-between gap-3 border-t border-line pt-4">
          <span className="inline-flex items-center gap-2 text-[15px] font-medium"><Leaf className="size-4 text-ok" aria-hidden />Veg only</span>
          <Switch checked={veg} onChange={setVeg} label="Veg only" />
        </label>
      </div>

      <div ref={resultsRef} className="grid scroll-mt-20 gap-3">
        {err && <Alert kind="err">{err}</Alert>}

        {!plan && busy !== "plan" && !err && (
          <div className="grid place-items-center gap-2 rounded-2xl border-[1.5px] border-dashed border-line-strong px-6 py-14 text-center">
            <span className="grid size-12 place-items-center rounded-full bg-surface text-muted shadow-[0_0_0_1px_var(--color-line)]"><UtensilsCrossed className="size-5" strokeWidth={1.8} /></span>
            <div className="mt-1 font-semibold">Pick a mood to see options</div>
            <p className="max-w-xs text-sm text-muted">Three picks that fit your budget, your food preferences and what your body needs tonight.</p>
          </div>
        )}

        {busy === "plan" && (
          <div className="grid gap-3" aria-busy="true">
            <p className="flex items-center gap-2 px-1 text-sm text-muted"><Spinner /> Searching Swiggy Food and Instamart…</p>
            {[0, 1, 2].map((i) => <div key={i} className="skeleton h-36" />)}
          </div>
        )}

        {plan && (
          <>
            <p className="px-1 text-[15px] text-ink-2">{plan.note}</p>
            {plan.suggestions.length === 0 && <Alert kind="info">Nothing fits that budget. Slide it up a little.</Alert>}
            {plan.suggestions.map((s, i) => (
              <article key={s.id} className="card animate-rise grid gap-3 p-5" style={{ animationDelay: `${i * 70}ms` }}>
                <div className="flex items-start gap-3">
                  <span className="mt-1"><VegMark veg={s.veg} /></span>
                  <div className="min-w-0 flex-1">
                    <h3 className="font-semibold leading-snug">{s.name}</h3>
                    <div className="mt-0.5 text-[13px] text-muted">{s.vendor} · {s.eta} min · {s.server === "food" ? "Swiggy Food" : "Instamart"}</div>
                  </div>
                  <div className="num font-display text-xl font-semibold">{inr(s.total)}</div>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {s.healthy && <span className="chip bg-ok-soft text-[#0b6b35]"><Leaf className="size-3" aria-hidden />Healthy</span>}
                  <span className="chip num bg-sunken text-ink-2">{s.protein} g protein</span>
                  <span className="chip num bg-sunken text-ink-2">{s.kcal} kcal</span>
                </div>
                <p className="text-sm leading-relaxed text-ink-2">{s.why}</p>
                <button className={i === 0 ? "btn" : "btn-soft"} disabled={!!busy} onClick={() => setConfirm(s)}>Order · {inr(s.total)}</button>
              </article>
            ))}
            <button className="inline-flex items-center gap-1 justify-self-start px-1 text-xs font-medium text-muted hover:text-ink" onClick={() => setShowTrace(!showTrace)}>
              How this was picked · {plan.engine}<ChevronDown className={`size-3.5 transition ${showTrace ? "rotate-180" : ""}`} aria-hidden />
            </button>
            {showTrace && (
              <ol className="grid gap-1 overflow-x-auto rounded-xl bg-ink p-4 font-mono text-[11px] leading-relaxed text-white/85">
                {plan.trace.map((t, i) => <li key={i}><span className="text-[#9d9dff]">swiggy-{t.server}.{t.tool}</span>({JSON.stringify(t.args)}) → {t.resultSummary}</li>)}
              </ol>
            )}
          </>
        )}
      </div>

      <Sheet open={!!confirm} onClose={() => setConfirm(null)} title="Confirm order">
        {confirm && (
          <div className="grid gap-4">
            <div className="flex items-start gap-3">
              <span className="mt-1"><VegMark veg={confirm.veg} /></span>
              <div className="min-w-0">
                <div className="font-semibold">{confirm.name}</div>
                <div className="text-[13px] text-muted">{confirm.vendor} · arrives in about {confirm.eta} min</div>
              </div>
            </div>
            <dl className="num grid grid-cols-2 gap-y-2 rounded-xl bg-sunken p-4 text-sm">
              <dt className="text-muted">Item</dt><dd className="text-right">{inr(confirm.price)}</dd>
              <dt className="text-muted">Delivery</dt><dd className="text-right">{inr(confirm.fee)}</dd>
              <dt className="border-t border-line-strong pt-2 font-semibold">Total</dt><dd className="border-t border-line-strong pt-2 text-right font-semibold">{inr(confirm.total)}</dd>
              <dt className="text-muted">Allowance after</dt><dd className="text-right text-muted">{inr(family.balance - confirm.total)}</dd>
            </dl>
            {confirm.healthy && family.healthy_bonus > 0 && <p className="inline-flex items-center gap-1.5 text-sm text-ok"><Leaf className="size-4" aria-hidden />Counts toward your healthy streak bonus.</p>}
            <button className="btn w-full" disabled={!!busy} onClick={() => order(confirm)}>{busy ? <><Spinner /> Placing order…</> : `Pay ${inr(confirm.total)} from allowance`}</button>
            <p className="text-center text-xs text-subtle">Placed with Swiggy · test mode, no real order yet</p>
          </div>
        )}
      </Sheet>

      <Sheet open={!!done} onClose={() => setDone(null)} title="Order placed">
        {done && (
          <div className="grid justify-items-center gap-2 pb-1 text-center">
            <span className="animate-pop grid size-16 place-items-center rounded-full bg-accent text-white"><Bike className="size-7" strokeWidth={2} /></span>
            <div className="mt-2 font-display text-xl font-semibold tracking-tight">{done.s.name}</div>
            <p className="num text-sm text-muted">Arriving in about {done.eta} min · {done.ref}</p>
            <div className="mt-3 grid w-full grid-cols-2 gap-2">
              <div className="rounded-xl bg-sunken p-3"><div className="num font-display text-lg font-semibold">{inr(done.balance)}</div><div className="text-xs text-muted">left this month</div></div>
              <div className={`rounded-xl p-3 ${done.s.healthy ? "bg-ok-soft" : "bg-sunken"}`}>
                <div className="grid h-7 place-items-center">{done.s.healthy ? <Check className="size-5 text-ok" strokeWidth={2.5} /> : <Pizza className="size-5 text-ink-2" />}</div>
                <div className="text-xs text-muted">{done.s.healthy ? "Healthy pick" : "Treat logged"}</div>
              </div>
            </div>
            {done.bonus > 0 && <div className="mt-1 w-full"><Alert kind="ok">Healthy streak bonus: +{inr(done.bonus)} added</Alert></div>}
            <button className="btn mt-3 w-full" onClick={() => setDone(null)}>Done</button>
          </div>
        )}
      </Sheet>
    </div>
  );
}
