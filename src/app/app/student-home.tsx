"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowRight, Camera, Eye, HandCoins, Leaf } from "lucide-react";
import { Bar, Food, Section, Stat, useNow } from "@/components/ui";
import { ART } from "@/lib/food-art";
import { forecast, greeting, inr, istDay, MONEY_STATUS, shortDate, todayBudget } from "@/lib/money";
import type { PlanResult } from "@/lib/planner";
import type { Profile, StudentFamily } from "@/lib/types";
import { PickCard, nowRequest, useCheckout, useCurfew } from "./checkout";
import { byGate } from "@/lib/curfew";
import { LedgerRow, cleanNote } from "./parts";
import { budgetSteps, getPicks } from "./picks";

const todayLine = (now: number) => new Date(now).toLocaleDateString("en-IN", { weekday: "long", day: "numeric", month: "short", timeZone: "Asia/Kolkata" });
const monthEnd = (now: number) => { const d = new Date(now); return shortDate(new Date(d.getFullYear(), d.getMonth() + 1, 0)); };
const sameDay = (iso: string, now: number) => istDay(iso) === istDay(now);

export default function StudentHome({ profile, family }: { profile: Profile; family: StudentFamily }) {
  const now = useNow();
  const first = profile.full_name.split(" ")[0];
  const parentName = family.parent?.full_name.split(" ")[0];
  const { days, spent: todaySpent, budget: perDay, left: leftToday, tomorrow } = todayBudget(family.balance, family.ledger, new Date(now));
  const fc = forecast(family.balance, family.ledger);
  const base = Math.max(family.monthly_allowance ?? 0, family.month.funded, family.balance, 1);
  const messToday = family.ledger.find((e) => e.kind === "mess" && sameDay(e.created_at, now));
  const latestNote = family.ledger.find((e) => (e.kind === "treat" || e.kind === "topup" || e.kind === "bonus") && now - Date.parse(e.created_at) < 3 * 86_400_000);
  const inStreak = family.streak % 5 || (family.streak > 0 ? 5 : 0);
  const weekHealthy = family.week.meals ? Math.round((100 * family.week.healthy) / family.week.meals) : null;
  const empty = family.balance === 0 && family.month.funded === 0;

  return (
    <div className="grid grid-cols-1 gap-6">
      <div>
        <span className="sticker bg-surface">{todayLine(now)}</span>
        <h1 className="mt-2 font-display text-[32px] font-extrabold leading-[1.05] tracking-tight lg:text-[40px]">{greeting(new Date(now))}, {first}</h1>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[1.45fr_1fr] lg:items-start">
        <div className="grid grid-cols-1 gap-6">
          {empty ? (
            <div className="card pop animate-rise relative overflow-hidden bg-sun-soft p-6">
              <Food src={ART.money} size={88} tile={false} className="animate-float absolute -right-2 -top-2" />
              <h2 className="max-w-[16rem] font-display text-2xl font-extrabold leading-tight tracking-tight">{family.parent ? `Waiting for ${parentName} to add your allowance` : "Your food wallet is empty"}</h2>
              <p className="mt-2 max-w-sm text-sm text-ink-2">
                {family.parent ? "It shows up here the moment it lands. Meanwhile, log mess meals to start a healthy streak."
                  : "Invite a parent to fund your monthly food allowance. It takes them a minute."}
              </p>
              {!family.parent && <Link href="/app/family" className="btn mt-5 w-full sm:w-fit">Invite a parent</Link>}
            </div>
          ) : (
            <MoneyCard balance={family.balance} days={days} leftToday={leftToday} todaySpent={todaySpent} perDay={perDay} tomorrow={tomorrow} base={base}
              lasts={fc.lasts} pace={fc.pace} runOut={fc.runOut} monthEnd={monthEnd(now)} />
          )}

          <TonightCard mess={messToday} />

          {family.balance >= 60 && <Picks family={family} veg={profile.veg} budget={budgetSteps(family).initial} />}

        </div>

        <div className="grid grid-cols-1 gap-6">
          {latestNote && (
            <div className="card animate-rise flex items-center gap-3 bg-pink-soft p-4">
              <Food src={latestNote.kind === "bonus" ? ART.party : ART.money} size={52} tone="pink" />
              <div className="min-w-0 flex-1 text-sm">
                <div className="font-bold">{latestNote.kind === "bonus" ? `Streak bonus: +${inr(latestNote.amount)}` : `${parentName ?? "Your parent"} sent ${inr(latestNote.amount)}`}</div>
                {latestNote.kind === "bonus" ? <div className="text-ink-2">From {parentName ?? "home"}, for 5 healthy meals</div>
                  : cleanNote(latestNote.note) && <div className="line-clamp-2 text-ink-2">“{cleanNote(latestNote.note)}”</div>}
              </div>
            </div>
          )}

          <div className="card relative overflow-hidden p-5">
            <div className="flex items-center gap-3">
              <Food src={ART.fire} size={52} tone={family.streak > 0 ? "sun" : "neutral"} className={family.streak > 0 ? "" : "grayscale"} />
              <div className="min-w-0">
                <div className="font-display text-lg font-extrabold leading-tight">{family.streak > 0 ? `${family.streak} healthy in a row` : "Start a healthy streak"}</div>
                <div className="text-[13px] text-muted">
                  {family.healthy_bonus > 0 ? `${5 - inStreak || 5} more to ${parentName ? `${parentName}'s` : "the"} next ${inr(family.healthy_bonus)} bonus` : "Good mess meals and healthy orders both count."}
                </div>
              </div>
            </div>
            <div className="mt-4 grid grid-cols-5 gap-1.5" aria-label={`${inStreak} of 5 towards the next bonus`}>
              {Array.from({ length: 5 }).map((_, i) => (
                <span key={i} className={`grid h-8 place-items-center rounded-lg border-2 border-ink text-xs font-extrabold transition-colors ${i < inStreak ? "bg-sun" : "bg-surface text-subtle"}`}>
                  {i === 4 ? "₹" : i + 1}
                </span>
              ))}
            </div>
          </div>

          <Section title="This week">
            <div className="card overflow-hidden p-0">
              <div className="grid grid-cols-2 divide-x-2 divide-ink">
                <Stat label="Meals logged" value={family.week.meals} />
                <Stat label="Healthy" value={weekHealthy == null ? "–" : `${weekHealthy}%`} tone={weekHealthy != null && weekHealthy >= 60 ? "ok" : undefined} />
              </div>
              <div className="grid grid-cols-2 divide-x-2 divide-ink border-t-2 border-ink">
                <Stat label="Mess meals" value={family.week.mess} />
                <Stat label="On delivery" value={inr(family.week.spent)} />
              </div>
            </div>
          </Section>

          {family.parent && <ParentSees family={family} parentName={parentName!} />}

          {!empty && (
            <Link href={family.parent ? "/app/wallet?ask=1" : "/app/family"} className="card press flex items-center gap-3 p-4 hover:bg-sunken">
              <span className="grid size-11 shrink-0 place-items-center rounded-xl border-[1.5px] border-ink bg-sky-soft"><HandCoins className="size-5" strokeWidth={2.2} /></span>
              <span className="min-w-0 flex-1">
                <span className="block font-bold">{family.parent ? `Ask ${parentName} for a top-up` : "Invite a parent"}</span>
                {!fc.lasts && <span className="block text-[13px] font-semibold text-bad">On pace to run short this month</span>}
              </span>
              <ArrowRight className="size-5" strokeWidth={2.4} />
            </Link>
          )}
        </div>
      </div>

      {family.ledger.length > 0 && (
        <Section title="Recent activity" action={<Link href="/app/wallet" className="link">See all</Link>}>
          <ul className="group-list lg:grid lg:grid-cols-2 lg:divide-y-0 lg:[&>li]:border-b-[1.5px] lg:[&>li]:border-line lg:[&>li:nth-child(odd)]:border-r-[1.5px] lg:[&>li:nth-last-child(-n+2)]:border-b-0">
            {family.ledger.slice(0, family.ledger.length > 1 ? Math.min(6, family.ledger.length - (family.ledger.length % 2)) : 1).map((e) => <LedgerRow key={e.id} e={e} />)}
          </ul>
        </Section>
      )}
    </div>
  );
}

function MoneyCard({ balance, days, leftToday, todaySpent, perDay, tomorrow, base, lasts, pace, runOut, monthEnd }: {
  balance: number; days: number; leftToday: number; todaySpent: number; perDay: number; tomorrow: number; base: number; lasts: boolean; pace: number; runOut: Date | null; monthEnd: string;
}) {
  const used = leftToday === 0 && todaySpent > 0;
  return (
    <div className="card pop animate-rise relative overflow-hidden bg-lime p-6">
      <Food src={ART.money} size={92} tile={false} className="animate-float pointer-events-none absolute -right-1 -top-1" />
      <div className="eyebrow text-ink">{used ? "Today's budget is used" : "Safe to spend today"}</div>
      <div className="num mt-2 font-display text-[3.6rem] font-extrabold leading-none tracking-tight">{inr(used ? balance : leftToday)}</div>
      <p className="num mt-2 text-sm font-semibold text-ink-2">
        {used ? `left for the month · ${inr(todaySpent)} spent today${days > 1 ? `, ${inr(tomorrow)} a day from tomorrow` : ""}`
          : `${inr(balance)} left · ${days} day${days === 1 ? "" : "s"} to go${todaySpent > 0 ? ` · ${inr(todaySpent)} spent today` : ""}`}
      </p>
      <Bar value={balance / base} tone={lasts ? "neutral" : "bad"} className="mt-5 h-3.5" />
      <p className={`mt-3 text-sm font-semibold ${lasts ? "text-ink" : "text-bad"}`}>
        {pace === 0 ? "No deliveries this week. Your allowance is resting."
          : lasts ? `On track to last till ${monthEnd} at ${inr(pace)} a day.`
          : `At ${inr(pace)} a day this runs out on ${shortDate(runOut!)}. Keep it under ${inr(perDay)} a day.`}
      </p>
    </div>
  );
}

function TonightCard({ mess }: { mess?: StudentFamily["ledger"][number] }) {
  if (mess) {
    const title = mess.details?.title ?? "Mess meal";
    return (
      <Link href="/app/scan" className="card press flex items-center gap-4 bg-sky-soft p-4">
        <Food src={ART.mess} size={64} tone="sky" />
        <span className="min-w-0 flex-1">
          <span className="eyebrow text-ink">Today at the mess</span>
          <span className="mt-0.5 block truncate font-display text-lg font-bold leading-tight">{title.replace(/^Mess:\s*/, "")}</span>
          <span className="mt-1 flex items-center gap-1.5 text-[13px] font-semibold text-ink-2">
            {mess.healthy ? <><Leaf className="size-3.5 text-ok" aria-hidden />Healthy · ₹0 spent</> : "₹0 spent"}
          </span>
        </span>
      </Link>
    );
  }
  return (
    <Link href="/app/scan" className="card pop-sm press relative flex items-center gap-4 overflow-hidden bg-sky-soft p-5">
      <span className="min-w-0 flex-1">
        <span className="block font-display text-xl font-extrabold leading-tight tracking-tight">What&apos;s at the mess tonight?</span>
        <span className="mt-3 inline-flex h-10 items-center gap-2 rounded-xl border-2 border-ink bg-ink px-4 text-sm font-bold text-white"><Camera className="size-4" strokeWidth={2.4} />Scan the mess</span>
      </span>
      <Food src={ART.camera} size={88} tile={false} className="animate-float shrink-0" />
    </Link>
  );
}

// A few ready-to-order picks for this time of day, from the same planner as the Order tab.
function Picks({ family, veg, budget }: { family: StudentFamily; veg: boolean; budget: number }) {
  const [plan, setPlan] = useState<PlanResult | null>(null);
  const [failed, setFailed] = useState(false);
  const req = nowRequest();
  const checkout = useCheckout(family);
  const curfew = useCurfew();

  useEffect(() => {
    let live = true;
    // Same query as Order's "Right now", so opening Order after Home is instant.
    getPicks({ request: req.text, veg, budget }).then((r) => { if (live) setPlan(r); }, () => { if (live) setFailed(true); });
    return () => { live = false; };
  }, [req.text, veg, budget]);

  if (failed) return null;
  return (
    <Section title={<>{req.label} <span className="num text-muted">under {inr(budget)}</span></>} action={<Link href="/app/order" className="link">More</Link>}>
      <div className="-mx-4 flex snap-x gap-3 overflow-x-auto px-4 pb-2 pt-0.5 no-scrollbar lg:mx-0 lg:grid lg:grid-cols-3 lg:overflow-visible lg:px-0">
        {plan ? (plan.suggestions.length ? byGate(plan.suggestions, curfew).map((s, i) => <PickCard key={s.id} s={s} i={i} compact busy={checkout.busy} onOrder={checkout.start} />)
          : <p className="px-1 text-sm text-muted">Nothing fits under {inr(budget)} right now. <Link href="/app/order" className="link">Browse more</Link></p>)
          : [0, 1, 2].map((i) => <div key={i} className="skeleton h-[204px] w-[170px] shrink-0 lg:w-auto" />)}
      </div>
      {checkout.sheets}
    </Section>
  );
}

// What the parent sees right now, so the student never has to wonder.
function ParentSees({ family, parentName }: { family: StudentFamily; parentName: string }) {
  const money = MONEY_STATUS[family.money_status];
  const extra = [family.sharing.meals && `${family.last_week.meals} meals`, family.sharing.healthy && `${family.last_week.healthy} healthy meals`,
    family.sharing.balance && `${inr(family.balance)} left`].filter(Boolean).join(" · ");
  return (
    <Link href="/app/family" className="card press flex items-center gap-3 p-4 hover:bg-sunken">
      <span className="grid size-11 shrink-0 place-items-center rounded-xl border-[1.5px] border-ink bg-grape-soft"><Eye className="size-5" strokeWidth={2.2} /></span>
      <span className="min-w-0 flex-1">
        <span className="block font-bold">What {parentName} sees</span>
        <span className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-[13px] text-muted">
          <span className={`sticker px-2 py-0 text-[11px] ${money.tone}`}>{money.label}</span>
          <span>{extra || "Nothing about your meals"}</span>
        </span>
      </span>
      <ArrowRight className="size-5" strokeWidth={2.4} />
    </Link>
  );
}
