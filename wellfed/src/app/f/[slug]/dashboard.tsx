"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { Avatar } from "@/components/brand";
import { daysLeftInMonth, inr, safePerDay } from "@/lib/money";
import MealPlanner from "./meal-planner";

type Sharing = { meals: boolean; healthy: boolean; balance: boolean };
type Entry = { kind: "allowance" | "topup" | "treat" | "meal"; amount: number; healthy?: boolean | null; details?: Record<string, unknown> | null; note?: string | null; created_at: string };
type Base = { both_roles?: boolean; slug: string; student_name: string; college: string; city: string; parent_name: string | null; monthly_allowance: number | null; monthly_need: number; sharing: Sharing };
export type StudentData = Base & { role: "student"; parent_joined: boolean; balance: number; ledger: Entry[] };
type ParentData = Base & { role: "parent"; week_meals: number | null; week_healthy_pct: number | null; balance: number | null; funding: Entry[] };
type Data = StudentData | ParentData;

export async function post(path: string, body?: unknown) {
  const res = await fetch(path, { method: "POST", headers: { "Content-Type": "application/json" }, body: body ? JSON.stringify(body) : undefined });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error ?? "Something went wrong.");
  return data;
}

const KIND: Record<Entry["kind"], string> = { allowance: "Monthly allowance", topup: "Top-up", treat: "Treat", meal: "Meal" };
const when = (s: string) => new Date(s).toLocaleString("en-IN", { day: "numeric", month: "short", hour: "numeric", minute: "2-digit" });

export default function Dashboard({ slug, as }: { slug: string; as?: "student" | "parent" }) {
  const [data, setData] = useState<Data | null>(null);
  const [err, setErr] = useState<string | null>(null);

  const load = useCallback(async () => {
    const res = await fetch(`/api/families/${slug}${as ? `?as=${as}` : ""}`, { cache: "no-store" });
    const body = await res.json().catch(() => ({}));
    if (!res.ok) return setErr(body.error ?? "Could not load.");
    setData(body);
  }, [slug, as]);

  useEffect(() => {
    const first = setTimeout(load, 0);
    const t = setInterval(load, 5000); // see the other side's changes without a refresh
    return () => { clearTimeout(first); clearInterval(t); };
  }, [load]);

  if (err) return (
    <div className="card mx-auto max-w-xl">
      <p>{err}</p>
      <Link href="/" className="btn-ghost mt-4">Back home</Link>
    </div>
  );
  if (!data) return <div className="card text-muted">Loading…</div>;
  return (
    <>
      {data.both_roles && (
        <div className="mb-4 flex items-center justify-end gap-2 text-sm">
          <span className="text-muted">Demo on one device · viewing as</span>
          {(["student", "parent"] as const).map((r) => (
            <Link key={r} href={`/f/${slug}?as=${r}`} className={`chip ${data.role === r ? "bg-ink text-white" : "bg-white text-ink border border-line"}`}>{r}</Link>
          ))}
        </div>
      )}
      {data.role === "parent" ? <ParentView d={data} reload={load} /> : <StudentView d={data} reload={load} />}
    </>
  );
}

/* ---------------- Parent ---------------- */

function ParentView({ d, reload }: { d: ParentData; reload: () => Promise<void> }) {
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const [allowance, setAllowance] = useState<number>(d.monthly_allowance ?? d.monthly_need);
  const [treatNote, setTreatNote] = useState("");

  async function fund(kind: "allowance" | "topup" | "treat", amount: number, note?: string) {
    setBusy(true); setMsg(null);
    try {
      const r = await post(`/api/families/${d.slug}/fund`, { kind, amount, note: note || undefined });
      setMsg({ ok: true, text: `Paid ${inr(amount)} by UPI · ref ${r.payment_ref} (demo payment)` });
      setTreatNote("");
      await reload();
    } catch (e) { setMsg({ ok: false, text: (e as Error).message }); }
    setBusy(false);
  }

  const name = d.student_name;
  const now = new Date();
  const paidThisMonth = d.funding.some((f) => {
    const t = new Date(f.created_at);
    return f.kind === "allowance" && t.getMonth() === now.getMonth() && t.getFullYear() === now.getFullYear();
  });
  return (
    <div className="grid gap-6 lg:grid-cols-[1.2fr_1fr]">
      <section className="card">
        <div className="flex items-center gap-3">
          <Avatar name={d.parent_name ?? "Parent"} role="parent" size={48} />
          <div>
            <div className="text-sm text-muted">Weekly check-in · last 7 days</div>
            <h1 className="font-display text-2xl font-extrabold">{name}&apos;s week</h1>
          </div>
        </div>
        <div className="mt-5 grid grid-cols-3 gap-3 text-center">
          <Stat shared={d.sharing.meals} value={d.week_meals} label="meals eaten" tone="leaf" />
          <Stat shared={d.sharing.healthy} value={d.week_healthy_pct == null ? (d.week_meals ? null : "–") : `${d.week_healthy_pct}%`} label="healthy picks" tone="turmeric" />
          <Stat shared={d.sharing.balance} value={d.balance == null ? null : inr(d.balance)} label={d.monthly_allowance ? `left of ${inr(d.monthly_allowance)}` : "left"} tone="cream" />
        </div>
        {d.balance != null && d.monthly_allowance != null && (
          <div className="mt-4 rounded-2xl border border-line p-4 text-sm">
            <div className="flex items-center gap-2 font-semibold"><Avatar name={name} role="student" size={26} />
              {safePerDay(d.balance) >= 120 ? `${name} is on track` : `${name} is running low`}
            </div>
            <p className="mt-1 text-muted">
              {inr(safePerDay(d.balance))} a day is left for the next {daysLeftInMonth()} days.
              {safePerDay(d.balance) < 120 && " A small top-up would cover the rest of the month."}
            </p>
          </div>
        )}
        <p className="mt-4 text-xs text-muted">
          🔒 You never see what {name} ordered. {name} chose to share:{" "}
          {[d.sharing.meals && "meals eaten", d.sharing.healthy && "healthy %", d.sharing.balance && "money left"].filter(Boolean).join(", ") || "nothing yet"}.
        </p>
      </section>

      <section className="grid content-start gap-4">
        <div className="card">
          <h2 className="font-display text-lg font-bold">{d.monthly_allowance ? "Monthly allowance" : `Start ${name}'s allowance`}</h2>
          {paidThisMonth ? (
            <p className="mt-2 rounded-xl bg-leaf-soft px-3 py-2 text-sm text-leaf-dark">
              ✓ This month&apos;s {inr(d.monthly_allowance ?? 0)} is paid. Need more? Use a quick top-up below.
            </p>
          ) : (<>
          <p className="mt-1 text-sm text-muted">{name} usually spends about {inr(d.monthly_need)} a month on food outside the mess.</p>
          <div className="mt-3 flex items-center gap-2">
            <span className="font-semibold">₹</span>
            <input type="number" className="field" min={500} max={30000} step={100} value={allowance}
              onChange={(e) => setAllowance(Number(e.target.value))} aria-label="Monthly allowance" />
          </div>
          <button className="btn mt-3 w-full" disabled={busy || allowance < 500} onClick={() => fund("allowance", allowance)}>
            Pay {inr(allowance)} for this month
          </button>
          </>)}
        </div>
        <div className="card">
          <h2 className="font-display text-lg font-bold">Quick top-up</h2>
          <div className="mt-3 grid grid-cols-3 gap-2">
            {[300, 500, 1000].map((a) => <button key={a} className="btn-warm text-sm" disabled={busy} onClick={() => fund("topup", a)}>{inr(a)}</button>)}
          </div>
          <h2 className="mt-5 font-display text-lg font-bold">Send a treat 🍰</h2>
          <input className="field mt-2" maxLength={120} placeholder={`Good luck for exams, ${name}!`} value={treatNote} onChange={(e) => setTreatNote(e.target.value)} />
          <button className="btn-ghost mt-2 w-full" disabled={busy} onClick={() => fund("treat", 250, treatNote)}>Send ₹250 with this note</button>
        </div>
        {msg && <p className={`rounded-xl px-3 py-2 text-sm ${msg.ok ? "bg-leaf-soft text-leaf-dark" : "bg-berry-soft text-berry"}`}>{msg.text}</p>}
        {d.funding.length > 0 && (
          <div className="card">
            <h2 className="font-display text-lg font-bold">What you&apos;ve sent</h2>
            <ul className="mt-2 divide-y divide-line text-sm">
              {d.funding.map((f, i) => (
                <li key={i} className="flex justify-between py-2"><span>{KIND[f.kind]}{f.note ? ` · “${f.note}”` : ""}<br /><span className="text-xs text-muted">{when(f.created_at)}</span></span><span className="font-semibold">{inr(f.amount)}</span></li>
              ))}
            </ul>
          </div>
        )}
      </section>
    </div>
  );
}

function Stat({ shared, value, label, tone }: { shared: boolean; value: number | string | null; label: string; tone: "leaf" | "turmeric" | "cream" }) {
  const cls = { leaf: "bg-leaf-soft text-leaf-dark", turmeric: "bg-turmeric-soft text-turmeric-ink", cream: "bg-cream text-ink" }[tone];
  return (
    <div className={`rounded-2xl p-3 ${cls}`}>
      <div className="font-display text-2xl font-extrabold sm:text-3xl">{shared ? value ?? "–" : "🔒"}</div>
      <div className="text-xs text-muted">{shared ? label : "not shared"}</div>
    </div>
  );
}

/* ---------------- Student ---------------- */

function StudentView({ d, reload }: { d: StudentData; reload: () => Promise<void> }) {
  const days = daysLeftInMonth();
  const perDay = safePerDay(d.balance, days);
  return (
    <div className="grid gap-6 lg:grid-cols-[1.2fr_1fr]">
      <section className="grid content-start gap-6">
        <div className="card">
          <div className="flex items-center gap-3">
            <Avatar name={d.student_name} role="student" size={48} />
            <div>
              <div className="text-sm text-muted">{d.college}</div>
              <h1 className="font-display text-2xl font-extrabold">Hi {d.student_name}</h1>
            </div>
          </div>
          <div className="mt-5 grid grid-cols-2 gap-3">
            <div className="rounded-2xl bg-leaf-soft p-4">
              <div className="text-xs text-muted">Food allowance left</div>
              <div className="font-display text-3xl font-extrabold text-leaf-dark">{inr(d.balance)}</div>
            </div>
            <div className="rounded-2xl bg-turmeric-soft p-4">
              <div className="text-xs text-muted">Safe to spend today</div>
              <div className="font-display text-3xl font-extrabold text-turmeric-ink">{inr(perDay)}</div>
              <div className="text-xs text-muted">lasts {days} days till month end</div>
            </div>
          </div>
          {d.balance === 0 && <p className="mt-4 text-sm text-muted">Nothing here yet. Once {d.parent_name ?? "your parent"} adds the allowance, it shows up here.</p>}
        </div>
        {d.balance > 0 && <MealPlanner slug={d.slug} balance={d.balance} perDay={perDay} onOrdered={reload} />}
        <History ledger={d.ledger} />
      </section>
      <section className="grid content-start gap-6">
        {!d.parent_joined && <InviteCard slug={d.slug} name={d.student_name} />}
        {d.parent_joined && (
          <div className="card flex items-center gap-3">
            <Avatar name={d.parent_name ?? "Parent"} role="parent" size={40} />
            <div className="text-sm"><b>{d.parent_name}</b> is connected and funds your allowance.</div>
          </div>
        )}
        <SharingCard slug={d.slug} sharing={d.sharing} parent={d.parent_name} reload={reload} />
      </section>
    </div>
  );
}

function History({ ledger }: { ledger: Entry[] }) {
  if (ledger.length === 0) return null;
  return (
    <div className="card">
      <h2 className="font-display text-lg font-bold">History <span className="text-sm font-normal text-muted">· only you see meal details</span></h2>
      <ul className="mt-2 divide-y divide-line text-sm">
        {ledger.map((e, i) => (
          <li key={i} className="flex justify-between gap-3 py-2">
            <span>
              {e.kind === "meal" ? String(e.details?.title ?? "Meal") : KIND[e.kind]}
              {e.kind === "meal" && e.healthy && <span className="chip ml-2 bg-leaf-soft text-leaf-dark">healthy</span>}
              {e.note && <span className="text-muted"> · “{e.note}”</span>}
              <br /><span className="text-xs text-muted">{when(e.created_at)}</span>
            </span>
            <span className={`font-semibold ${e.amount > 0 ? "text-leaf" : ""}`}>{e.amount > 0 ? "+" : "−"}{inr(Math.abs(e.amount))}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

function InviteCard({ slug, name }: { slug: string; name: string }) {
  const key = `wf_invite_${slug}`;
  const [code, setCode] = useState<string | null>(() => (typeof window === "undefined" ? null : sessionStorage.getItem(key)));
  const [copied, setCopied] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  async function fresh() {
    setErr(null);
    try { const r = await post(`/api/families/${slug}/invite`); sessionStorage.setItem(key, r.invite_code); setCode(r.invite_code); }
    catch (e) { setErr((e as Error).message); }
  }
  const link = code ? `${window.location.origin}/join/${slug}#code=${code}` : "";
  const text = `Hi! I've set up WellFed for my food money at college. You can add my monthly food allowance here and see a weekly check-in (meals and how healthy, not what I order): ${link}`;

  return (
    <div className="card border-turmeric bg-turmeric-soft/40">
      <h2 className="font-display text-lg font-bold">Invite your parent</h2>
      <p className="mt-1 text-sm text-muted">They open the link, set your allowance, and pay by UPI. No app needed.</p>
      {code ? (
        <>
          <div className="mt-3 rounded-xl border border-line bg-white p-3 text-xs break-all">{link}</div>
          <div className="mt-3 flex flex-wrap gap-2">
            <a className="btn flex-1 text-sm" href={`https://wa.me/?text=${encodeURIComponent(text)}`} target="_blank" rel="noreferrer">Send on WhatsApp</a>
            <button className="btn-ghost text-sm" onClick={async () => { await navigator.clipboard.writeText(link); setCopied(true); }}>{copied ? "Copied" : "Copy link"}</button>
          </div>
          <p className="mt-2 text-xs text-muted">The code works once. {name}, keep it between you and your parent.</p>
        </>
      ) : (
        <button className="btn mt-3 w-full" onClick={fresh}>Create invite link</button>
      )}
      {err && <p className="mt-2 text-sm text-berry">{err}</p>}
    </div>
  );
}

function SharingCard({ slug, sharing, parent, reload }: { slug: string; sharing: Sharing; parent: string | null; reload: () => Promise<void> }) {
  const [busy, setBusy] = useState(false);
  async function toggle(k: keyof Sharing) {
    setBusy(true);
    await post(`/api/families/${slug}/sharing`, { ...sharing, [k]: !sharing[k] }).catch(() => null);
    await reload();
    setBusy(false);
  }
  const rows: { k: keyof Sharing; t: string }[] = [
    { k: "meals", t: "How many meals I ate this week" },
    { k: "healthy", t: "How many were healthy (%)" },
    { k: "balance", t: "How much money is left" },
  ];
  return (
    <div className="card">
      <h2 className="font-display text-lg font-bold">What {parent ?? "your parent"} sees</h2>
      <p className="mt-1 text-sm text-muted">Never what you ordered or where from. You choose the rest.</p>
      <ul className="mt-3 grid gap-2">
        {rows.map((r) => (
          <li key={r.k}>
            <label className="flex cursor-pointer items-center justify-between gap-3 rounded-xl border border-line px-3 py-2 text-sm">
              {r.t}
              <input type="checkbox" className="size-5 accent-[var(--color-leaf)]" checked={sharing[r.k]} disabled={busy} onChange={() => toggle(r.k)} />
            </label>
          </li>
        ))}
      </ul>
    </div>
  );
}
