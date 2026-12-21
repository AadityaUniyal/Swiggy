"use client";

import { useState } from "react";
import { Check, Gift, Link2, Send, Trophy } from "lucide-react";
import { Empty, Food, IconTile, PageHeader, Section, Spinner, api } from "@/components/ui";
import { ART } from "@/lib/food-art";
import { inr } from "@/lib/money";
import { useApp } from "../app-context";
import { LedgerRow, PaySheet } from "../parts";

const TOPUP_TONES = ["bg-sky-soft", "bg-sun-soft", "bg-lime-soft"];

export default function PayPage() {
  const { me, familyIndex, refresh, toast } = useApp();
  const families = me?.families ?? [];
  const f = families[Math.min(familyIndex, families.length - 1)];
  const [sheet, setSheet] = useState<null | { kind: "allowance" | "topup" | "treat"; amount: number }>(null);
  const [bonus, setBonus] = useState<number | null>(null);
  const [saving, setSaving] = useState(false);
  if (me?.profile?.role !== "parent") return <Empty icon={Send} title="For parents" body="Parents send money from here." />;
  if (!f) return <Empty icon={Link2} title="Connect first" body="Enter your child's invite code on the Home tab." />;

  const name = f.student.full_name.split(" ")[0];
  const bonusValue = bonus ?? f.healthy_bonus;
  const paidThisMonth = f.funding.some((x) => x.kind === "allowance" && new Date(x.created_at).getMonth() === new Date().getMonth());

  async function saveBonus() {
    setSaving(true);
    try { await api("/api/bonus", { family_id: f.id, amount: bonusValue }); await refresh(); toast(bonusValue ? `Bonus set: ${inr(bonusValue)} per 5 healthy meals` : "Healthy bonus turned off"); setBonus(null); }
    catch (e) { toast((e as Error).message, "err"); }
    setSaving(false);
  }

  return (
    <div className="grid gap-6">
      <PageHeader title={`Send to ${name}`} sub="Everything you send can only be spent on food." />

      <div className="grid gap-6 lg:grid-cols-2 lg:items-start">
        <div className="grid gap-6">
          <div className="card pop grid gap-4 bg-pink-soft p-5">
            <div className="flex items-start gap-3">
              <Food src={ART.money} size={52} tone="pink" />
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-display text-lg font-extrabold tracking-tight">Monthly allowance</span>
                  {paidThisMonth && <span className="sticker bg-lime"><Check className="size-3" strokeWidth={3} aria-hidden />Paid this month</span>}
                </div>
                <div className="num mt-0.5 text-[13px] text-ink-2">{f.monthly_allowance ? `${inr(f.monthly_allowance)} a month` : `${name} suggests about ${inr(f.monthly_need)}`}</div>
              </div>
            </div>
            <button className={paidThisMonth ? "btn-ghost" : "btn"} onClick={() => setSheet({ kind: "allowance", amount: f.monthly_allowance ?? Math.round(f.monthly_need / 500) * 500 })}>
              {paidThisMonth ? "Change or pay again" : "Pay this month's allowance"}
            </button>
          </div>

          <Section title="Top up">
            <div className="grid grid-cols-3 gap-3">
              {[300, 500, 1000].map((a, i) => (
                <button key={a} className={`press grid gap-0.5 rounded-[20px] border-2 border-ink p-4 text-center shadow-[3px_3px_0_var(--color-ink)] ${TOPUP_TONES[i]}`} onClick={() => setSheet({ kind: "topup", amount: a })}>
                  <span className="num font-display text-[22px] font-extrabold tracking-tight">{inr(a)}</span><span className="text-xs font-semibold text-ink/70">top-up</span>
                </button>
              ))}
            </div>
            <button className="card pop-sm press flex items-center gap-3 p-4 text-left" onClick={() => setSheet({ kind: "treat", amount: 250 })}>
              <IconTile icon={Gift} tone="pink" size={44} />
              <span className="min-w-0 flex-1"><span className="block text-[15px] font-bold">Send a treat with a note</span><span className="block text-[13px] text-muted">For exam week, a birthday, or just because</span></span>
              <Food src={ART.party} size={40} tile={false} />
            </button>
          </Section>
        </div>

        <div className="grid gap-6">
          <Section title="Healthy streak bonus">
            <div className="card grid gap-4 p-5">
              <div className="flex items-start gap-3">
                <IconTile icon={Trophy} tone="lime" size={44} />
                <p className="text-sm text-ink-2">Reward {name} automatically after every 5 healthy meals in a row, from healthy orders or good mess meals. Encouragement, not surveillance.</p>
              </div>
              <div className="flex items-baseline justify-between rounded-2xl border-2 border-ink bg-lime-soft px-4 py-3">
                <span className={`num font-display text-4xl font-extrabold tracking-tight ${bonusValue ? "text-ink" : "text-subtle"}`}>{bonusValue ? inr(bonusValue) : "Off"}</span>
                <span className="text-xs font-semibold text-muted">per streak of 5</span>
              </div>
              <input type="range" min={0} max={300} step={25} value={bonusValue} onChange={(e) => setBonus(Number(e.target.value))} aria-label="Bonus amount" />
              {bonus != null && bonus !== f.healthy_bonus && <button className="btn" disabled={saving} onClick={saveBonus}>{saving ? <><Spinner /> Saving…</> : "Save bonus"}</button>}
            </div>
          </Section>

          {f.funding.length > 0 && (
            <Section title="What you've sent">
              <ul className="group-list">{f.funding.slice(0, 12).map((x, i) => <LedgerRow key={i} e={x} privateView={false} />)}</ul>
            </Section>
          )}
        </div>
      </div>

      {sheet && (
        <PaySheet key={`${sheet.kind}-${sheet.amount}`} open onClose={() => setSheet(null)} familyId={f.id} kind={sheet.kind} amount={sheet.amount}
          title={sheet.kind === "allowance" ? `${name}'s monthly allowance` : sheet.kind === "treat" ? `Send ${name} a treat` : `Top up ${name}'s allowance`} />
      )}
    </div>
  );
}
