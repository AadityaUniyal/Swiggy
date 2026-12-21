"use client";

import { Suspense, useState } from "react";
import { useSearchParams } from "next/navigation";
import { HandCoins, Receipt, WalletMinimal } from "lucide-react";
import { Alert, Empty, Food, PageHeader, Section, Segmented, Sheet, Spinner, Stat, api } from "@/components/ui";
import { ART } from "@/lib/food-art";
import { dailySeries, daysLeftInMonth, inr, safePerDay } from "@/lib/money";
import type { Entry } from "@/lib/types";
import { useApp } from "../app-context";
import { LedgerRow, RequestRow } from "../parts";

const MESS_SAVING = 150; // rough cost of the delivered meal a mess meal replaces (shown as an estimate)

export default function WalletPage() {
  return <Suspense><Wallet /></Suspense>;
}

function Wallet() {
  const { me, refresh, toast } = useApp();
  const [ask, setAsk] = useState(useSearchParams().get("ask") === "1");
  const [amount, setAmount] = useState(500);
  const [reason, setReason] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [filter, setFilter] = useState<"all" | "in" | "out">("all");
  const f = me?.family;
  if (!f) return <Empty icon={WalletMinimal} title="No wallet yet" body="Students get a wallet once they finish setting up." />;

  const parentName = f.parent?.full_name.split(" ")[0];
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
      toast(`Asked ${parentName ?? "your parent"} for ${inr(amount)}`);
      await refresh();
    } catch (x) { setErr((x as Error).message); }
    setBusy(false);
  }

  return (
    <div className="grid grid-cols-1 gap-6">
      <PageHeader title="Wallet" sub="Your food allowance for this month." />

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <div className="card pop animate-rise relative grid content-between gap-5 overflow-hidden bg-sun p-6">
          <Food src={ART.money} size={96} tile={false} className="animate-float pointer-events-none absolute -right-2 -top-1" />
          <div>
            <div className="eyebrow text-ink">Allowance left</div>
            <div className="num mt-2 font-display text-[3.6rem] font-extrabold leading-none tracking-tight">{inr(f.balance)}</div>
            <p className="num mt-2 text-sm font-semibold text-ink-2">{inr(perDay)} a day for the next {days} day{days === 1 ? "" : "s"}</p>
          </div>
          <button className="btn-dark w-full" disabled={!f.parent} onClick={() => setAsk(true)}>
            <HandCoins className="size-[18px]" aria-hidden />{f.parent ? `Ask ${parentName} for a top-up` : "Invite a parent to get top-ups"}
          </button>
        </div>

        <div className="card p-5">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-lg font-bold">Last 14 days</h2>
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-muted"><span className="h-0 w-4 border-t-2 border-dashed border-grape" />Safe {inr(perDay)}/day</span>
          </div>
          <div className="relative mt-6 flex h-36 items-end gap-1.5" role="img" aria-label="Daily delivery spending for the last 14 days">
            <div className="absolute inset-x-0 z-10 border-t-2 border-dashed border-grape" style={{ bottom: `${(perDay / max) * 100}%` }} />
            {series.map((d, i) => (
              <div key={i} className="relative flex h-full flex-1 items-end" title={`${d.date.toDateString()}: ${inr(d.spent)}`}>
                <div className={`w-full rounded-md transition-all duration-700 ${d.spent > perDay ? "border-2 border-ink bg-pink" : d.spent > 0 ? "border-2 border-ink bg-lime" : "bg-sunken"}`}
                  style={{ height: `${Math.max(4, (d.spent / max) * 100)}%` }} />
              </div>
            ))}
          </div>
          <div className="mt-2 flex justify-between text-[11px] font-semibold text-muted">
            <span>{series[0].date.toLocaleDateString("en-IN", { day: "numeric", month: "short" })}</span><span>Today</span>
          </div>
        </div>
      </div>

      <div>
        <div className="card overflow-hidden p-0">
          <div className="grid grid-cols-3 divide-x-2 divide-ink">
            <Stat label="Received" value={inr(f.month.funded)} />
            <Stat label="Spent" value={inr(f.month.spent)} />
            <Stat label="Saved via mess" value={inr(f.month.mess * MESS_SAVING)} tone="ok" />
          </div>
        </div>
        <p className="mt-2 px-1 text-xs text-subtle">Saved via mess is an estimate: {f.month.mess} mess meals × {inr(MESS_SAVING)}, roughly what a delivered meal costs.</p>
      </div>

      {f.requests.length > 0 && (
        <Section title="Your requests">
          <ul className="group-list">{f.requests.slice(0, 4).map((r) => <RequestRow key={r.id} r={r} />)}</ul>
        </Section>
      )}

      <Section title="History" action={
        <Segmented value={filter} onChange={setFilter} className="w-60"
          options={[{ value: "all", label: "All" }, { value: "in", label: "Money in" }, { value: "out", label: "Meals" }]} />}>
        {entries.length === 0 ? <Empty icon={Receipt} art={ART.delivery} title="Nothing here yet" body="Your allowance, top-ups and meals show up here." /> : (
          <div className="grid gap-5">
            {Object.entries(groups).map(([day, list]) => (
              <div key={day} className="grid gap-2">
                <div className="px-1 text-xs font-bold uppercase tracking-wide text-muted">{day}</div>
                <ul className="group-list">{list.map((e) => <LedgerRow key={e.id} e={e} />)}</ul>
              </div>
            ))}
          </div>
        )}
      </Section>

      <Sheet open={ask} onClose={() => setAsk(false)} title={`Ask ${parentName ?? "your parent"} for a top-up`}>
        {!f.parent ? <Alert kind="info">Invite a parent from the Family tab first.</Alert> : (
          <form onSubmit={sendAsk} className="grid gap-5">
            <div className="grid grid-cols-4 gap-2">
              {[200, 300, 500, 1000].map((a) => (
                <button type="button" key={a} onClick={() => setAmount(a)}
                  className={`num h-11 rounded-xl border-2 border-ink text-sm font-bold transition ${amount === a ? "bg-ink text-white" : "bg-surface hover:bg-lime-soft"}`}>{inr(a)}</button>
              ))}
            </div>
            <div>
              <label className="label" htmlFor="reason">What&apos;s it for?</label>
              <input id="reason" className="field" required maxLength={120} value={reason} onChange={(e) => setReason(e.target.value)} placeholder="Exam week, late-night study snacks" />
              <div className="mt-2.5 flex flex-wrap gap-1.5">
                {["Exam week", "Mess closed this weekend", "Friend's birthday", "Feeling unwell"].map((s) => (
                  <button type="button" key={s} onClick={() => setReason(s)} className="sticker bg-surface font-semibold transition hover:bg-lime-soft">{s}</button>
                ))}
              </div>
            </div>
            {err && <Alert kind="err">{err}</Alert>}
            <button className="btn" disabled={busy || !reason.trim()}>{busy ? <><Spinner /> Sending…</> : `Ask for ${inr(amount)}`}</button>
          </form>
        )}
      </Sheet>
    </div>
  );
}
