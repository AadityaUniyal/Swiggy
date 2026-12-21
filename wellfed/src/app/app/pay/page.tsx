"use client";

import { useState } from "react";
import { Empty, api } from "@/components/ui";
import { inr } from "@/lib/money";
import { useApp } from "../app-context";
import { LedgerRow, PaySheet, Section } from "../parts";

export default function PayPage() {
  const { me, familyIndex, refresh, toast } = useApp();
  const families = me?.families ?? [];
  const f = families[Math.min(familyIndex, families.length - 1)];
  const [sheet, setSheet] = useState<null | { kind: "allowance" | "topup" | "treat"; amount: number }>(null);
  const [bonus, setBonus] = useState<number | null>(null);
  const [saving, setSaving] = useState(false);
  if (me?.profile?.role !== "parent") return <Empty emoji="💸" title="For parents" body="Parents send money from here." />;
  if (!f) return <Empty emoji="🔗" title="Connect first" body="Enter your child's invite code on the Home tab." />;

  const name = f.student.full_name.split(" ")[0];
  const bonusValue = bonus ?? f.healthy_bonus;
  const paidThisMonth = f.funding.some((x) => x.kind === "allowance" && new Date(x.created_at).getMonth() === new Date().getMonth());

  async function saveBonus() {
    setSaving(true);
    try { await api("/api/bonus", { family_id: f.id, amount: bonusValue }); await refresh(); toast(bonusValue ? `Bonus set: ${inr(bonusValue)} per 5 healthy meals 🏆` : "Healthy bonus turned off"); setBonus(null); }
    catch (e) { toast((e as Error).message, "err"); }
    setSaving(false);
  }

  return (
    <div className="grid gap-6 pt-2">
      <h1 className="font-display text-3xl font-extrabold tracking-tight">Send to {name}</h1>

      <div className="card grid gap-3">
        <div className="flex items-center justify-between">
          <div>
            <div className="font-display text-lg font-bold">Monthly allowance</div>
            <div className="text-sm text-muted">{f.monthly_allowance ? `${inr(f.monthly_allowance)} a month` : `${name} suggests about ${inr(f.monthly_need)}`}</div>
          </div>
          {paidThisMonth && <span className="chip bg-leaf-soft text-leaf-dark">✓ paid this month</span>}
        </div>
        <button className={paidThisMonth ? "btn-ghost" : "btn"} onClick={() => setSheet({ kind: "allowance", amount: f.monthly_allowance ?? Math.round(f.monthly_need / 500) * 500 })}>
          {paidThisMonth ? "Change / pay again" : "Pay this month's allowance"}
        </button>
      </div>

      <div className="grid grid-cols-3 gap-2">
        {[300, 500, 1000].map((a) => (
          <button key={a} className="card grid gap-1 py-4 text-center tap hover:border-leaf" onClick={() => setSheet({ kind: "topup", amount: a })}>
            <span className="font-display text-xl font-extrabold">{inr(a)}</span><span className="text-xs text-muted">top-up</span>
          </button>
        ))}
      </div>
      <button className="card flex items-center gap-3 text-left tap hover:border-leaf" onClick={() => setSheet({ kind: "treat", amount: 250 })}>
        <span className="text-4xl">🍰</span>
        <span><b>Send a treat with a note</b><br /><span className="text-sm text-muted">For exam week, a birthday, or just because</span></span>
      </button>

      <Section title="Healthy streak bonus 🏆">
        <div className="card grid gap-3">
          <p className="text-sm text-muted">Reward {name} automatically after every 5 healthy meals in a row (healthy orders or good mess meals). Encouragement, not surveillance.</p>
          <div className="flex items-baseline justify-between">
            <span className="font-display text-3xl font-extrabold text-leaf">{bonusValue ? inr(bonusValue) : "Off"}</span>
            <span className="text-xs text-muted">per streak of 5</span>
          </div>
          <input type="range" min={0} max={300} step={25} value={bonusValue} onChange={(e) => setBonus(Number(e.target.value))} className="accent-[var(--color-leaf)]" aria-label="Bonus amount" />
          {bonus != null && bonus !== f.healthy_bonus && <button className="btn" disabled={saving} onClick={saveBonus}>{saving ? "Saving…" : "Save bonus"}</button>}
        </div>
      </Section>

      {f.funding.length > 0 && (
        <Section title="What you've sent">
          <ul className="card divide-y divide-line py-1">{f.funding.slice(0, 12).map((x, i) => <LedgerRow key={i} e={x} privateView={false} />)}</ul>
        </Section>
      )}

      {sheet && (
        <PaySheet key={`${sheet.kind}-${sheet.amount}`} open onClose={() => setSheet(null)} familyId={f.id} kind={sheet.kind} amount={sheet.amount}
          title={sheet.kind === "allowance" ? `${name}'s monthly allowance` : sheet.kind === "treat" ? `Send ${name} a treat` : `Top up ${name}'s allowance`} />
      )}
    </div>
  );
}
