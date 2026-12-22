"use client";

import { Suspense, useState } from "react";
import { useSearchParams } from "next/navigation";
import { Check, Copy, Gauge, Leaf, MessageCircle, ShieldCheck, Users, UtensilsCrossed, WalletMinimal } from "lucide-react";
import { EmojiAvatar } from "@/components/brand";
import { Alert, Empty, Food, PageHeader, Section, Spinner, Stat, Toggle, api } from "@/components/ui";
import { ART } from "@/lib/food-art";
import { cleanNote } from "../parts";
import { inr, MONEY_STATUS, timeAgo, weekRange } from "@/lib/money";
import type { Sharing, StudentFamily } from "@/lib/types";
import { useApp } from "../app-context";

export default function FamilyPage() {
  return <Suspense><Family /></Suspense>;
}

function Family() {
  const { me } = useApp();
  const welcome = useSearchParams().get("welcome") === "1";
  const f = me?.family;
  if (!f || !me?.profile) return <Empty icon={Users} title="Family is for students" body="Parents see their child on the Home tab." />;
  const first = me.profile.full_name.split(" ")[0];
  const parentName = f.parent?.full_name.split(" ")[0] ?? "your parent";
  const notes = f.ledger.filter((e) => (e.kind === "treat" || e.kind === "topup") && cleanNote(e.note));

  return (
    <div className="grid grid-cols-1 gap-6">
      {welcome && !f.parent ? (
        <div className="animate-rise grid justify-items-start gap-3">
          <Food src={ART.party} size={64} tile={false} className="animate-wiggle" />
          <PageHeader title={`You're in, ${first}`} sub="One last step: invite a parent to fund your food allowance." />
        </div>
      ) : <PageHeader title="Family" />}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2 lg:items-start">
        <div className="grid grid-cols-1 gap-6">
          {f.parent ? (
            <div className="card pop flex items-center gap-4 bg-pink-soft p-5">
              <EmojiAvatar emoji={f.parent.avatar} role="parent" size={60} />
              <div className="min-w-0">
                <div className="font-display text-xl font-extrabold tracking-tight">{f.parent.full_name}</div>
                <div className="mt-1 flex flex-wrap gap-1.5">
                  <span className="sticker bg-pink">Funds your allowance</span>
                  {f.monthly_allowance ? <span className="sticker num bg-surface">{inr(f.monthly_allowance)}/month</span> : null}
                  {f.healthy_bonus > 0 && <span className="sticker num bg-lime">{inr(f.healthy_bonus)} per 5 healthy meals</span>}
                </div>
              </div>
            </div>
          ) : <InviteCard first={first} active={f.invite_active} />}

          {notes.length > 0 && (
            <Section title="Notes from home">
              <ul className="group-list">
                {notes.slice(0, 6).map((n) => (
                  <li key={n.id} className="flex items-start gap-3 px-4 py-3">
                    <Food src={ART.money} size={42} tone="pink" />
                    <span className="min-w-0">
                      <span className="block text-[15px] font-semibold">“{cleanNote(n.note)}”</span>
                      <span className="num block text-[13px] text-muted">+{inr(n.amount)} · {timeAgo(n.created_at)}</span>
                    </span>
                  </li>
                ))}
              </ul>
            </Section>
          )}
        </div>

        <SharingCard f={f} parentName={parentName} />
      </div>
    </div>
  );
}

function InviteCard({ first, active }: { first: string; active: boolean }) {
  const [code, setCode] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [copied, setCopied] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  async function create() {
    setBusy(true); setErr(null);
    try { setCode((await api<{ code: string }>("/api/invite", {})).code); } catch (e) { setErr((e as Error).message); }
    setBusy(false);
  }
  const link = code ? `${location.origin}/join/${code}` : "";
  const text = `Hi! I'm using WellFed for my food money at college. You can set my monthly food allowance here and get a weekly check-in (how many meals and how healthy, not what I order). Code: ${code} · ${link}`;

  return (
    <div className="card pop relative grid gap-5 overflow-hidden bg-pink-soft p-6">
      <div className="flex items-start gap-3">
        <Food src={ART.money} size={56} tone="pink" />
        <div>
          <h2 className="font-display text-xl font-extrabold tracking-tight">Invite your parent</h2>
          <p className="mt-0.5 text-sm text-ink-2">They open the link, set your allowance and pay by UPI. No app download needed.</p>
        </div>
      </div>
      {code ? (
        <>
          <div className="rounded-2xl border-2 border-dashed border-ink bg-surface p-4 text-center">
            <div className="text-xs font-semibold text-muted">Invite code · valid for 7 days, works once</div>
            <div className="mt-1.5 font-mono text-[30px] font-bold tracking-[0.25em] text-ink">{code}</div>
          </div>
          <div className="grid gap-2 sm:grid-cols-2">
            <a className="btn bg-[#25d366] hover:bg-[#1fbf5b]" href={`https://wa.me/?text=${encodeURIComponent(text)}`} target="_blank" rel="noreferrer">
              <MessageCircle className="size-[18px]" aria-hidden />Send on WhatsApp
            </a>
            <button className="btn-ghost" onClick={async () => { await navigator.clipboard.writeText(link); setCopied(true); }}>
              {copied ? <><Check className="size-[18px] text-ok" aria-hidden />Link copied</> : <><Copy className="size-[18px]" aria-hidden />Copy invite link</>}
            </button>
          </div>
        </>
      ) : (
        <>
          {active && <p className="text-xs text-muted">You already have an active invite. Making a new one cancels the old code.</p>}
          <button className="btn" disabled={busy} onClick={create}>{busy ? <><Spinner /> Creating…</> : "Create invite"}</button>
        </>
      )}
      {err && <Alert kind="err">{err}</Alert>}
      <p className="text-xs text-subtle">Keep the code between you and your parent, {first}.</p>
    </div>
  );
}

function SharingCard({ f, parentName }: { f: StudentFamily; parentName: string }) {
  const { refresh, toast } = useApp();
  const [busy, setBusy] = useState(false);
  const Name = parentName[0].toUpperCase() + parentName.slice(1);
  async function set(k: keyof Sharing, v: boolean) {
    setBusy(true);
    try { await api("/api/sharing", { ...f.sharing, [k]: v }); await refresh(); toast(v ? `${Name} will see this on Monday` : `Kept private`); }
    catch (e) { toast((e as Error).message, "err"); }
    setBusy(false);
  }
  const money = MONEY_STATUS[f.money_status];
  const w = f.last_week;
  return (
    <Section title={`What ${parentName} sees`}>
      <div className="grid gap-3">
        <div className="flex items-start gap-2.5 rounded-2xl border-2 border-ink bg-grape-soft px-4 py-3 text-sm font-semibold">
          <ShieldCheck className="mt-px size-4 shrink-0" aria-hidden />
          <span>Never what you ate, where from, or when. {Name} gets one check-in a week, every Monday, not a live feed.</span>
        </div>
        <div className="group-list">
          <div className="flex items-start gap-3 px-4 py-3.5">
            <Gauge className="mt-0.5 size-5 shrink-0" aria-hidden />
            <span className="min-w-0 flex-1">
              <span className="block text-[15px] font-semibold">Whether your money will last</span>
              <span className="block text-[13px] leading-snug text-muted">On track, getting tight, or needs a top-up. Never the amount. Always on, so {parentName} knows when to send more.</span>
            </span>
          </div>
          <Toggle bare icon={UtensilsCrossed} checked={f.sharing.meals} disabled={busy} onChange={(v) => set("meals", v)} label="Meals last week" hint="How many meals, and how many at the mess" />
          <Toggle bare icon={Leaf} checked={f.sharing.healthy} disabled={busy} onChange={(v) => set("healthy", v)} label="Healthy meals last week" hint="Just the count of healthy picks" />
          <Toggle bare icon={WalletMinimal} checked={f.sharing.balance} disabled={busy} onChange={(v) => set("balance", v)} label="Exact money left" hint="Updates as you spend, so each order's price can be worked out" />
        </div>
        <div className="mt-2 px-1 text-xs font-bold uppercase tracking-wide text-muted">{Name}&apos;s screen right now · {weekRange(w.start, w.end)}</div>
        <div className="card grid gap-2 p-3">
          <div className={`rounded-xl border-2 border-ink px-3 py-2.5 ${money.tone}`}>
            <span className="font-display text-lg font-extrabold">{money.label}</span>
            {f.sharing.balance && <span className="num ml-2 text-sm font-bold">{inr(f.balance)} left</span>}
          </div>
          {(f.sharing.meals || f.sharing.healthy) && (
            <div className={`grid gap-2 ${f.sharing.meals && f.sharing.healthy ? "grid-cols-2" : ""}`}>
              {f.sharing.meals && <Stat label="Meals" value={w.meals} />}
              {f.sharing.healthy && <Stat label="Healthy meals" value={w.healthy} />}
            </div>
          )}
          {!f.sharing.meals && !f.sharing.healthy && <p className="px-1 text-[13px] text-muted">Nothing about your meals. That&apos;s the default.</p>}
        </div>
      </div>
    </Section>
  );
}
