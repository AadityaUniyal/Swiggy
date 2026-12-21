"use client";

import Link from "next/link";
import { Flame, Gift, HandCoins, ScanLine, Trophy, UtensilsCrossed, Wallet } from "lucide-react";
import { Bar, IconTile, Section, Stat, useNow, type Icon } from "@/components/ui";
import { daysLeftInMonth, forecast, greeting, inr, safePerDay, shortDate } from "@/lib/money";
import type { Profile, StudentFamily } from "@/lib/types";
import { LedgerRow } from "./parts";

const todayLine = (now: number) => new Date(now).toLocaleDateString("en-IN", { weekday: "long", day: "numeric", month: "long", timeZone: "Asia/Kolkata" });
const monthEnd = (now: number) => { const d = new Date(now); return shortDate(new Date(d.getFullYear(), d.getMonth() + 1, 0)); };

export default function StudentHome({ profile, family }: { profile: Profile; family: StudentFamily }) {
  const now = useNow();
  const first = profile.full_name.split(" ")[0];
  const parentName = family.parent?.full_name.split(" ")[0];
  const days = daysLeftInMonth();
  const perDay = safePerDay(family.balance, days);
  const fc = forecast(family.balance, family.ledger);
  const base = Math.max(family.monthly_allowance ?? 0, family.month.funded, family.balance, 1);
  const todaySpent = family.ledger.filter((e) => e.kind === "meal" && new Date(e.created_at).toDateString() === new Date(now).toDateString()).reduce((s, e) => s - e.amount, 0);
  const leftToday = Math.max(0, perDay - todaySpent);
  const latestNote = family.ledger.find((e) => (e.kind === "treat" || e.kind === "topup" || e.kind === "bonus") && now - Date.parse(e.created_at) < 3 * 86_400_000);
  const toBonus = family.healthy_bonus > 0 ? 5 - (family.streak % 5) : null;
  const weekHealthy = family.week.meals ? Math.round((100 * family.week.healthy) / family.week.meals) : null;
  const empty = family.balance === 0 && family.month.funded === 0;

  return (
    <div className="grid gap-6">
      <div>
        <p className="text-sm text-muted">{todayLine(now)}</p>
        <h1 className="font-display text-[28px] font-semibold leading-tight tracking-tight lg:text-[32px]">{greeting(new Date(now))}, {first}</h1>
      </div>

      <div className="grid gap-6 lg:grid-cols-[1.4fr_1fr] lg:items-start">
        <div className="grid gap-6">
          {empty ? (
            <div className="card animate-rise grid gap-4 p-6">
              <IconTile icon={Wallet} tone="accent" size={44} />
              <div>
                <h2 className="font-display text-xl font-semibold tracking-tight">{family.parent ? `Waiting for ${parentName} to add your allowance` : "Your food wallet is empty"}</h2>
                <p className="mt-1 text-sm text-muted">
                  {family.parent ? "It shows up here the moment it lands. Meanwhile, log mess meals to start a healthy streak."
                    : "Invite a parent to fund your monthly food allowance. It takes them a minute."}
                </p>
              </div>
              {!family.parent && <Link href="/app/family" className="btn w-full sm:w-fit">Invite a parent</Link>}
            </div>
          ) : (
            <div className="card animate-rise p-6">
              <div className="eyebrow">Safe to spend today</div>
              <div className="num mt-2 font-display text-[3.4rem] font-semibold leading-none tracking-tight">{inr(leftToday)}</div>
              <p className="num mt-2 text-sm text-muted">
                {inr(family.balance)} left · {days} day{days === 1 ? "" : "s"} to go{todaySpent > 0 ? ` · ${inr(todaySpent)} spent today` : ""}
              </p>
              <Bar value={family.balance / base} tone={fc.lasts ? "accent" : "bad"} className="mt-5 h-2" />
              <div className="mt-4 flex items-start gap-2 text-sm">
                <span className={`mt-1.5 size-2 shrink-0 rounded-full ${fc.pace === 0 ? "bg-subtle" : fc.lasts ? "bg-ok" : "bg-bad"}`} aria-hidden />
                <span className={fc.lasts ? "text-ink-2" : "text-bad"}>
                  {fc.pace === 0 ? "No deliveries this week. Your allowance is resting."
                    : fc.lasts ? `On track to last till ${monthEnd(now)} at ${inr(fc.pace)} a day.`
                    : `At ${inr(fc.pace)} a day this runs out on ${shortDate(fc.runOut!)}. Keep it under ${inr(perDay)} a day.`}
                </span>
              </div>
            </div>
          )}

          <div className="grid grid-cols-3 gap-3">
            <Action href="/app/scan" icon={ScanLine} label="Scan mess" hint="Is it worth it?" />
            <Action href="/app/order" icon={UtensilsCrossed} label="Order food" hint="Within budget" />
            <Action href={family.parent ? "/app/wallet?ask=1" : "/app/family"} icon={HandCoins} label="Top-up" hint={parentName ? `Ask ${parentName}` : "Invite first"} />
          </div>

          {latestNote && (
            <div className="card animate-rise flex items-center gap-3 p-4">
              <IconTile icon={latestNote.kind === "bonus" ? Trophy : Gift} tone={latestNote.kind === "bonus" ? "ok" : "accent"} />
              <div className="min-w-0 flex-1 text-sm">
                <div className="font-semibold">{latestNote.kind === "bonus" ? `Streak bonus: +${inr(latestNote.amount)}` : `${parentName ?? "Your parent"} sent ${inr(latestNote.amount)}`}</div>
                {latestNote.note && <div className="truncate text-muted">“{latestNote.note}”</div>}
              </div>
            </div>
          )}

          {family.ledger.length > 0 && (
            <Section title="Recent activity" action={<Link href="/app/wallet" className="link">See all</Link>} className="max-lg:order-last">
              <ul className="group-list">{family.ledger.slice(0, 5).map((e) => <LedgerRow key={e.id} e={e} />)}</ul>
            </Section>
          )}
        </div>

        <div className="grid gap-6">
          <div className="card p-5">
            <div className="flex items-center gap-3">
              <IconTile icon={Flame} tone={family.streak > 0 ? "warn" : "neutral"} />
              <div className="min-w-0">
                <div className="font-semibold">{family.streak > 0 ? `${family.streak} healthy meal${family.streak === 1 ? "" : "s"} in a row` : "Start a healthy streak"}</div>
                <div className="text-[13px] text-muted">
                  {toBonus != null ? `${toBonus} more for a ${inr(family.healthy_bonus)} bonus from ${parentName}` : "Good mess meals and healthy orders both count."}
                </div>
              </div>
            </div>
            <div className="mt-4 flex gap-1.5" aria-label={`${family.streak % 5} of 5 towards the next bonus`}>
              {Array.from({ length: 5 }).map((_, i) => (
                <span key={i} className={`h-1.5 flex-1 rounded-full transition-colors ${i < family.streak % 5 || (family.streak > 0 && family.streak % 5 === 0) ? "bg-warn" : "bg-sunken"}`} />
              ))}
            </div>
          </div>

          <Section title="This week">
            <div className="card overflow-hidden p-0">
              <div className="grid grid-cols-2 divide-x divide-line">
                <Stat label="Meals logged" value={family.week.meals} />
                <Stat label="Healthy" value={weekHealthy == null ? "–" : `${weekHealthy}%`} tone={weekHealthy != null && weekHealthy >= 60 ? "ok" : undefined} />
              </div>
              <div className="grid grid-cols-2 divide-x divide-line border-t border-line">
                <Stat label="Mess meals" value={family.week.mess} sub="₹0 each" />
                <Stat label="On delivery" value={inr(family.week.spent)} />
              </div>
            </div>
          </Section>
        </div>
      </div>
    </div>
  );
}

function Action({ href, icon, label, hint }: { href: string; icon: Icon; label: string; hint: string }) {
  return (
    <Link href={href} className="card tap grid gap-3 p-4 transition hover:shadow-[0_0_0_1px_var(--color-line-strong),0_4px_12px_rgba(17,17,24,0.06)]">
      <IconTile icon={icon} tone="accent" />
      <span>
        <span className="block text-sm font-semibold leading-tight">{label}</span>
        <span className="block truncate text-xs text-muted">{hint}</span>
      </span>
    </Link>
  );
}
