"use client";

import { useState } from "react";
import { Alert, Sheet, Toggle, api } from "@/components/ui";
import { daysLeftInMonth, inr, safePerDay } from "@/lib/money";
import type { PlanResult, Suggestion } from "@/lib/planner";
import type { Profile, StudentFamily } from "@/lib/types";
import { useApp } from "../app-context";

export const MOODS = [
  { e: "🍛", label: "Mess was bad", text: "Mess food was bad tonight, I need a proper filling dinner" },
  { e: "🤒", label: "Feeling unwell", text: "Feeling sick, want something light" },
  { e: "💪", label: "Gym day", text: "Gym day, need high protein" },
  { e: "📚", label: "Exam night", text: "Late night exam study, need snacks" },
  { e: "🏠", label: "Miss home food", text: "Missing home food, want something like ghar ka khana" },
  { e: "🍕", label: "Treat myself", text: "Craving a treat, pizza or biryani" },
  { e: "🥚", label: "Stock my room", text: "Stock up my room with fruit, eggs and healthy stuff for the week" },
];

export default function OrderFood({ profile, family, initialMood }: { profile: Profile; family: StudentFamily; initialMood?: string }) {
  const { refresh, toast } = useApp();
  const perDay = safePerDay(family.balance, daysLeftInMonth());
  const [request, setRequest] = useState(initialMood ?? "");
  const [veg, setVeg] = useState(profile.veg);
  const [budget, setBudget] = useState(Math.min(family.balance, Math.max(150, Math.min(perDay, 400))));
  const [plan, setPlan] = useState<PlanResult | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [confirm, setConfirm] = useState<Suggestion | null>(null);
  const [done, setDone] = useState<{ s: Suggestion; eta: number; ref: string; bonus: number; balance: number } | null>(null);
  const [showTrace, setShowTrace] = useState(false);
  const maxBudget = Math.max(60, Math.min(family.balance, 800));

  async function suggest(text = request) {
    setBusy("plan"); setErr(null); setPlan(null);
    try { setPlan(await api<PlanResult>("/api/plan", { request: text, veg, budget: Math.min(budget, maxBudget) })); }
    catch (e) { setErr((e as Error).message); }
    setBusy(null);
  }

  async function order(s: Suggestion) {
    setBusy(s.id); setErr(null);
    try {
      const r = await api<{ eta: number; order_ref: string; bonus: number; balance: number; streak: number }>("/api/order", { item_id: s.id });
      setConfirm(null);
      setDone({ s, eta: r.eta, ref: r.order_ref, bonus: r.bonus, balance: r.balance });
      if (r.bonus) toast(`5 healthy in a row! +${inr(r.bonus)} bonus 🎉`, "party");
      else if (s.healthy && r.streak > 1) toast(`🔥 ${r.streak} healthy meals in a row`);
      setPlan(null);
      await refresh();
    } catch (e) { setErr((e as Error).message); setConfirm(null); }
    setBusy(null);
  }

  if (family.balance < 60) {
    return (
      <div className="card grid gap-2 text-center">
        <div className="text-4xl">🪫</div>
        <h2 className="font-display text-xl font-bold">Allowance is almost empty</h2>
        <p className="text-sm text-muted">Log mess meals for free, or ask {family.parent?.full_name.split(" ")[0] ?? "your parent"} for a top-up from the Wallet tab.</p>
      </div>
    );
  }

  return (
    <div className="grid gap-4">
      <div className="card grid gap-4">
        <div>
          <h2 className="font-display text-xl font-bold">What&apos;s the vibe?</h2>
          <p className="text-sm text-muted">Pick a mood. WellFed searches Swiggy within your budget.</p>
        </div>
        <div className="no-scrollbar -mx-5 flex gap-2 overflow-x-auto px-5">
          {MOODS.map((m) => (
            <button key={m.label} disabled={!!busy} onClick={() => { setRequest(m.text); suggest(m.text); }}
              className={`flex shrink-0 flex-col items-center gap-1 rounded-2xl border px-3 py-2.5 text-xs font-semibold tap ${request === m.text ? "border-leaf bg-leaf-soft text-leaf-dark" : "border-line bg-white"}`}>
              <span className="text-2xl">{m.e}</span>{m.label}
            </button>
          ))}
        </div>
        <form className="flex gap-2" onSubmit={(e) => { e.preventDefault(); suggest(); }}>
          <input className="field" maxLength={300} value={request} onChange={(e) => setRequest(e.target.value)} placeholder="or type: “something like home, not spicy”" aria-label="What do you feel like eating" />
          <button className="btn shrink-0 px-4" disabled={!!busy} aria-label="Suggest">{busy === "plan" ? "…" : "Go"}</button>
        </form>
        <div className="grid gap-2">
          <div className="flex items-center justify-between text-sm">
            <span className="font-semibold">Budget for this order</span>
            <span className={`font-display text-lg font-extrabold ${budget > perDay ? "text-turmeric-ink" : "text-leaf"}`}>{inr(Math.min(budget, maxBudget))}</span>
          </div>
          <input type="range" min={60} max={maxBudget} step={10} value={Math.min(budget, maxBudget)} onChange={(e) => setBudget(Number(e.target.value))}
            className="w-full accent-[var(--color-leaf)]" aria-label="Budget" />
          <div className="text-xs text-muted">{budget > perDay ? `Above today's safe amount (${inr(perDay)}). Fine once in a while.` : `Within today's safe amount (${inr(perDay)}).`}</div>
        </div>
        <Toggle checked={veg} onChange={setVeg} label="Veg only 🌱" />
      </div>

      {err && <Alert kind="err">{err}</Alert>}

      {busy === "plan" && (
        <div className="grid gap-3" aria-busy="true">
          <p className="px-1 text-sm text-muted">Searching Swiggy Food and Instamart…</p>
          {[0, 1, 2].map((i) => <div key={i} className="skeleton h-28" />)}
        </div>
      )}

      {plan && (
        <div className="grid gap-3">
          <p className="px-1 text-sm">{plan.note}</p>
          {plan.suggestions.length === 0 && <Alert kind="info">Nothing fits that budget. Slide it up a little.</Alert>}
          {plan.suggestions.map((s, i) => (
            <div key={s.id} className="card animate-rise grid gap-3" style={{ animationDelay: `${i * 70}ms` }}>
              <div className="flex items-start gap-3">
                <span className={`mt-1 grid size-4 shrink-0 place-items-center rounded-[4px] border-2 ${s.veg ? "border-leaf" : "border-berry"}`} aria-label={s.veg ? "veg" : "non-veg"}>
                  <span className={`size-1.5 rounded-full ${s.veg ? "bg-leaf" : "bg-berry"}`} />
                </span>
                <div className="min-w-0 flex-1">
                  <div className="font-semibold leading-snug">{s.name}</div>
                  <div className="text-xs text-muted">{s.vendor} · {s.eta} min · {s.server === "food" ? "Swiggy Food" : "Instamart"}</div>
                </div>
                <div className="text-right font-display text-lg font-extrabold">{inr(s.total)}</div>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {s.healthy && <span className="chip bg-leaf-soft text-leaf-dark">💚 healthy</span>}
                <span className="chip bg-cream text-muted">{s.protein} g protein</span>
                <span className="chip bg-cream text-muted">{s.kcal} kcal</span>
              </div>
              <p className="text-sm">{s.why}</p>
              <button className="btn" disabled={!!busy} onClick={() => setConfirm(s)}>Order · {inr(s.total)}</button>
            </div>
          ))}
          <button className="justify-self-start px-1 text-xs font-semibold text-muted underline" onClick={() => setShowTrace(!showTrace)}>
            {showTrace ? "Hide" : "Show"} how this was picked · {plan.engine}
          </button>
          {showTrace && (
            <ol className="grid gap-1 rounded-2xl bg-ink p-3 font-mono text-[11px] text-white/90">
              {plan.trace.map((t, i) => <li key={i}>swiggy-{t.server}.{t.tool}({JSON.stringify(t.args)}) → {t.resultSummary}</li>)}
            </ol>
          )}
        </div>
      )}

      <Sheet open={!!confirm} onClose={() => setConfirm(null)} title="Confirm order">
        {confirm && (
          <div className="grid gap-4">
            <div className="rounded-3xl bg-cream p-4">
              <div className="font-semibold">{confirm.name}</div>
              <div className="text-xs text-muted">{confirm.vendor} · arrives in ~{confirm.eta} min</div>
              <dl className="mt-3 grid grid-cols-2 gap-y-1 text-sm">
                <dt className="text-muted">Item</dt><dd className="text-right">{inr(confirm.price)}</dd>
                <dt className="text-muted">Delivery</dt><dd className="text-right">{inr(confirm.fee)}</dd>
                <dt className="font-semibold">Total</dt><dd className="text-right font-bold">{inr(confirm.total)}</dd>
                <dt className="text-muted">Allowance after</dt><dd className="text-right">{inr(family.balance - confirm.total)}</dd>
              </dl>
            </div>
            {confirm.healthy && family.healthy_bonus > 0 && <p className="text-sm text-leaf">💚 Counts toward your healthy streak bonus.</p>}
            <button className="btn w-full" disabled={!!busy} onClick={() => order(confirm)}>{busy ? "Placing order…" : `Pay ${inr(confirm.total)} from allowance`}</button>
            <p className="text-center text-[11px] text-muted">Order placed through Swiggy MCP (simulated in this prototype)</p>
          </div>
        )}
      </Sheet>

      <Sheet open={!!done} onClose={() => setDone(null)} title="Order placed 🛵">
        {done && (
          <div className="grid justify-items-center gap-2 py-2 text-center">
            <div className="animate-pop text-6xl">🛵</div>
            <div className="font-display text-xl font-bold">{done.s.name}</div>
            <p className="text-sm text-muted">Arriving in about {done.eta} min · order {done.ref}</p>
            <div className="mt-2 grid w-full grid-cols-2 gap-2">
              <div className="rounded-2xl bg-cream p-3"><div className="font-display text-lg font-extrabold">{inr(done.balance)}</div><div className="text-xs text-muted">left</div></div>
              <div className="rounded-2xl bg-leaf-soft p-3"><div className="font-display text-lg font-extrabold">{done.s.healthy ? "💚" : "😋"}</div><div className="text-xs text-muted">{done.s.healthy ? "healthy pick" : "treat logged"}</div></div>
            </div>
            {done.bonus > 0 && <Alert kind="ok">🏆 Healthy streak bonus: +{inr(done.bonus)} added!</Alert>}
            <button className="btn mt-2 w-full" onClick={() => setDone(null)}>Nice</button>
          </div>
        )}
      </Sheet>
    </div>
  );
}
