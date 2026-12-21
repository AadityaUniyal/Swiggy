"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { CalendarDays, ChevronRight, Flame, Gift, Inbox, Link2, Lock, Plus } from "lucide-react";
import { EmojiAvatar } from "@/components/brand";
import { Alert, IconTile, Section, Segmented, Spinner, Stat, api, useNow, type Icon } from "@/components/ui";
import { daysLeftInMonth, greeting, inr, safePerDay, timeAgo } from "@/lib/money";
import type { ParentFamily, Profile } from "@/lib/types";
import { useApp } from "./app-context";
import { PaySheet } from "./parts";

const todayLine = (now: number) => new Date(now).toLocaleDateString("en-IN", { weekday: "long", day: "numeric", month: "long", timeZone: "Asia/Kolkata" });

export default function ParentHome({ profile, families }: { profile: Profile; families: ParentFamily[] }) {
  const { familyIndex, setFamilyIndex } = useApp();
  const now = useNow();
  const f = families[Math.min(familyIndex, families.length - 1)];
  const first = profile.full_name.split(" ")[0];
  if (!f) return <ConnectCard name={first} />;
  return (
    <div className="grid gap-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-sm text-muted">{todayLine(now)}</p>
          <h1 className="font-display text-[28px] font-semibold leading-tight tracking-tight lg:text-[32px]">{greeting(new Date(now), "parent")}, {first}</h1>
        </div>
        {families.length > 1 && (
          <Segmented value={f.id} onChange={(id) => setFamilyIndex(families.findIndex((x) => x.id === id))}
            options={families.map((x) => ({ value: x.id, label: <><span aria-hidden>{x.student.avatar}</span>{x.student.full_name.split(" ")[0]}</> }))} />
        )}
      </div>
      <CheckIn key={f.id} f={f} />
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
  const month = new Date().toLocaleDateString("en-IN", { month: "long" });
  const paidThisMonth = f.funding.some((x) => x.kind === "allowance" && new Date(x.created_at).getMonth() === new Date().getMonth());
  const shared = [f.sharing.meals && "meals", f.sharing.healthy && "healthy share", f.sharing.balance && "money left"].filter(Boolean).join(", ");

  useEffect(() => {
    let live = true;
    api<{ note: string; engine: string }>("/api/digest", { family_id: f.id }).then((n) => live && setNote(n)).catch(() => {});
    return () => { live = false; };
  }, [f.id, f.week_meals, f.balance]);

  return (
    <div className="grid gap-6 lg:grid-cols-[1.4fr_1fr] lg:items-start">
      <div className="card animate-rise overflow-hidden p-0">
        <div className="flex items-center gap-3 p-5">
          <EmojiAvatar emoji={f.student.avatar} size={52} />
          <div className="min-w-0">
            <div className="font-display text-xl font-semibold tracking-tight">{name}&apos;s week</div>
            <div className="truncate text-[13px] text-muted">Last 7 days{f.student.college ? ` · ${f.student.college}` : ""}</div>
          </div>
        </div>
        <div className="grid grid-cols-3 divide-x divide-line border-y border-line">
          <Stat label="Meals" value={f.week_meals ?? "–"} locked={!f.sharing.meals} />
          <Stat label="Healthy" value={f.week_healthy_pct == null ? "–" : `${f.week_healthy_pct}%`} locked={!f.sharing.healthy}
            tone={f.week_healthy_pct != null && f.week_healthy_pct >= 60 ? "ok" : undefined} />
          <Stat label="Money left" value={f.balance == null ? "–" : inr(f.balance)} locked={!f.sharing.balance} />
        </div>
        <div className="p-5">
          <div className="eyebrow">This week&apos;s note</div>
          {note ? <p className="mt-2 text-[15px] leading-relaxed text-ink-2">{note.note}</p> : <div className="skeleton mt-3 h-14" />}
          {note && <div className="mt-2 text-[11px] text-subtle">Written by {note.engine} from shared numbers only</div>}
          {f.streak != null && f.streak > 0 && (
            <div className="mt-4 inline-flex items-center gap-2 rounded-full bg-warn-soft px-3 py-1.5 text-sm font-medium text-[#8a5300]">
              <Flame className="size-4" aria-hidden />{f.streak} healthy meal{f.streak === 1 ? "" : "s"} in a row
            </div>
          )}
        </div>
        <p className="flex items-start gap-2 border-t border-line bg-sunken/50 px-5 py-3 text-xs text-muted">
          <Lock className="mt-px size-3.5 shrink-0" aria-hidden />
          <span>You never see what {name} ordered or where from. {name} shares: {shared || "nothing yet"}.</span>
        </p>
      </div>

      <div className="grid gap-4">
        {!paidThisMonth && (
          <div className="card animate-rise grid gap-4 p-5">
            <div className="flex items-start gap-3">
              <IconTile icon={CalendarDays} tone="accent" />
              <div>
                <div className="font-semibold">Set {name}&apos;s {month} allowance</div>
                <p className="mt-0.5 text-[13px] text-muted">{name} usually spends about {inr(f.monthly_need)} a month on food outside the mess.</p>
              </div>
            </div>
            <button className="btn w-full" onClick={() => setSheet("allowance")}>Pay allowance</button>
          </div>
        )}

        {pending.length > 0 && (
          <Link href="/app/requests" className="card animate-rise flex items-center gap-3 p-4 transition hover:bg-sunken/40">
            <IconTile icon={Inbox} tone="bad" />
            <span className="min-w-0 flex-1">
              <span className="num block text-[15px] font-semibold">{name} asked for {inr(pending[0].amount)}</span>
              <span className="block truncate text-[13px] text-muted">“{pending[0].reason}” · {timeAgo(pending[0].created_at)}</span>
            </span>
            <ChevronRight className="size-4 text-subtle" aria-hidden />
          </Link>
        )}

        {perDay != null && perDay < 120 && f.month_funded > 0 && (
          <Alert kind="warn">Money is getting tight: about {inr(perDay)} a day for {days} days. A small top-up would cover the rest of the month.</Alert>
        )}

        <Section title="Quick send">
          <div className="grid grid-cols-2 gap-3">
            <QuickSend icon={Plus} title="Top up" sub="Add to the allowance" onClick={() => setSheet("topup")} />
            <QuickSend icon={Gift} title="Send a treat" sub="With a short note" onClick={() => setSheet("treat")} />
          </div>
        </Section>
      </div>

      {sheet && (
        <PaySheet key={sheet} open onClose={() => setSheet(null)} familyId={f.id} kind={sheet}
          amount={sheet === "allowance" ? Math.round(f.monthly_need / 500) * 500 : sheet === "treat" ? 250 : 500}
          title={sheet === "allowance" ? `${name}'s monthly allowance` : sheet === "treat" ? `Send ${name} a treat` : `Top up ${name}'s allowance`} />
      )}
    </div>
  );
}

function QuickSend({ icon, title, sub, onClick }: { icon: Icon; title: string; sub: string; onClick: () => void }) {
  return (
    <button onClick={onClick} className="card tap grid gap-3 p-4 text-left transition hover:shadow-[0_0_0_1px_var(--color-line-strong),0_4px_12px_rgba(17,17,24,0.06)]">
      <IconTile icon={icon} tone="accent" />
      <span><span className="block text-sm font-semibold">{title}</span><span className="block text-xs text-muted">{sub}</span></span>
    </button>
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
    try { await api("/api/invite/claim", { code }); toast("Connected"); await refresh(); }
    catch (x) { setErr((x as Error).message); }
    setBusy(false);
  }
  return (
    <div className="mx-auto grid w-full max-w-md gap-6 pt-4">
      <h1 className="font-display text-[28px] font-semibold tracking-tight">Hi {name}</h1>
      <form onSubmit={connect} className="card grid gap-4 p-6">
        <IconTile icon={Link2} tone="accent" size={44} />
        <div>
          <h2 className="font-display text-lg font-semibold tracking-tight">Connect with your child</h2>
          <p className="mt-0.5 text-sm text-muted">Ask them to open WellFed, go to Family and tap Invite. Then enter the 8-letter code here.</p>
        </div>
        <input className="field text-center font-mono text-lg uppercase tracking-[0.3em]" maxLength={16} value={code}
          onChange={(e) => setCode(e.target.value.toUpperCase())} placeholder="ABCD1234" aria-label="Invite code" />
        {err && <Alert kind="err">{err}</Alert>}
        <button className="btn" disabled={busy || code.length < 4}>{busy ? <><Spinner /> Connecting…</> : "Connect"}</button>
      </form>
    </div>
  );
}
