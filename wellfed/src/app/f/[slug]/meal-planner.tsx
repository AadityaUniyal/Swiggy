"use client";

import { useState } from "react";
import { inr } from "@/lib/money";
import type { PlanResult, Suggestion } from "@/lib/planner";

const MOODS = [
  { label: "🍛 Mess was bad", text: "Mess food was bad tonight, I need a proper filling dinner" },
  { label: "🤒 Feeling unwell", text: "Feeling sick, want something light" },
  { label: "💪 Gym day", text: "Gym day, need high protein" },
  { label: "📚 Exam night", text: "Late night exam study, need snacks" },
  { label: "🍕 Craving a treat", text: "Craving a treat, pizza or biryani" },
  { label: "🥚 Stock my room", text: "Stock up my room with fruit, eggs and healthy stuff for the week" },
];

async function post(path: string, body: unknown) {
  const res = await fetch(path, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error ?? "Something went wrong.");
  return data;
}

export default function MealPlanner({ slug, balance, perDay, onOrdered }: { slug: string; balance: number; perDay: number; onOrdered: () => Promise<void> }) {
  const [request, setRequest] = useState("");
  const [veg, setVeg] = useState(false);
  const [budgetInput, setBudget] = useState<number | null>(null);
  const budget = Math.min(balance, budgetInput ?? Math.max(150, perDay));
  const [plan, setPlan] = useState<PlanResult | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [showTrace, setShowTrace] = useState(false);

  async function suggest(text = request) {
    setBusy("plan"); setMsg(null); setPlan(null);
    try { setPlan(await post(`/api/families/${slug}/plan`, { request: text, veg, budget })); }
    catch (e) { setMsg({ ok: false, text: (e as Error).message }); }
    setBusy(null);
  }

  async function order(s: Suggestion) {
    setBusy(s.id); setMsg(null);
    try {
      const r = await post(`/api/families/${slug}/order`, { item_id: s.id });
      setMsg({ ok: true, text: `Ordered ${s.name} from ${s.vendor} · arrives in ~${r.eta} min · ${inr(r.amount)} paid from your allowance (order ${r.order_ref}, simulated)` });
      setPlan(null);
      await onOrdered();
    } catch (e) { setMsg({ ok: false, text: (e as Error).message }); }
    setBusy(null);
  }

  if (balance < 60) {
    return (
      <div className="card">
        <h2 className="font-display text-lg font-bold">What are you eating?</h2>
        <p className="mt-1 text-sm text-muted">Your allowance is nearly empty. Your parent can top it up from their check-in.</p>
        {msg && <Banner msg={msg} />}
      </div>
    );
  }

  return (
    <div className="card">
      <h2 className="font-display text-lg font-bold">What are you eating?</h2>
      <p className="mt-1 text-sm text-muted">Tell WellFed how you feel. It searches Swiggy and keeps you within today&apos;s budget.</p>
      <div className="mt-3 flex flex-wrap gap-2">
        {MOODS.map((m) => (
          <button key={m.label} type="button" disabled={!!busy}
            className={`chip border ${request === m.text ? "border-leaf bg-leaf-soft text-leaf-dark" : "border-line bg-white text-ink hover:border-leaf"}`}
            onClick={() => { setRequest(m.text); suggest(m.text); }}>
            {m.label}
          </button>
        ))}
      </div>
      <form className="mt-3 grid gap-3" onSubmit={(e) => { e.preventDefault(); suggest(); }}>
        <input className="field" maxLength={300} value={request} onChange={(e) => setRequest(e.target.value)} placeholder="Or type it: “want something like home, no paneer”" />
        <div className="flex flex-wrap items-center gap-4 text-sm">
          <label className="flex items-center gap-2"><input type="checkbox" className="size-4 accent-[var(--color-leaf)]" checked={veg} onChange={(e) => setVeg(e.target.checked)} /> Veg only</label>
          <label className="flex flex-1 items-center gap-2">
            Budget <b className="w-14">{inr(budget)}</b>
            <input type="range" min={60} max={Math.max(60, Math.min(balance, 600))} step={10} value={budget} className="flex-1 accent-[var(--color-leaf)]"
              onChange={(e) => setBudget(Number(e.target.value))} aria-label="Budget for this order" />
          </label>
          <button className="btn py-2 text-sm" disabled={!!busy}>{busy === "plan" ? "Searching Swiggy…" : "Suggest"}</button>
        </div>
        {budget > perDay && <p className="text-xs text-turmeric-ink">This is more than today&apos;s safe amount ({inr(perDay)}). Fine once in a while.</p>}
      </form>

      {msg && <Banner msg={msg} />}

      {plan && (
        <div className="mt-4 grid gap-3">
          <p className="text-sm text-muted">{plan.note}</p>
          {plan.suggestions.map((s) => (
            <div key={s.id} className="flex flex-wrap items-center gap-3 rounded-2xl border border-line p-3">
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className={`size-3 rounded-sm border-2 ${s.veg ? "border-leaf" : "border-berry"}`} aria-label={s.veg ? "veg" : "non-veg"} />
                  <b>{s.name}</b>
                  {s.healthy && <span className="chip bg-leaf-soft text-leaf-dark">healthy</span>}
                  <span className="chip bg-cream text-muted">{s.server === "food" ? "Swiggy Food" : "Instamart"}</span>
                </div>
                <div className="text-xs text-muted">{s.vendor} · {s.kcal} kcal · {s.protein} g protein · {s.eta} min</div>
                <div className="mt-1 text-sm">{s.why}</div>
              </div>
              <button className="btn py-2 text-sm" disabled={!!busy} onClick={() => order(s)}>
                {busy === s.id ? "Ordering…" : `Order ${inr(s.total)}`}
              </button>
            </div>
          ))}
          <button type="button" className="justify-self-start text-xs text-muted underline" onClick={() => setShowTrace(!showTrace)}>
            {showTrace ? "Hide" : "Show"} Swiggy MCP calls ({plan.trace.length}) · planner: {plan.engine === "ai" ? "Claude via AI Gateway" : "rules"}
          </button>
          {showTrace && (
            <ol className="grid gap-1 rounded-xl bg-ink p-3 font-mono text-[11px] text-white/90">
              {plan.trace.map((t, i) => <li key={i}>{t.server}.{t.tool}({JSON.stringify(t.args)}) → {t.resultSummary}</li>)}
            </ol>
          )}
        </div>
      )}
    </div>
  );
}

function Banner({ msg }: { msg: { ok: boolean; text: string } }) {
  return <p className={`mt-3 rounded-xl px-3 py-2 text-sm ${msg.ok ? "bg-leaf-soft text-leaf-dark" : "bg-berry-soft text-berry"}`}>{msg.text}</p>;
}
