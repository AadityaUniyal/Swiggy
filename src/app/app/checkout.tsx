"use client";

import { Fragment, useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { BadgePercent, Bike, Check, Clock, DoorClosed, Leaf, MapPin, Users } from "lucide-react";
import { Alert, Food, Sheet, Spinner, VegMark, api } from "@/components/ui";
import { dishArt } from "@/lib/food-art";
import { inr } from "@/lib/money";
import { gateCheck, type GateCheck } from "@/lib/curfew";
import { POOL_DELIVERY, priceFees } from "@/lib/fees";
import type { Suggestion } from "@/lib/planner";
import type { Pool, StudentFamily } from "@/lib/types";
import type { Offer } from "@/app/api/swiggy/coupons/route";
import { useApp } from "./app-context";
import { clearPicks } from "./picks";

// Time-of-day request used when the student hasn't said what they want yet.
export function nowRequest(now = new Date()) {
  const h = Number(now.toLocaleString("en-US", { hour: "numeric", hour12: false, timeZone: "Asia/Kolkata" })) % 24;
  if (h >= 5 && h < 11) return { label: "Breakfast picks", text: "breakfast" };
  if (h >= 11 && h < 16) return { label: "Lunch picks", text: "filling lunch" };
  if (h >= 16 && h < 23) return { label: "Dinner picks", text: "proper filling dinner, home-style" };
  return { label: "Late-night picks", text: "late night study snack" };
}

const TILE = ["sun", "lime", "pink", "sky"] as const;

// Live Swiggy search has no delivery time, so it is shown only when known.
const eta = (s: Suggestion) => (s.eta ? `${s.eta} min` : null);

// Real dish photo from Swiggy when there is one, else our 3D art.
function Dish({ s, size, tone }: { s: Suggestion; size: number; tone: (typeof TILE)[number] }) {
  if (!s.image) return <Food src={dishArt(s.name)} size={size} tone={tone} />;
  // eslint-disable-next-line @next/next/no-img-element
  return <img src={s.image} alt="" width={size} height={size} loading="lazy" className="shrink-0 rounded-2xl border-2 border-ink object-cover" style={{ width: size, height: size }} />;
}

// The student's gate time, if they set one under Me.
export function useCurfew() {
  return useApp().me?.profile?.curfew ?? null;
}

function GateNote({ g, long }: { g: GateCheck | null; long?: boolean }) {
  if (!g || g.state === "ok") return null;
  const text = g.closedNow
    ? `Your gate closed at ${g.gate}`
    : g.state === "late"
      ? long ? `Arrives about ${g.arrive}, after your gate closes at ${g.gate}` : `After ${g.gate} gate`
      : long ? `Arrives about ${g.arrive}, close to your ${g.gate} gate time` : `Cutting close to ${g.gate}`;
  return (
    <span className={`sticker ${g.state === "late" ? "bg-pink" : "bg-sun"} ${long ? "w-full justify-start rounded-2xl px-3 py-2 text-left text-sm" : "text-[11px]"}`}>
      <DoorClosed className={long ? "size-4 shrink-0" : "size-2.5"} aria-hidden />{text}
    </span>
  );
}

// A food suggestion with its 3D art. `compact` is the narrow card used in Home's carousel.
export function PickCard({ s, i = 0, onOrder, busy, compact, primary }: {
  s: Suggestion; i?: number; onOrder: (s: Suggestion) => void; busy?: boolean; compact?: boolean; primary?: boolean;
}) {
  const g = gateCheck(s.eta, useCurfew());
  if (compact) {
    return (
      <button onClick={() => onOrder(s)} disabled={busy}
        className="card pop-sm press grid w-[170px] shrink-0 snap-start content-start gap-2 p-3 text-left lg:w-auto">
        <Dish s={s} size={64} tone={TILE[i % TILE.length]} />
        <div className="line-clamp-2 min-h-[2.5em] text-sm font-bold leading-tight">{s.name}</div>
        <div className="flex min-w-0 items-center gap-1.5 text-[12px] text-muted"><VegMark veg={s.veg} />{eta(s) ? <><Clock className="size-3" aria-hidden />{eta(s)}</> : <span className="truncate">{s.vendor}</span>}</div>
        <div className="flex items-center justify-between">
          <span className="num font-display text-lg font-extrabold">{inr(s.total)}<span className="ml-1 font-sans text-[11px] font-semibold text-muted">all-in</span></span>
          {s.healthy && <span className="sticker bg-lime px-1.5 text-[11px]"><Leaf className="size-2.5" aria-hidden />Healthy</span>}
        </div>
        <GateNote g={g} />
      </button>
    );
  }
  return (
    <article className="card animate-rise grid min-w-0 grid-cols-1 gap-3 p-4" style={{ animationDelay: `${i * 70}ms` }}>
      <div className="flex items-start gap-3.5">
        <Dish s={s} size={76} tone={TILE[i % TILE.length]} />
        <div className="min-w-0 flex-1">
          <div className="flex items-start justify-between gap-2">
            <h3 className="font-display text-[17px] font-bold leading-snug">{s.name}</h3>
            <span className="mt-1"><VegMark veg={s.veg} /></span>
          </div>
          <div className="mt-0.5 truncate text-[13px] text-muted">{[s.server === "food" ? `${s.vendor} · Swiggy Food` : "Instamart", eta(s)].filter(Boolean).join(" · ")}</div>
          <div className="mt-2 flex flex-wrap gap-1.5">
            {s.healthy && <span className="sticker bg-lime"><Leaf className="size-3" aria-hidden />Healthy</span>}
            {s.protein > 0 && <span className="sticker num bg-surface">{s.live ? "~" : ""}{s.protein} g protein</span>}
            {s.kcal > 0 && <span className="sticker num bg-surface">{s.live ? "~" : ""}{s.kcal} kcal</span>}
            {s.live && <span className="sticker bg-sun">Live on Swiggy</span>}
            <GateNote g={g} />
          </div>
        </div>
      </div>
      <button className={primary ? "btn" : "btn-ghost"} disabled={busy} onClick={() => onOrder(s)}>
        Order · <span className="num">{inr(s.total)}</span> <span className="text-xs font-semibold opacity-70">all-in</span>
      </button>
    </article>
  );
}

// Offers Swiggy lists for this restaurant (read-only lookup, nothing is applied).
const offerCache = new Map<string, Promise<Offer[]>>();
function Offers({ restaurantId }: { restaurantId: string }) {
  const [offers, setOffers] = useState<Offer[] | null>(null);
  useEffect(() => {
    let live = true;
    if (!offerCache.has(restaurantId)) {
      const p = api<{ offers: Offer[] }>(`/api/swiggy/coupons?restaurant=${encodeURIComponent(restaurantId)}`).then((r) => r.offers ?? [], () => []);
      offerCache.set(restaurantId, p);
      p.then((o) => { if (!o.length) offerCache.delete(restaurantId); });
    }
    offerCache.get(restaurantId)!.then((o) => { if (live) setOffers(o); });
    return () => { live = false; };
  }, [restaurantId]);
  if (!offers?.length) return null;
  return (
    <section className="animate-rise rounded-2xl border-2 border-ink bg-pink-soft p-3">
      <h4 className="mb-2 inline-flex items-center gap-1.5 text-sm font-bold"><BadgePercent className="size-4" aria-hidden />Offers on Swiggy here</h4>
      <ul className="grid gap-2">
        {offers.slice(0, 3).map((o) => (
          <li key={o.title} className={`flex items-start justify-between gap-2 ${o.applicable ? "" : "opacity-60"}`}>
            <div className="min-w-0">
              <div className="text-sm font-semibold leading-snug">{o.title}</div>
              {o.detail && <div className="line-clamp-2 text-xs text-muted">{o.detail}</div>}
            </div>
            {o.student && <span className="sticker shrink-0 bg-sun text-[11px]">Student</span>}
          </li>
        ))}
      </ul>
      <p className="mt-2 text-[11px] text-muted">Apply at Swiggy checkout. Not taken off this total.</p>
    </section>
  );
}

const minsLeft = (iso: string) => Math.max(1, Math.round((new Date(iso).getTime() - Date.now()) / 60000));

// A hostel run from this vendor: join it (cheaper delivery) or start one for hostel-mates.
function RunChoice({ pool, mode, setMode, s, spot, save }: {
  pool: Pool | null; mode: "solo" | "join" | "open"; setMode: (m: "solo" | "join" | "open") => void; s: Suggestion; spot: string; save: number;
}) {
  if (pool && !pool.joined) {
    const on = mode === "join";
    return (
      <button type="button" aria-pressed={on} onClick={() => setMode(on ? "solo" : "join")}
        className="press flex items-start gap-3 rounded-2xl border-2 border-ink bg-sky-soft p-3 text-left aria-pressed:bg-lime-soft">
        <span className={`mt-0.5 grid size-6 shrink-0 place-items-center rounded-lg border-2 border-ink ${on ? "bg-ink text-white" : "bg-surface"}`}>{on && <Check className="size-4" strokeWidth={3} aria-hidden />}</span>
        <span className="min-w-0">
          <span className="block font-bold leading-snug">Join the {pool.gate || pool.hostel} run from {pool.vendor}</span>
          <span className="num block text-[13px] text-muted">Leaves in {minsLeft(pool.closes_at)} min · {pool.orders} {pool.orders === 1 ? "order" : "orders"} in it · delivery {inr(POOL_DELIVERY)}, no small-order fee</span>
          {save > 0 && <span className="sticker num mt-1.5 bg-lime text-[11px]">Saves {inr(save)}</span>}
          {pool.demo && <span className="mt-1 block text-[11px] text-subtle">Simulated run for the demo</span>}
        </span>
      </button>
    );
  }
  if (pool?.joined || !spot) return null;
  const on = mode === "open";
  return (
    <button type="button" aria-pressed={on} onClick={() => setMode(on ? "solo" : "open")}
      className="press flex items-start gap-3 rounded-2xl border-2 border-dashed border-ink p-3 text-left aria-pressed:border-solid aria-pressed:bg-sky-soft">
      <span className={`mt-0.5 grid size-6 shrink-0 place-items-center rounded-lg border-2 border-ink ${on ? "bg-ink text-white" : "bg-surface"}`}>{on && <Check className="size-4" strokeWidth={3} aria-hidden />}</span>
      <span className="min-w-0">
        <span className="block font-bold leading-snug">Start a hostel run</span>
        <span className="block text-[13px] text-muted">For 15 min, hostel-mates ordering from {s.vendor} ride along to {spot} for {inr(POOL_DELIVERY)} delivery. They won&apos;t see it&apos;s you.</span>
      </span>
    </button>
  );
}

// Confirm + done sheets and the order call, shared by Home and Order.
export function useCheckout(family: StudentFamily, onPlaced?: () => void) {
  const { refresh, toast, me } = useApp();
  const profile = me?.profile;
  const spot = [profile?.gate, profile?.hostel].filter(Boolean).join(", ");
  const [confirm, setConfirm] = useState<Suggestion | null>(null);
  const [done, setDone] = useState<{ s: Suggestion; eta: number; ref: string; bonus: number; balance: number; run: "join" | "open" | "solo" } | null>(null);
  const [pool, setPool] = useState<Pool | null>(null);
  const [mode, setMode] = useState<"solo" | "join" | "open">("solo");
  const asked = useRef<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  const start = useCallback((s: Suggestion) => {
    setErr(null); setConfirm(s); setPool(null); setMode("solo");
    asked.current = s.id;
    api<{ pool: Pool | null }>(`/api/pool?vendor=${encodeURIComponent(s.vendor)}&server=${s.server}`).then((r) => {
      if (asked.current !== s.id) return;
      setPool(r.pool);
      if (r.pool && !r.pool.joined) setMode("join"); // cheaper, so it's the default
    }, () => {});
  }, []);

  // What this order costs with the run choice applied. Matches what /api/order charges.
  const priced = confirm && (mode === "join"
    ? priceFees(confirm.server, confirm.price, new Date(), { pooled: true })
    : { lines: confirm.fees?.lines ?? [{ key: "delivery" as const, label: "Delivery", amount: confirm.fee }], total: confirm.total, nudge: confirm.fees?.nudge });

  async function order(s: Suggestion) {
    if (!priced) return;
    setBusy(true); setErr(null);
    const run = mode === "join" && pool ? { join: pool.id } : mode === "open" ? "open" : undefined;
    try {
      const r = await api<{ eta: number; order_ref: string; bonus: number; balance: number; streak: number }>("/api/order",
        { ...(s.ticket ? { ticket: s.ticket } : { item_id: s.id }), expect: priced.total, ...(run ? { pool: run } : {}) });
      clearPicks(); // balances and tickets changed
      setConfirm(null);
      setDone({ s, eta: r.eta, ref: r.order_ref, bonus: r.bonus, balance: r.balance, run: run ? mode : "solo" });
      if (r.bonus) toast(`5 healthy in a row · +${inr(r.bonus)} bonus`, "party");
      else if (s.healthy && r.streak > 1) toast(`${r.streak} healthy meals in a row`);
      onPlaced?.();
      await refresh();
    } catch (e) { setErr((e as Error).message); }
    setBusy(false);
  }

  const sheets = (
    <>
      <Sheet open={!!confirm} onClose={() => setConfirm(null)} title="Confirm order">
        {confirm && priced && (
          <div className="grid gap-4">
            <div className="flex items-center gap-3">
              <Dish s={confirm} size={64} tone="sun" />
              <div className="min-w-0">
                <div className="flex items-center gap-2 font-display text-lg font-bold leading-tight"><VegMark veg={confirm.veg} />{confirm.name}</div>
                <div className="text-[13px] text-muted">{confirm.vendor}{confirm.eta ? ` · arrives in about ${confirm.eta} min` : ""}</div>
              </div>
            </div>
            <dl className="num grid grid-cols-2 gap-y-2 rounded-2xl border-2 border-ink bg-sunken p-4 text-sm">
              <dt className="text-muted">Item</dt><dd className="text-right font-semibold">{inr(confirm.price)}</dd>
              {priced.lines.map((l) => (
                <Fragment key={l.key}><dt className="text-muted">{l.label}</dt><dd className="text-right font-semibold">{inr(l.amount)}</dd></Fragment>
              ))}
              <dt className="border-t-2 border-ink pt-2 font-bold">Total</dt><dd className="border-t-2 border-ink pt-2 text-right font-display text-lg font-extrabold">{inr(priced.total)}</dd>
              <dt className="text-muted">Allowance after</dt><dd className="text-right text-muted">{inr(family.balance - priced.total)}</dd>
            </dl>
            <RunChoice pool={pool} mode={mode} setMode={setMode} s={confirm} spot={spot} save={confirm.total - priceFees(confirm.server, confirm.price, new Date(), { pooled: true }).total} />
            {priced.nudge && mode !== "join" && (
              <p className="rounded-2xl border-2 border-dashed border-ink px-3 py-2 text-sm">
                <span className="font-semibold">Add <span className="num">{inr(priced.nudge.more)}</span> more food</span> and the <span className="num">{inr(priced.nudge.saves)}</span> small-order fee goes away.
              </p>
            )}
            <GateNote g={gateCheck(confirm.eta, profile?.curfew)} long />
            {spot
              ? <p className="inline-flex items-center gap-1.5 text-sm font-semibold"><MapPin className="size-4 shrink-0" aria-hidden />Rider meets you at {spot}</p>
              : <Link href="/app/me" className="inline-flex items-center gap-1.5 text-sm font-semibold underline underline-offset-2"><MapPin className="size-4 shrink-0" aria-hidden />Add your hostel gate so riders find you</Link>}
            {confirm.live && confirm.restaurantId && <Offers restaurantId={confirm.restaurantId} />}
            {confirm.healthy && family.healthy_bonus > 0 && <p className="inline-flex items-center gap-1.5 text-sm font-semibold"><Leaf className="size-4 text-ok" aria-hidden />Counts toward your healthy streak bonus.</p>}
            {err && <Alert kind="err">{err}</Alert>}
            <button className="btn w-full" disabled={busy} onClick={() => order(confirm)}>{busy ? <><Spinner /> Placing order…</> : `Pay ${inr(priced.total)} from allowance`}</button>
            <p className="text-center text-xs text-subtle">{confirm.live ? "Live Swiggy price, fees estimated · test mode: charged to your allowance, no real Swiggy order is placed" : "Fees estimated · test mode, no real Swiggy order yet"}</p>
          </div>
        )}
      </Sheet>

      <Sheet open={!!done} onClose={() => setDone(null)} title="Order placed">
        {done && (
          <div className="grid justify-items-center gap-2 pb-1 text-center">
            <span className="animate-pop relative">
              <Food src={dishArt(done.s.name)} size={96} tone="lime" />
              <span className="absolute -bottom-2 -right-2 grid size-10 place-items-center rounded-full border-2 border-ink bg-grape text-white"><Bike className="size-5" strokeWidth={2.4} /></span>
            </span>
            <div className="mt-3 font-display text-2xl font-extrabold tracking-tight">{done.s.name}</div>
            <p className="num text-sm text-muted">{done.eta ? `On the way · about ${done.eta} min` : "Logged"} · {done.ref}</p>
            {done.eta > 0 && spot && <p className="text-sm font-semibold">Meet the rider at {spot}</p>}
            {done.run !== "solo" && (
              <p className="inline-flex items-center gap-1.5 rounded-full border-2 border-ink bg-sky-soft px-3 py-1 text-sm font-semibold">
                <Users className="size-4" aria-hidden />{done.run === "join" ? "Riding in your hostel's run" : "Your run is open for 15 min"}
              </p>
            )}
            <div className="mt-3 grid w-full grid-cols-2 gap-2">
              <div className="rounded-2xl border-2 border-ink bg-sun-soft p-3"><div className="num font-display text-xl font-extrabold">{inr(done.balance)}</div><div className="text-xs font-semibold text-muted">left this month</div></div>
              <div className={`rounded-2xl border-2 border-ink p-3 ${done.s.healthy ? "bg-lime-soft" : "bg-pink-soft"}`}>
                <div className="font-display text-xl font-extrabold">{done.s.healthy ? "Healthy" : "Treat"}</div>
                <div className="text-xs font-semibold text-muted">{done.s.healthy ? "streak keeps going" : "logged, no judgement"}</div>
              </div>
            </div>
            {done.bonus > 0 && <div className="mt-1 w-full"><Alert kind="ok">Healthy streak bonus: +{inr(done.bonus)} added</Alert></div>}
            <button className="btn mt-3 w-full" onClick={() => setDone(null)}>Done</button>
          </div>
        )}
      </Sheet>
    </>
  );

  return { start, sheets, busy, err };
}
