"use client";

import { useState } from "react";
import { Alert, Empty, Sheet, api } from "@/components/ui";
import { dailySeries, daysLeftInMonth, inr, safePerDay, timeAgo } from "@/lib/money";
import type { Entry } from "@/lib/types";
import { useApp } from "../app-context";
import { LedgerRow, Section, Tile } from "../parts";

const MESS_SAVING = 150; // rough cost of the delivered meal a mess meal replaces (shown as an estimate)

export default function WalletPage() {
  const { me, refresh, toast } = useApp();
  const [ask, setAsk] = useState(false);
  const [amount, setAmount] = useState(500);
  const [reason, setReason] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [filter, setFilter] = useState<"all" | "in" | "out">("all");
  const f = me?.family;
  if (!f) return <Empty emoji="👛" title="No wallet yet" body="Students get a wallet once they finish setting up." />;

  const days = daysLeftInMonth();
  const perDay = safePerDay(f.balance, days);
  const series = dailySeries(f.ledger, 14);
  const max = Math.max(perDay, ...series.map((d) => d.spent), 1);
  const entries = f.ledger.filter((e) => filter === "all" || (filter === "in" ? e.amount > 0 : e.amount <= 0));
  const groups = entries.reduce<Record<string, Entry[]>>((acc, e) => {
    const key = new Date(e.created_at).toLocaleDateString("en-IN", { weekday: "short", day: "numeric", month: "short" });
    (acc[key] ??= []).push(e);
    return acc;
  }, {});

  async function sendAsk(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true); setErr(null);
    try {
      await api("/api/requests", { amount, reason });
      setAsk(false); setReason("");
      toast(`Asked ${f!.parent?.full_name.split(" ")[0] ?? "your parent"} for ${inr(amount)} 📨`);
      await refresh();
    } catch (x) { setErr((x as Error).message); }
    setBusy(false);
  }

  return (
    <div className="grid gap-6 pt-2">
      <h1 className="font-display text-3xl font-extrabold tracking-tight">Wallet</h1>

      <div className="animate-rise rounded-[2rem] bg-ink p-5 text-white">
        <div className="text-xs text-white/60">Food allowance left</div>
        <div className="font-display text-5xl font-extrabold">{inr(f.balance)}</div>
        <div className="mt-1 text-sm text-white/70">{inr(perDay)}/day for {days} days</div>
        <button className="btn-warm mt-4 w-full" disabled={!f.parent} onClick={() => setAsk(true)}>
          {f.parent ? `Ask ${f.parent.full_name.split(" ")[0]} for a top-up` : "Invite a parent to get top-ups"}
        </button>
      </div>

      <div className="grid grid-cols-3 gap-2">
        <Tile value={inr(f.month.funded)} label="received" tone="leaf" />
        <Tile value={inr(f.month.spent)} label="spent" />
        <Tile value={inr(f.month.mess * MESS_SAVING)} label="saved via mess*" tone="turmeric" />
      </div>
      <p className="-mt-4 px-1 text-[11px] text-muted">*Estimate: {f.month.mess} mess meals × {inr(MESS_SAVING)}, roughly what a delivered meal would have cost.</p>

      <Section title="Last 14 days">
        <div className="card">
          <div className="relative flex h-36 items-end gap-1.5" role="img" aria-label="Daily spending, last 14 days">
            <div className="absolute inset-x-0 border-t border-dashed border-turmeric" style={{ bottom: `${(perDay / max) * 100}%` }}>
              <span className="absolute -top-5 right-0 rounded bg-turmeric-soft px-1.5 text-[10px] font-semibold text-turmeric-ink">safe {inr(perDay)}</span>
            </div>
            {series.map((d, i) => (
              <div key={i} className="group relative flex flex-1 flex-col items-center justify-end" style={{ height: "100%" }}>
                <div className={`w-full rounded-t-lg transition-all ${d.spent > perDay ? "bg-berry" : d.spent > 0 ? "bg-leaf" : "bg-line"}`}
                  style={{ height: `${Math.max(3, (d.spent / max) * 100)}%` }} title={`${d.date.toDateString()}: ${inr(d.spent)}`} />
              </div>
            ))}
          </div>
          <div className="mt-2 flex justify-between text-[10px] text-muted">
            <span>{series[0].date.toLocaleDateString("en-IN", { day: "numeric", month: "short" })}</span><span>today</span>
          </div>
        </div>
      </Section>

      {f.requests.length > 0 && (
        <Section title="Your requests">
          <ul className="card divide-y divide-line py-1">
            {f.requests.slice(0, 4).map((r) => (
              <li key={r.id} className="flex items-center justify-between gap-3 py-3 text-sm">
                <span><b>{inr(r.amount)}</b> · {r.reason}<br /><span className="text-xs text-muted">{timeAgo(r.created_at)}</span></span>
                <span className={`chip ${r.status === "approved" ? "bg-leaf-soft text-leaf-dark" : r.status === "declined" ? "bg-berry-soft text-berry" : "bg-turmeric-soft text-turmeric-ink"}`}>{r.status}</span>
              </li>
            ))}
          </ul>
        </Section>
      )}

      <Section title="History" action={
        <div className="flex gap-1 rounded-full bg-white p-0.5 ring-1 ring-line">
          {(["all", "in", "out"] as const).map((k) => (
            <button key={k} onClick={() => setFilter(k)} className={`rounded-full px-2.5 py-1 text-xs font-semibold ${filter === k ? "bg-ink text-white" : "text-muted"}`}>
              {k === "all" ? "All" : k === "in" ? "Money in" : "Meals"}
            </button>
          ))}
        </div>}>
        {entries.length === 0 ? <Empty emoji="🧾" title="Nothing here yet" body="Your allowance, top-ups and meals will show up here." /> : (
          <div className="grid gap-4">
            {Object.entries(groups).map(([day, list]) => (
              <div key={day}>
                <div className="px-1 pb-1 text-xs font-semibold text-muted">{day}</div>
                <ul className="card divide-y divide-line py-1">{list.map((e) => <LedgerRow key={e.id} e={e} />)}</ul>
              </div>
            ))}
          </div>
        )}
      </Section>

      <Sheet open={ask} onClose={() => setAsk(false)} title="Ask for a top-up">
        <form onSubmit={sendAsk} className="grid gap-4">
          <div className="flex flex-wrap gap-2">
            {[200, 300, 500, 1000].map((a) => (
              <button type="button" key={a} onClick={() => setAmount(a)} className={`chip py-2 text-sm tap ${amount === a ? "bg-ink text-white" : "bg-white ring-1 ring-line"}`}>{inr(a)}</button>
            ))}
          </div>
          <div>
            <label className="label" htmlFor="reason">What&apos;s it for?</label>
            <input id="reason" className="field" required maxLength={120} value={reason} onChange={(e) => setReason(e.target.value)} placeholder="Exam week, late-night study snacks" />
            <div className="mt-2 flex flex-wrap gap-1.5">
              {["Exam week 📚", "Mess closed this weekend", "Friend's birthday 🎂", "Feeling unwell"].map((s) => (
                <button type="button" key={s} onClick={() => setReason(s)} className="chip bg-cream py-1 text-muted tap">{s}</button>
              ))}
            </div>
          </div>
          {err && <Alert kind="err">{err}</Alert>}
          <button className="btn" disabled={busy || !reason.trim()}>{busy ? "Sending…" : `Ask for ${inr(amount)}`}</button>
        </form>
      </Sheet>
    </div>
  );
}
