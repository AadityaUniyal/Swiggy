"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { EmojiAvatar } from "@/components/brand";
import { Alert, api } from "@/components/ui";
import { daysLeftInMonth, greeting, inr, safePerDay, timeAgo } from "@/lib/money";
import type { ParentFamily, Profile } from "@/lib/types";
import { useApp } from "./app-context";
import { PaySheet, Section, Tile } from "./parts";

export default function ParentHome({ profile, families }: { profile: Profile; families: ParentFamily[] }) {
  const { familyIndex, setFamilyIndex } = useApp();
  const f = families[Math.min(familyIndex, families.length - 1)];
  if (!f) return <ConnectCard name={profile.full_name.split(" ")[0]} />;
  return (
    <div className="grid gap-6">
      <div className="flex items-center gap-3 pt-2">
        <EmojiAvatar emoji={profile.avatar} role="parent" size={48} />
        <div>
          <p className="text-sm text-muted">{greeting()},</p>
          <h1 className="font-display text-2xl font-extrabold leading-tight">{profile.full_name.split(" ")[0]} 💛</h1>
        </div>
      </div>
      {families.length > 1 && (
        <div className="no-scrollbar -mx-4 flex gap-2 overflow-x-auto px-4">
          {families.map((x, i) => (
            <button key={x.id} onClick={() => setFamilyIndex(i)} className={`chip shrink-0 py-2 text-sm tap ${x.id === f.id ? "bg-ink text-white" : "bg-white ring-1 ring-line"}`}>
              {x.student.avatar} {x.student.full_name.split(" ")[0]}
            </button>
          ))}
        </div>
      )}
      <CheckIn f={f} />
    </div>
  );
}

function CheckIn({ f }: { f: ParentFamily }) {
  const name = f.student.full_name.split(" ")[0];
  const [sheet, setSheet] = useState<null | "topup" | "treat" | "allowance">(null);
  const [note, setNote] = useState<{ note: string; engine: string } | null>(null);
  const days = daysLeftInMonth();
  const perDay = f.balance == null ? null : safePerDay(f.balance, days);
  const pending = f.requests.filter((r) => r.status === "pending");
  const paidThisMonth = f.funding.some((x) => x.kind === "allowance" && new Date(x.created_at).getMonth() === new Date().getMonth());

  useEffect(() => {
    let live = true;
    api<{ note: string; engine: string }>("/api/digest", { family_id: f.id }).then((n) => live && setNote(n)).catch(() => {});
    return () => { live = false; };
  }, [f.id, f.week_meals, f.balance]);

  return (
    <>
      {!paidThisMonth && (
        <div className="card animate-rise border-turmeric bg-gradient-to-br from-turmeric-soft to-white">
          <div className="text-3xl">🗓️</div>
          <h2 className="mt-1 font-display text-xl font-bold">Set {name}&apos;s food allowance for this month</h2>
          <p className="mt-1 text-sm text-muted">{name} usually spends about {inr(f.monthly_need)} a month on food outside the mess.</p>
          <button className="btn mt-4 w-full" onClick={() => setSheet("allowance")}>Pay allowance</button>
        </div>
      )}

      <div className="animate-rise overflow-hidden rounded-[2rem] bg-white ring-1 ring-line">
        <div className="flex items-center gap-3 bg-leaf p-5 text-white">
          <EmojiAvatar emoji={f.student.avatar} role="student" size={52} ring />
          <div>
            <div className="text-xs text-white/70">Weekly check-in · last 7 days</div>
            <div className="font-display text-2xl font-extrabold">{name}&apos;s week</div>
          </div>
        </div>
        <div className="grid grid-cols-3 gap-2 p-4">
          <Tile value={f.week_meals ?? "–"} label="meals" tone="leaf" locked={!f.sharing.meals} />
          <Tile value={f.week_healthy_pct == null ? "–" : `${f.week_healthy_pct}%`} label="healthy" tone="turmeric" locked={!f.sharing.healthy} />
          <Tile value={f.balance == null ? "–" : inr(f.balance)} label="left" tone="sky" locked={!f.sharing.balance} />
        </div>
        <div className="mx-4 mb-4 rounded-2xl bg-cream p-4">
          <div className="text-xs font-semibold uppercase tracking-wider text-muted">This week&apos;s note</div>
          {note ? <p className="mt-1 text-[15px] leading-relaxed">{note.note}</p> : <div className="skeleton mt-2 h-12" />}
          {note && <div className="mt-2 text-[10px] text-muted">Written by {note.engine} from shared numbers only</div>}
        </div>
        {f.streak != null && f.streak > 0 && (
          <div className="mx-4 mb-4 flex items-center gap-2 text-sm"><span className="text-xl">🔥</span><b>{f.streak} healthy meals in a row</b></div>
        )}
        <p className="border-t border-line px-4 py-3 text-xs text-muted">
          🔒 You never see what {name} ordered or where from. {name} chose to share:{" "}
          {[f.sharing.meals && "meals", f.sharing.healthy && "healthy %", f.sharing.balance && "money left"].filter(Boolean).join(", ") || "nothing yet"}.
        </p>
      </div>

      {pending.length > 0 && (
        <Link href="/app/requests" className="card flex items-center gap-3 border-berry bg-berry-soft/50 tap">
          <span className="text-3xl">📨</span>
          <span className="flex-1 text-sm"><b>{name} asked for {inr(pending[0].amount)}</b><br /><span className="text-muted">“{pending[0].reason}” · {timeAgo(pending[0].created_at)}</span></span>
          <span className="font-semibold text-berry">Review →</span>
        </Link>
      )}

      {perDay != null && perDay < 120 && (
        <Alert kind="info">Money is getting tight: about {inr(perDay)} a day for {days} days. A small top-up would cover the rest of the month.</Alert>
      )}

      <Section title="Quick send">
        <div className="grid grid-cols-2 gap-3">
          <button className="card grid gap-1 text-left tap hover:border-leaf" onClick={() => setSheet("topup")}>
            <span className="text-3xl">➕</span><b>Top up</b><span className="text-xs text-muted">Add to the allowance</span>
          </button>
          <button className="card grid gap-1 text-left tap hover:border-leaf" onClick={() => setSheet("treat")}>
            <span className="text-3xl">🍰</span><b>Send a treat</b><span className="text-xs text-muted">With a little note</span>
          </button>
        </div>
      </Section>

      {sheet && (
        <PaySheet key={sheet} open onClose={() => setSheet(null)} familyId={f.id} kind={sheet}
          amount={sheet === "allowance" ? Math.round(f.monthly_need / 500) * 500 : sheet === "treat" ? 250 : 500}
          title={sheet === "allowance" ? `${name}'s monthly allowance` : sheet === "treat" ? `Send ${name} a treat` : `Top up ${name}'s allowance`} />
      )}
    </>
  );
}

function ConnectCard({ name }: { name: string }) {
  const { refresh, toast } = useApp();
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  async function connect(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true); setErr(null);
    try { await api("/api/invite/claim", { code }); toast("Connected 💛"); await refresh(); }
    catch (x) { setErr((x as Error).message); }
    setBusy(false);
  }
  return (
    <div className="grid gap-5 pt-4">
      <h1 className="font-display text-3xl font-extrabold">Hi {name} 👋</h1>
      <form onSubmit={connect} className="card grid gap-3">
        <div className="text-4xl">🔗</div>
        <h2 className="font-display text-xl font-bold">Connect with your child</h2>
        <p className="text-sm text-muted">Ask them to open WellFed → Family → Invite, and share the 8-letter code with you.</p>
        <input className="field font-mono text-lg tracking-[0.3em] uppercase" maxLength={16} value={code} onChange={(e) => setCode(e.target.value.toUpperCase())} placeholder="8 LETTERS" aria-label="Invite code" />
        {err && <Alert kind="err">{err}</Alert>}
        <button className="btn" disabled={busy || code.length < 4}>{busy ? "Connecting…" : "Connect"}</button>
      </form>
    </div>
  );
}
