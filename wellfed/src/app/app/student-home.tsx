"use client";

import Link from "next/link";
import { EmojiAvatar } from "@/components/brand";
import { Ring, useNow } from "@/components/ui";
import { daysLeftInMonth, forecast, greeting, inr, safePerDay, shortDate } from "@/lib/money";
import type { Profile, StudentFamily } from "@/lib/types";
import { LedgerRow, Section, Tile } from "./parts";

export default function StudentHome({ profile, family }: { profile: Profile; family: StudentFamily }) {
  const now = useNow();
  const first = profile.full_name.split(" ")[0];
  const days = daysLeftInMonth();
  const perDay = safePerDay(family.balance, days);
  const fc = forecast(family.balance, family.ledger);
  const base = Math.max(family.monthly_allowance ?? 0, family.month.funded, family.balance, 1);
  const todaySpent = family.ledger.filter((e) => e.kind === "meal" && new Date(e.created_at).toDateString() === new Date(now).toDateString()).reduce((s, e) => s - e.amount, 0);
  const leftToday = Math.max(0, perDay - todaySpent);
  const latestNote = family.ledger.find((e) => (e.kind === "treat" || e.kind === "topup" || e.kind === "bonus") && now - Date.parse(e.created_at) < 3 * 86_400_000);
  const parentName = family.parent?.full_name.split(" ")[0];
  const toBonus = family.healthy_bonus > 0 ? 5 - (family.streak % 5) : null;
  const weekHealthy = family.week.meals ? Math.round((100 * family.week.healthy) / family.week.meals) : null;

  return (
    <div className="grid gap-6">
      <div className="flex items-center gap-3 pt-2">
        <EmojiAvatar emoji={profile.avatar} role="student" size={48} />
        <div>
          <p className="text-sm text-muted">{greeting()},</p>
          <h1 className="font-display text-2xl font-extrabold leading-tight">{first} 👋</h1>
        </div>
      </div>

      {/* Money hero */}
      {family.balance === 0 && family.month.funded === 0 ? (
        <div className="card animate-rise bg-gradient-to-br from-turmeric-soft to-white">
          <div className="text-4xl">🪙</div>
          <h2 className="mt-2 font-display text-xl font-bold">{family.parent ? `Waiting for ${parentName} to add your allowance` : "Your wallet is empty for now"}</h2>
          <p className="mt-1 text-sm text-muted">
            {family.parent ? "We'll show it here the moment it lands. Meanwhile, log your mess meals to start a healthy streak."
              : "Invite a parent to fund your food allowance. It takes them a minute and no app download."}
          </p>
          {!family.parent && <Link href="/app/family" className="btn mt-4 w-full">Invite a parent</Link>}
        </div>
      ) : (
        <div className="animate-rise relative overflow-hidden rounded-[2rem] bg-ink p-5 text-white">
          <div aria-hidden className="absolute -right-16 -top-16 size-48 rounded-full bg-leaf/40 blur-2xl" />
          <div className="relative flex items-center gap-5">
            <Ring value={family.balance / base} size={124} stroke={11} color="var(--color-mint)" track="rgba(255,255,255,.12)">
              <div>
                <div className="text-[10px] uppercase tracking-wider text-white/60">left</div>
                <div className="font-display text-xl font-extrabold">{inr(family.balance)}</div>
              </div>
            </Ring>
            <div className="min-w-0">
              <div className="text-xs text-white/60">Safe to spend today</div>
              <div className="font-display text-4xl font-extrabold text-turmeric">{inr(leftToday)}</div>
              <div className="text-xs text-white/70">{todaySpent > 0 ? `${inr(todaySpent)} spent today · ` : ""}{days} days to go</div>
            </div>
          </div>
          <div className={`relative mt-4 rounded-2xl px-3 py-2 text-sm ${fc.lasts ? "bg-white/10" : "bg-berry/90"}`}>
            {fc.pace === 0 ? "No orders this week. Your allowance is resting easy 😌"
              : fc.lasts ? `✅ At ${inr(fc.pace)}/day you'll make it to month end.`
              : `⚠️ At ${inr(fc.pace)}/day this runs out on ${shortDate(fc.runOut!)}. Keep it under ${inr(perDay)}/day.`}
          </div>
        </div>
      )}

      {latestNote && (
        <div className="card animate-pop flex items-center gap-3 border-turmeric bg-turmeric-soft/60">
          <span className="text-3xl">{latestNote.kind === "bonus" ? "🏆" : "💌"}</span>
          <div className="text-sm">
            <b>{latestNote.kind === "bonus" ? `Streak bonus +${inr(latestNote.amount)}!` : `${parentName ?? "Your parent"} sent ${inr(latestNote.amount)}`}</b>
            {latestNote.note && <div className="text-muted">“{latestNote.note}”</div>}
          </div>
        </div>
      )}

      {/* Tonight's call */}
      <Link href="/app/eat" className="group relative overflow-hidden rounded-[2rem] bg-leaf p-5 text-white tap">
        <div aria-hidden className="absolute -bottom-6 -right-2 text-8xl opacity-90 transition group-hover:rotate-6">🍛</div>
        <div className="text-xs font-semibold uppercase tracking-wider text-white/70">Tonight&apos;s call</div>
        <div className="mt-1 max-w-[70%] font-display text-2xl font-extrabold leading-tight">Mess or Swiggy? Snap the menu, we&apos;ll decide.</div>
        <div className="mt-3 inline-flex items-center gap-1 rounded-full bg-white/15 px-3 py-1 text-sm font-semibold">Check now →</div>
      </Link>

      {/* Streak */}
      <div className="card flex items-center gap-4">
        <div className="grid size-16 shrink-0 place-items-center rounded-3xl bg-turmeric-soft text-3xl">{family.streak > 0 ? "🔥" : "🌱"}</div>
        <div className="min-w-0 flex-1">
          <div className="font-display text-lg font-bold">{family.streak > 0 ? `${family.streak} healthy meal${family.streak === 1 ? "" : "s"} in a row` : "Start a healthy streak"}</div>
          {toBonus != null ? (
            <>
              <div className="text-sm text-muted">{toBonus} more for a {inr(family.healthy_bonus)} bonus from {parentName}</div>
              <div className="mt-2 flex gap-1">{Array.from({ length: 5 }).map((_, i) => <span key={i} className={`h-2 flex-1 rounded-full ${i < family.streak % 5 ? "bg-leaf" : "bg-line"}`} />)}</div>
            </>
          ) : <div className="text-sm text-muted">Healthy mess meals and orders both count.</div>}
        </div>
      </div>

      <Section title="This week">
        <div className="grid grid-cols-2 gap-3">
          <Tile value={family.week.meals} label="meals logged" tone="leaf" />
          <Tile value={weekHealthy == null ? "–" : `${weekHealthy}%`} label="healthy picks" tone="turmeric" />
          <Tile value={family.week.mess} label="mess meals (₹0)" tone="sky" />
          <Tile value={inr(family.week.spent)} label="spent on orders" />
        </div>
      </Section>

      {family.ledger.length > 0 && (
        <Section title="Recent" action={<Link href="/app/wallet" className="text-sm font-semibold text-leaf">See all</Link>}>
          <ul className="card divide-y divide-line py-1">{family.ledger.slice(0, 4).map((e) => <LedgerRow key={e.id} e={e} />)}</ul>
        </Section>
      )}
    </div>
  );
}
