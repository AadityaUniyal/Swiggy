"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import type { Plan } from "@/lib/planner";

type Trace = { server: string; tool: string; args: unknown; resultSummary: string; ms: number };
type Pool = {
  slug: string; organizer_name: string; occasion: string; honoree: string; event_at: string;
  per_person: number; expected_members: number; city: string; brief: string;
  status: "collecting" | "planned" | "ordered"; plan: Plan | null; trace: Trace[] | null; collected: number;
  contributions: { name: string; amount: number; created_at: string }[];
  orders: { server: string; title: string; amount: number; scheduled_for: string | null; external_ref: string; status: string }[];
  is_organizer: boolean;
};

const EMOJI: Record<string, string> = { birthday: "🎂", farewell: "👋", fest: "🎉", treat: "🍕", other: "✨" };
const SERVER: Record<string, { label: string; cls: string }> = {
  food: { label: "Swiggy Food", cls: "bg-orange-100 text-orange-700" },
  instamart: { label: "Instamart", cls: "bg-purple-100 text-purple-700" },
  dineout: { label: "Dineout", cls: "bg-sky-100 text-sky-700" },
  scenes: { label: "Scenes", cls: "bg-pink-100 text-pink-700" },
};
const inr = (n: number) => "₹" + n.toLocaleString("en-IN");
const fmtWhen = (s: string) => { const d = Date.parse(s); return Number.isNaN(d) ? s : new Date(d).toLocaleString("en-IN", { weekday: "short", hour: "numeric", minute: "2-digit", day: "numeric", month: "short" }); };

export default function PoolView({ slug }: { slug: string }) {
  const [pool, setPool] = useState<Pool | null>(null);
  const [notFound, setNotFound] = useState(false);
  const [msg, setMsg] = useState<{ kind: "ok" | "err"; text: string } | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [name, setName] = useState(() => (typeof window === "undefined" ? "" : localStorage.getItem("sp_name") ?? ""));
  const [amountInput, setAmount] = useState<number | null>(null);
  const [showTrace, setShowTrace] = useState(true);

  const load = useCallback(async () => {
    const res = await fetch(`/api/pools/${slug}`, { cache: "no-store" });
    if (res.status === 404) return setNotFound(true);
    if (res.ok) setPool(await res.json());
  }, [slug]);

  useEffect(() => {
    const first = setTimeout(load, 0);
    const t = setInterval(load, 2500); // live updates as friends chip in
    return () => { clearTimeout(first); clearInterval(t); };
  }, [load]);

  const amount = amountInput ?? pool?.per_person ?? 0;

  async function post(path: string, body?: unknown) {
    const res = await fetch(`/api/pools/${slug}/${path}`, {
      method: "POST", headers: { "Content-Type": "application/json" }, body: body ? JSON.stringify(body) : undefined,
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(data.error ?? "Something went wrong.");
    return data;
  }

  async function chipIn(e: React.FormEvent) {
    e.preventDefault();
    setBusy("pay"); setMsg(null);
    try {
      const r = await post("contribute", { name, amount });
      localStorage.setItem("sp_name", name);
      setMsg({ kind: "ok", text: `Paid ${inr(amount)} · ref ${r.payment_ref} (demo payment)` });
      await load();
    } catch (err) { setMsg({ kind: "err", text: (err as Error).message }); }
    setBusy(null);
  }

  async function simulateFriends() {
    setBusy("sim");
    const names = ["Priya", "Kabir", "Ananya", "Dev", "Meera", "Arjun", "Ishaan", "Sara"];
    const already = new Set(pool?.contributions.map((c) => c.name));
    for (const n of names.filter((x) => !already.has(x)).slice(0, 3)) {
      await post("contribute", { name: n, amount: pool!.per_person }).catch(() => null);
      await load();
      await new Promise((r) => setTimeout(r, 600));
    }
    setBusy(null);
  }

  async function plan() {
    setBusy("plan"); setMsg(null);
    try { await post("plan"); await load(); } catch (err) { setMsg({ kind: "err", text: (err as Error).message }); }
    setBusy(null);
  }

  async function confirm() {
    setBusy("confirm"); setMsg(null);
    try { await post("confirm"); await load(); setMsg({ kind: "ok", text: "All orders placed from the pool 🎉" }); }
    catch (err) { setMsg({ kind: "err", text: (err as Error).message }); }
    setBusy(null);
  }

  if (notFound) return <div className="card">This pool doesn&apos;t exist. <Link className="text-brand" href="/">Start a new one</Link>.</div>;
  if (!pool) return <div className="card text-muted">Loading pool…</div>;

  const target = pool.per_person * pool.expected_members;
  const pct = Math.min(100, Math.round((pool.collected / target) * 100));
  const link = typeof window !== "undefined" ? window.location.href : "";
  const share = `Chip in ${inr(pool.per_person)} for ${pool.honoree}'s ${pool.occasion} 🎉 ${link}`;
  const p = pool.plan;

  return (
    <div className="grid gap-5 lg:grid-cols-[1fr_340px]">
      <div className="grid gap-5 h-fit">
        {/* Header + pool meter */}
        <section className="card">
          <div className="flex items-start justify-between gap-3">
            <div>
              <div className="text-sm text-muted">{pool.organizer_name} is organising · {pool.city}</div>
              <h1 className="mt-1 text-2xl font-extrabold">{EMOJI[pool.occasion]} {pool.honoree}&apos;s {pool.occasion}</h1>
              <div className="mt-1 text-sm text-muted">🕛 {fmtWhen(pool.event_at)}</div>
            </div>
            <span className={`rounded-full px-3 py-1 text-xs font-semibold ${pool.status === "ordered" ? "bg-green-100 text-green-700" : "bg-brand-soft text-brand"}`}>
              {pool.status === "collecting" ? "Collecting" : pool.status === "planned" ? "Plan ready" : "Ordered"}
            </span>
          </div>
          <div className="mt-5 flex items-end justify-between">
            <div><span className="text-3xl font-extrabold">{inr(pool.collected)}</span> <span className="text-muted">of {inr(target)}</span></div>
            <div className="text-sm text-muted">{pool.contributions.length}/{pool.expected_members} friends</div>
          </div>
          <div className="mt-2 h-3 overflow-hidden rounded-full bg-gray-100">
            <div className="h-full rounded-full bg-brand transition-all duration-700" style={{ width: `${pct}%` }} />
          </div>
          <div className="mt-3 flex flex-wrap gap-2">
            {pool.contributions.map((c, i) => (
              <span key={i} className="rounded-full bg-green-50 px-3 py-1 text-xs font-medium text-green-700">✓ {c.name} · {inr(c.amount)}</span>
            ))}
          </div>
        </section>

        {msg && <div className={`rounded-xl px-4 py-3 text-sm ${msg.kind === "ok" ? "bg-green-50 text-green-700" : "bg-red-50 text-red-700"}`}>{msg.text}</div>}

        {/* Plan */}
        {pool.is_organizer && pool.status !== "ordered" && (
          <section className="card">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-lg font-bold">Plan the celebration with AI</h2>
                <p className="text-sm text-muted">The agent searches Swiggy Food, Instamart, Dineout and Scenes and keeps the plan inside the pool.</p>
              </div>
              <button className="btn" onClick={plan} disabled={!!busy}>{busy === "plan" ? "Agent is planning…" : p ? "Re-plan" : "✨ Plan with AI"}</button>
            </div>
            <p className="mt-2 text-xs text-muted">Brief: “{pool.brief || "no brief"}”</p>
          </section>
        )}

        {p && (
          <section className="card">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-lg font-bold">The plan</h2>
              <span className="text-xs text-muted">{p.source === "ai" ? "Planned by AI agent" : "Planned by rules engine"}</span>
            </div>
            <p className="mt-2 text-sm">{p.summary}</p>
            {p.warnings.map((w, i) => <p key={i} className="mt-2 rounded-lg bg-amber-50 px-3 py-2 text-xs text-amber-800">{w}</p>)}
            <div className="mt-4 grid gap-3">
              {p.sections.map((s, i) => (
                <div key={i} className="rounded-xl border border-line p-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span className={`rounded-md px-2 py-0.5 text-xs font-semibold ${SERVER[s.server].cls}`}>{SERVER[s.server].label}</span>
                      <span className="font-semibold">{s.title}</span>
                    </div>
                    <span className="text-sm text-muted">{fmtWhen(s.when)}</span>
                  </div>
                  <ul className="mt-2 text-sm">
                    {s.items.map((it, j) => (
                      <li key={j} className="flex justify-between py-1">
                        <span>{it.qty} × {it.name} <span className="text-muted">· {it.vendor}</span></span>
                        <span>{it.line_total ? inr(it.line_total) : "Free"}</span>
                      </li>
                    ))}
                  </ul>
                  {s.note && <p className="mt-1 text-xs text-muted">{s.note}</p>}
                </div>
              ))}
            </div>
            <div className="mt-4 grid grid-cols-3 gap-3 text-center">
              <div className="rounded-xl bg-gray-50 p-3"><div className="text-xs text-muted">Plan total</div><div className="text-lg font-bold">{inr(p.total)}</div></div>
              <div className="rounded-xl bg-gray-50 p-3"><div className="text-xs text-muted">Per head</div><div className="text-lg font-bold">{inr(p.per_head)}</div></div>
              {pool.collected >= p.total ? (
                <div className="rounded-xl bg-gray-50 p-3"><div className="text-xs text-muted">Left in pool</div><div className="text-lg font-bold text-ok">{inr(pool.collected - p.total)}</div></div>
              ) : (
                <div className="rounded-xl bg-amber-50 p-3"><div className="text-xs text-muted">Still needed</div><div className="text-lg font-bold text-amber-700">{inr(p.total - pool.collected)}</div></div>
              )}
            </div>
            {pool.is_organizer && pool.status === "planned" && (
              <div className="mt-4">
                <button className="btn w-full" onClick={confirm} disabled={!!busy || pool.collected < p.total}>
                  {busy === "confirm" ? "Placing orders…" : `Place all orders · ${inr(p.total)} from the pool`}
                </button>
                {pool.collected < p.total && <p className="mt-2 text-center text-xs text-muted">Waiting for {inr(p.total - pool.collected)} more in the pool before ordering.</p>}
              </div>
            )}
          </section>
        )}

        {pool.orders.length > 0 && (
          <section className="card">
            <h2 className="text-lg font-bold">Live orders</h2>
            <ul className="mt-3 grid gap-2">
              {pool.orders.map((o, i) => (
                <li key={i} className="flex items-center justify-between rounded-xl border border-line px-4 py-3 text-sm">
                  <div className="flex items-center gap-2">
                    <span className={`rounded-md px-2 py-0.5 text-xs font-semibold ${SERVER[o.server].cls}`}>{SERVER[o.server].label}</span>
                    <span className="font-medium">{o.title}</span>
                    <span className="text-muted">#{o.external_ref}</span>
                  </div>
                  <span className="text-ok font-semibold">✓ {o.status}{o.scheduled_for ? ` · ${fmtWhen(o.scheduled_for)}` : ""}</span>
                </li>
              ))}
            </ul>
          </section>
        )}
      </div>

      {/* Sidebar */}
      <aside className="grid gap-5 h-fit">
        {pool.status !== "ordered" && (
          <form onSubmit={chipIn} className="card grid gap-3">
            <h2 className="text-lg font-bold">Chip in</h2>
            <input className="field" placeholder="Your name" value={name} onChange={(e) => setName(e.target.value)} required maxLength={40} />
            <input className="field" type="number" min={10} max={5000} value={amount} onChange={(e) => setAmount(Number(e.target.value))} required />
            <button className="btn" disabled={!!busy}>{busy === "pay" ? "Paying…" : `Pay ${inr(amount || 0)} via UPI`}</button>
            <p className="text-xs text-muted">Demo: no real money moves. A live version would use a UPI collect request.</p>
          </form>
        )}

        {pool.is_organizer && (
          <section className="card grid gap-3">
            <h2 className="text-lg font-bold">Invite the squad</h2>
            <button className="btn-ghost" onClick={() => { navigator.clipboard.writeText(link); setMsg({ kind: "ok", text: "Link copied" }); }}>Copy link</button>
            <a className="btn-ghost" target="_blank" rel="noreferrer" href={`https://wa.me/?text=${encodeURIComponent(share)}`}>Share on WhatsApp</a>
            {pool.status !== "ordered" && (
              <button className="text-xs text-muted underline" onClick={simulateFriends} disabled={!!busy}>
                {busy === "sim" ? "Friends paying…" : "Demo: simulate 3 friends chipping in"}
              </button>
            )}
          </section>
        )}

        {pool.trace && pool.trace.length > 0 && (
          <section className="card">
            <button className="flex w-full items-center justify-between text-left" onClick={() => setShowTrace(!showTrace)}>
              <h2 className="text-lg font-bold">Agent · Swiggy MCP calls</h2>
              <span className="text-muted">{showTrace ? "−" : "+"}</span>
            </button>
            {showTrace && (
              <ol className="mt-3 grid gap-2">
                {pool.trace.map((t, i) => (
                  <li key={i} className="rounded-lg border-l-4 border-brand bg-gray-50 p-2 font-mono text-[11px]">
                    <div className="flex justify-between"><b>{t.server}.{t.tool}</b><span className="text-muted">{t.resultSummary}</span></div>
                    <div className="truncate text-muted">{JSON.stringify(t.args)}</div>
                  </li>
                ))}
              </ol>
            )}
            <p className="mt-2 text-[11px] text-muted">Tool names follow Swiggy&apos;s MCP reference; this build uses a local stub until API access is granted.</p>
          </section>
        )}
      </aside>
    </div>
  );
}
