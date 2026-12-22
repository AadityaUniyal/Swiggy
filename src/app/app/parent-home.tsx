"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { ArrowRight, Flame, Gift, Inbox, Link2, Lock, Plus, Sparkles } from "lucide-react";
import { EmojiAvatar } from "@/components/brand";
import { Alert, Bar, Food, IconTile, Section, Segmented, Spinner, api, useNow, type Icon, type Tone } from "@/components/ui";
import { ART } from "@/lib/food-art";
import { daysLeftInMonth, greeting, inr, MONEY_STATUS, safePerDay, timeAgo, weekRange } from "@/lib/money";
import type { ParentFamily, Profile } from "@/lib/types";
import { useApp } from "./app-context";
import { LedgerRow, PaySheet } from "./parts";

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
          <span className="sticker bg-pink-soft">{todayLine(now)}</span>
          <h1 className="mt-2 font-display text-[32px] font-extrabold leading-[1.05] tracking-tight lg:text-[40px]">{greeting(new Date(now), "parent")}, {first}</h1>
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

function BigStat({ label, value, sub, tone }: { label: string; value: React.ReactNode; sub?: string; tone: string }) {
  return (
    <div className={`min-w-0 rounded-2xl border-2 border-ink p-3 ${tone}`}>
      <div className="text-[11px] font-bold uppercase tracking-wide text-ink/70">{label}</div>
      <div className="num mt-1 font-display text-[22px] font-extrabold leading-none tracking-tight sm:text-[26px] lg:text-[22px] 2xl:text-[28px]">{value}</div>
      {sub && <div className="mt-1 text-[12px] font-semibold text-ink/70">{sub}</div>}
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
  const month = new Date().toLocaleDateString("en-IN", { month: "long", timeZone: "Asia/Kolkata" });
  const paidThisMonth = f.month_funded > 0;
  const money = MONEY_STATUS[f.money_status];
  const stats = [
    f.week.meals != null && <BigStat key="m" label="Meals" value={f.week.meals} sub={f.week.mess ? `${f.week.mess} at the mess` : undefined} tone="bg-sun-soft" />,
    f.week.healthy != null && <BigStat key="h" label="Healthy meals" value={f.week.healthy} tone="bg-lime-soft" />,
  ].filter(Boolean);

  // The note is about last week, so it's written once per week, not on every change.
  useEffect(() => {
    let live = true;
    api<{ note: string; engine: string }>("/api/digest", { family_id: f.id }).then((n) => live && setNote(n)).catch(() => {});
    return () => { live = false; };
  }, [f.id, f.week.start]);

  return (
    <div className="grid gap-6 lg:grid-cols-[1.2fr_1fr] lg:items-start">
      <div className="card pop animate-rise relative overflow-hidden p-0">
        <div className="flex items-center gap-3 border-b-2 border-ink bg-pink-soft p-5">
          <EmojiAvatar emoji={f.student.avatar} role="student" size={56} />
          <div className="min-w-0 flex-1">
            <div className="font-display text-[22px] font-extrabold leading-tight tracking-tight">{name}&apos;s week</div>
            <div className="text-[13px] font-medium leading-snug text-ink/70">{weekRange(f.week.start, f.week.end)} · next check-in Monday</div>
          </div>
          <Food src={ART.mess} size={52} tile={false} className="animate-float" />
        </div>
        <div className="grid gap-2 p-4">
          <div className={`rounded-2xl border-2 border-ink p-4 ${money.tone}`}>
            <div className="text-[11px] font-bold uppercase tracking-wide text-ink/70">Money for {month}</div>
            <div className="mt-1 flex flex-wrap items-baseline gap-x-3 gap-y-1">
              <span className="font-display text-[26px] font-extrabold leading-none tracking-tight">{money.label}</span>
              {f.balance != null && <span className="num text-[15px] font-bold">{inr(f.balance)} left</span>}
            </div>
            <p className="mt-1.5 text-[13px] font-medium text-ink/80">{money.line(name)}</p>
          </div>
          {stats.length > 0 && <div className={`grid gap-2 ${stats.length > 1 ? "grid-cols-2" : ""}`}>{stats}</div>}
        </div>
        <div className="px-5 pb-5">
          <div className="eyebrow flex items-center gap-1.5"><Sparkles className="size-3.5" aria-hidden />This week&apos;s note</div>
          {note ? <p className="mt-2 text-[15px] leading-relaxed text-ink-2">{note.note}</p> : <div className="skeleton mt-3 h-14" />}
        </div>
        <p className="flex items-start gap-2 border-t-2 border-ink bg-sunken px-5 py-3 text-xs font-medium text-muted">
          <Lock className="mt-px size-3.5 shrink-0" aria-hidden />
          <span>{name} chooses what to share. You never see what, where or when they ate.</span>
        </p>
      </div>

      <div className="grid gap-4">
        {!paidThisMonth && (
          <div className="card animate-rise grid gap-4 bg-pink-soft p-5">
            <div className="flex items-start gap-3">
              <Food src={ART.money} size={48} tone="pink" />
              <div>
                <div className="font-display text-lg font-extrabold leading-tight tracking-tight">Set {name}&apos;s {month} allowance</div>
                <p className="mt-1 text-[13px] text-ink-2">{name} usually spends about {inr(f.monthly_need)} a month on food outside the mess.</p>
              </div>
            </div>
            <button className="btn w-full" onClick={() => setSheet("allowance")}>Pay allowance <ArrowRight className="size-4" /></button>
          </div>
        )}

        {pending.length > 0 && (
          <Link href="/app/requests" className="card pop-sm press animate-rise flex items-center gap-3 p-4">
            <IconTile icon={Inbox} tone="pink" />
            <span className="min-w-0 flex-1">
              <span className="num block text-[15px] font-bold">{name} asked for {inr(pending[0].amount)}</span>
              <span className="block truncate text-[13px] text-muted">{pending[0].reason ? `“${pending[0].reason}” · ` : ""}{timeAgo(pending[0].created_at)}</span>
            </span>
            <span className="sticker bg-pink">Review</span>
          </Link>
        )}

        {(f.money_status === "tight" || f.money_status === "low") && (
          <Alert kind="warn">{money.line(name)} A small top-up would cover the rest of {month}.</Alert>
        )}

        <Section title="Quick send">
          <div className="grid grid-cols-2 gap-3">
            <QuickSend icon={Plus} tone="sky" title="Top up" onClick={() => setSheet("topup")} />
            <QuickSend icon={Gift} tone="pink" title="Send a treat" onClick={() => setSheet("treat")} />
          </div>
        </Section>
        <MonthCard f={f} name={name} month={month} days={days} perDay={perDay} />

        {f.funding.length > 0 && (
          <Section title="Recent" action={<Link href="/app/pay" className="link">See all</Link>}>
            <ul className="group-list">{f.funding.slice(0, 4).map((x, i) => <LedgerRow key={`${x.created_at}-${i}`} e={x} privateView={false} />)}</ul>
          </Section>
        )}
      </div>

      {sheet && (
        <PaySheet key={sheet} open onClose={() => setSheet(null)} familyId={f.id} kind={sheet}
          amount={sheet === "allowance" ? Math.round(f.monthly_need / 500) * 500 : sheet === "treat" ? 250 : 500}
          title={sheet === "allowance" ? `${name}'s monthly allowance` : sheet === "treat" ? `Send ${name} a treat` : `Top up ${name}'s allowance`} />
      )}
    </div>
  );
}

// What the parent has sent this month and, if shared, what is left of it.
function MonthCard({ f, name, month, days, perDay }: { f: ParentFamily; name: string; month: string; days: number; perDay: number | null }) {
  const base = Math.max(f.month_funded, f.balance ?? 0, 1);
  return (
    <div className="card grid gap-4 p-5">
      <div className="flex items-baseline justify-between gap-3">
        <h2 className="font-display text-lg font-bold">{month}</h2>
        <Link href="/app/pay" className="link text-sm">Manage</Link>
      </div>
      <div className="grid grid-cols-2 gap-3">
        <div>
          <div className="text-[12px] font-semibold text-muted">You sent</div>
          <div className="num font-display text-[26px] font-extrabold leading-tight tracking-tight">{inr(f.month_funded)}</div>
        </div>
        <div>
          <div className="text-[12px] font-semibold text-muted">{f.balance == null ? "Money" : `${name} has left`}</div>
          <div className="num font-display text-[26px] font-extrabold leading-tight tracking-tight">
            {f.balance == null ? <span className="text-xl">{MONEY_STATUS[f.money_status].label}</span> : inr(f.balance)}
          </div>
        </div>
      </div>
      {f.balance != null && (
        <div>
          <Bar value={f.balance / base} tone="lime" className="h-3" />
          <p className="num mt-2 text-[13px] font-semibold text-ink-2">About {inr(perDay ?? 0)} a day for {days} day{days === 1 ? "" : "s"}</p>
        </div>
      )}
      <div className="flex items-center gap-2 border-t-[1.5px] border-line pt-3 text-[13px] font-semibold">
        <Flame className="size-4 shrink-0" aria-hidden />
        {f.healthy_bonus > 0 ? <span>Healthy bonus: <span className="num">{inr(f.healthy_bonus)}</span> every 5 healthy meals in a row</span> : <span className="text-muted">Healthy bonus is off</span>}
      </div>
    </div>
  );
}

function QuickSend({ icon, tone, title, onClick }: { icon: Icon; tone: Tone; title: string; onClick: () => void }) {
  return (
    <button onClick={onClick} className="card pop-sm press grid gap-3 p-4 text-left">
      <IconTile icon={icon} tone={tone} />
      <span className="block text-[15px] font-bold">{title}</span>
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
      <h1 className="font-display text-[34px] font-extrabold leading-[1.05] tracking-tight">Hi {name}</h1>
      <form onSubmit={connect} className="card pop relative grid gap-4 overflow-hidden p-6">
        <Food src={ART.party} size={64} tile={false} className="animate-float absolute -right-1 -top-1 rotate-12" />
        <IconTile icon={Link2} tone="pink" size={48} />
        <div>
          <h2 className="font-display text-xl font-extrabold tracking-tight">Connect with your child</h2>
          <p className="mt-1 text-sm text-muted">Ask them to open WellFed, go to Family and tap Invite. Then enter the 8-letter code here.</p>
        </div>
        <input className="field text-center font-mono text-lg font-bold uppercase tracking-[0.3em]" maxLength={16} value={code}
          onChange={(e) => setCode(e.target.value.toUpperCase())} placeholder="ABCD1234" aria-label="Invite code" />
        {err && <Alert kind="err">{err}</Alert>}
        <button className="btn" disabled={busy || code.length < 4}>{busy ? <><Spinner /> Connecting…</> : "Connect"}</button>
      </form>
    </div>
  );
}
