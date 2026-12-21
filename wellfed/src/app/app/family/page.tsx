"use client";

import { Suspense, useState } from "react";
import { useSearchParams } from "next/navigation";
import { EmojiAvatar } from "@/components/brand";
import { Alert, Empty, Toggle, api } from "@/components/ui";
import { inr, timeAgo } from "@/lib/money";
import type { Sharing, StudentFamily } from "@/lib/types";
import { useApp } from "../app-context";
import { Section, Tile } from "../parts";

export default function FamilyPage() {
  return <Suspense><Family /></Suspense>;
}

function Family() {
  const { me } = useApp();
  const welcome = useSearchParams().get("welcome") === "1";
  const f = me?.family;
  if (!f || !me?.profile) return <Empty emoji="💛" title="Family is for students" body="Parents see their child on the Home tab." />;
  const first = me.profile.full_name.split(" ")[0];
  const notes = f.ledger.filter((e) => (e.kind === "treat" || e.kind === "topup" || e.kind === "bonus") && e.note);

  return (
    <div className="grid gap-6 pt-2">
      {welcome && !f.parent ? (
        <div className="animate-pop text-center">
          <div className="text-5xl">🎉</div>
          <h1 className="mt-2 font-display text-3xl font-extrabold">You&apos;re in, {first}!</h1>
          <p className="text-muted">One last step: invite a parent to fund your food allowance.</p>
        </div>
      ) : <h1 className="font-display text-3xl font-extrabold tracking-tight">Family</h1>}

      {f.parent ? (
        <div className="card flex items-center gap-4">
          <EmojiAvatar emoji={f.parent.avatar} role="parent" size={56} />
          <div>
            <div className="font-display text-lg font-bold">{f.parent.full_name}</div>
            <div className="text-sm text-muted">
              Funds your allowance{f.monthly_allowance ? ` · ${inr(f.monthly_allowance)}/month` : ""}
              {f.healthy_bonus > 0 ? ` · ${inr(f.healthy_bonus)} per 5 healthy meals` : ""}
            </div>
          </div>
        </div>
      ) : <InviteCard first={first} active={f.invite_active} />}

      <SharingCard f={f} parentName={f.parent?.full_name.split(" ")[0] ?? "your parent"} />

      {notes.length > 0 && (
        <Section title="Notes from home 💌">
          <ul className="grid gap-2">
            {notes.slice(0, 6).map((n) => (
              <li key={n.id} className="card flex items-start gap-3 py-4">
                <span className="text-2xl">{n.kind === "bonus" ? "🏆" : n.kind === "treat" ? "🍰" : "💛"}</span>
                <span className="text-sm"><span className="font-semibold">“{n.note}”</span><br /><span className="text-xs text-muted">+{inr(n.amount)} · {timeAgo(n.created_at)}</span></span>
              </li>
            ))}
          </ul>
        </Section>
      )}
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
  const text = `Hi! I'm using WellFed for my food money at college 🍛 You can set my monthly food allowance here and get a weekly check-in (how many meals and how healthy, not what I order). Code: ${code} · ${link}`;

  return (
    <div className="card grid gap-4 border-turmeric bg-gradient-to-br from-turmeric-soft to-white">
      <div className="flex items-center gap-3">
        <span className="text-4xl">📲</span>
        <div>
          <h2 className="font-display text-xl font-bold">Invite your parent</h2>
          <p className="text-sm text-muted">They open the link, set your allowance and pay by UPI. No app download.</p>
        </div>
      </div>
      {code ? (
        <>
          <div className="rounded-2xl bg-white p-4 text-center ring-1 ring-line">
            <div className="text-xs text-muted">Invite code · valid 7 days, works once</div>
            <div className="mt-1 font-mono text-3xl font-bold tracking-[0.3em]">{code}</div>
          </div>
          <a className="btn bg-[#1faa59] hover:bg-[#178a48]" href={`https://wa.me/?text=${encodeURIComponent(text)}`} target="_blank" rel="noreferrer">Send on WhatsApp</a>
          <button className="btn-ghost" onClick={async () => { await navigator.clipboard.writeText(link); setCopied(true); }}>{copied ? "Link copied ✓" : "Copy invite link"}</button>
        </>
      ) : (
        <>
          {active && <p className="text-xs text-muted">You already have an active invite. Making a new one cancels the old code.</p>}
          <button className="btn" disabled={busy} onClick={create}>{busy ? "Creating…" : "Create invite"}</button>
        </>
      )}
      {err && <Alert kind="err">{err}</Alert>}
      <p className="text-xs text-muted">Keep the code between you and your parent, {first}.</p>
    </div>
  );
}

function SharingCard({ f, parentName }: { f: StudentFamily; parentName: string }) {
  const { refresh, toast } = useApp();
  const [busy, setBusy] = useState(false);
  async function set(k: keyof Sharing, v: boolean) {
    setBusy(true);
    try { await api("/api/sharing", { ...f.sharing, [k]: v }); await refresh(); toast(v ? `${parentName[0].toUpperCase() + parentName.slice(1)} can see this now` : `Hidden from ${parentName} 🔒`); }
    catch (e) { toast((e as Error).message, "err"); }
    setBusy(false);
  }
  const healthyPct = f.week.meals ? Math.round((100 * f.week.healthy) / f.week.meals) : null;
  return (
    <Section title={`What ${parentName} sees`}>
      <div className="card grid gap-3">
        <p className="text-sm text-muted">Never what you ordered or where from. Never your location. You choose the rest.</p>
        <Toggle checked={f.sharing.meals} disabled={busy} onChange={(v) => set("meals", v)} label="Meals this week" hint="How many times you ate (mess + orders)" />
        <Toggle checked={f.sharing.healthy} disabled={busy} onChange={(v) => set("healthy", v)} label="Healthy %" hint="Share of healthy meals, and your streak" />
        <Toggle checked={f.sharing.balance} disabled={busy} onChange={(v) => set("balance", v)} label="Money left" hint="So they know when to top up" />
        <div className="mt-1 rounded-3xl bg-cream p-3">
          <div className="mb-2 text-xs font-semibold uppercase tracking-wider text-muted">Preview of {`${parentName}'s`} screen</div>
          <div className="grid grid-cols-3 gap-2">
            <Tile value={f.week.meals} label="meals" tone="leaf" locked={!f.sharing.meals} />
            <Tile value={healthyPct == null ? "–" : `${healthyPct}%`} label="healthy" tone="turmeric" locked={!f.sharing.healthy} />
            <Tile value={inr(f.balance)} label="left" tone="sky" locked={!f.sharing.balance} />
          </div>
        </div>
      </div>
    </Section>
  );
}
