"use client";

import { Suspense, useState } from "react";
import { useSearchParams } from "next/navigation";
import { Check, Copy, Leaf, MessageCircle, ShieldCheck, Users, UtensilsCrossed, WalletMinimal } from "lucide-react";
import { EmojiAvatar } from "@/components/brand";
import { Alert, Empty, Food, PageHeader, Section, Spinner, Stat, Toggle, api } from "@/components/ui";
import { ART } from "@/lib/food-art";
import { cleanNote } from "../parts";
import { inr, timeAgo } from "@/lib/money";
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
  const notes = f.ledger.filter((e) => (e.kind === "treat" || e.kind === "topup" || e.kind === "bonus") && cleanNote(e.note));

  return (
    <div className="grid grid-cols-1 gap-6">
      {welcome && !f.parent ? (
        <div className="animate-rise grid justify-items-start gap-3">
          <Food src={ART.party} size={64} tile={false} className="animate-wiggle" />
          <PageHeader title={`You're in, ${first}`} sub="One last step: invite a parent to fund your food allowance." />
        </div>
      ) : <PageHeader title="Family" sub="Who funds your food, and what they can see." />}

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
                    <Food src={n.kind === "bonus" ? ART.party : ART.money} size={42} tone={n.kind === "bonus" ? "lime" : "pink"} />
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
    try { await api("/api/sharing", { ...f.sharing, [k]: v }); await refresh(); toast(v ? `${Name} can see this now` : `Hidden from ${parentName}`); }
    catch (e) { toast((e as Error).message, "err"); }
    setBusy(false);
  }
  const healthyPct = f.week.meals ? Math.round((100 * f.week.healthy) / f.week.meals) : null;
  return (
    <Section title={`What ${parentName} can see`}>
      <div className="grid gap-3">
        <div className="flex items-start gap-2.5 rounded-2xl border-2 border-ink bg-grape-soft px-4 py-3 text-sm font-semibold">
          <ShieldCheck className="mt-px size-4 shrink-0" aria-hidden />
          <span>Never what you ordered, where from, or where you are. You choose the rest.</span>
        </div>
        <div className="group-list">
          <Toggle bare icon={UtensilsCrossed} checked={f.sharing.meals} disabled={busy} onChange={(v) => set("meals", v)} label="Meals this week" hint="How many times you ate, mess and orders" />
          <Toggle bare icon={Leaf} checked={f.sharing.healthy} disabled={busy} onChange={(v) => set("healthy", v)} label="Healthy share" hint="Percent of healthy meals, and your streak" />
          <Toggle bare icon={WalletMinimal} checked={f.sharing.balance} disabled={busy} onChange={(v) => set("balance", v)} label="Money left" hint="So they know when to top up" />
        </div>
        <div className="mt-2 px-1 text-xs font-bold uppercase tracking-wide text-muted">Preview of {`${parentName}'s`} screen</div>
        <div className="card overflow-hidden p-0">
          <div className="grid grid-cols-3 divide-x-2 divide-ink">
            <Stat label="Meals" value={f.week.meals} locked={!f.sharing.meals} />
            <Stat label="Healthy" value={healthyPct == null ? "–" : `${healthyPct}%`} locked={!f.sharing.healthy} />
            <Stat label="Left" value={inr(f.balance)} locked={!f.sharing.balance} />
          </div>
        </div>
      </div>
    </Section>
  );
}
