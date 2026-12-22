"use client";

import { useState } from "react";
import { Bike, CalendarDays, Check, Gift, Leaf, Plus, Soup, Trophy } from "lucide-react";
import { Food, IconTile, Sheet, Spinner, api, type Icon, type Tone } from "@/components/ui";
import { ART, dishArt } from "@/lib/food-art";
import { inr, timeAgo } from "@/lib/money";
import type { Entry, TopupRequest } from "@/lib/types";
import { useApp } from "./app-context";

const KIND: Record<Entry["kind"], { label: string; icon: Icon; tone: Tone }> = {
  allowance: { label: "Monthly allowance", icon: CalendarDays, tone: "accent" },
  topup: { label: "Top-up", icon: Plus, tone: "sky" },
  treat: { label: "Treat", icon: Gift, tone: "pink" },
  bonus: { label: "Healthy streak bonus", icon: Trophy, tone: "lime" },
  meal: { label: "Delivery", icon: Bike, tone: "sun" },
  mess: { label: "Ate at the mess", icon: Soup, tone: "lime" },
};

// Approved top-ups are stored as "For: <reason>"; show just the reason.
export const cleanNote = (n?: string | null) => (n ?? "").replace(/^For:\s*/i, "").trim();

export function LedgerRow({ e, privateView = true }: { e: Pick<Entry, "kind" | "amount" | "note" | "created_at"> & Partial<Entry>; privateView?: boolean }) {
  const k = KIND[e.kind];
  const title = privateView && (e.kind === "meal" || e.kind === "mess") && e.details?.title ? e.details.title : k.label;
  const raw = cleanNote(e.note);
  // Bonus rows carry a stock note; a parent's own words are the only notes worth quoting.
  const note = e.kind === "bonus" || raw.toLowerCase() === k.label.toLowerCase() ? "" : raw;
  const sub = [timeAgo(e.created_at), privateView && e.details?.vendor, note && `“${note}”`].filter(Boolean).join(" · ");
  const food = privateView && (e.kind === "meal" || e.kind === "mess");
  return (
    <li className="flex items-center gap-3 px-4 py-3">
      {food ? <Food src={e.kind === "mess" ? ART.mess : dishArt(title)} size={42} tone={k.tone} /> : <IconTile icon={k.icon} tone={k.tone} size={42} />}
      <span className="min-w-0 flex-1">
        <span className="block truncate text-[15px] font-semibold">{title}</span>
        <span className="line-clamp-2 text-[13px] leading-snug text-muted">{sub}</span>
      </span>
      <span className="text-right">
        <span className={`num block text-[15px] font-bold ${e.amount > 0 ? "text-ok" : e.amount === 0 ? "text-muted" : "text-ink"}`}>
          {e.amount === 0 ? "₹0" : `${e.amount > 0 ? "+" : "−"}${inr(Math.abs(e.amount))}`}
        </span>
        {e.healthy && <span className="mt-0.5 inline-flex items-center gap-0.5 rounded-full bg-lime px-1.5 text-[11px] font-bold text-ink"><Leaf className="size-2.5" aria-hidden />Healthy</span>}
      </span>
    </li>
  );
}

const PRESETS = { allowance: [3000, 4000, 5000, 6000, 8000], treat: [150, 250, 500], topup: [300, 500, 1000, 2000] };

// Simulated UPI payment. Production: a UPI intent / payment gateway, ledger credited on webhook.
export function PaySheet({ open, onClose, familyId, kind, amount: initial, note: initialNote, title, editable = true }: {
  open: boolean; onClose: () => void; familyId: string; kind: "allowance" | "topup" | "treat"; amount: number; note?: string; title: string; editable?: boolean;
}) {
  const { refresh, toast } = useApp();
  const [amount, setAmount] = useState(initial);
  const [note, setNote] = useState(initialNote ?? "");
  const [stage, setStage] = useState<"form" | "paying" | "done">("form");
  const [ref, setRef] = useState("");
  const [err, setErr] = useState<string | null>(null);
  const valid = amount >= 50 && amount <= 30000;

  async function pay() {
    setStage("paying"); setErr(null);
    try {
      const [r] = await Promise.all([
        api<{ payment_ref: string }>("/api/fund", { family_id: familyId, kind, amount, note: note || undefined }),
        new Promise((res) => setTimeout(res, 900)),
      ]);
      setRef(r.payment_ref); setStage("done");
      await refresh();
      toast(`${inr(amount)} sent`);
    } catch (e) { setErr((e as Error).message); setStage("form"); }
  }
  function close() { setStage("form"); setErr(null); onClose(); }

  return (
    <Sheet open={open} onClose={close} title={stage === "done" ? "Payment complete" : title}>
      {stage === "done" ? (
        <div className="grid justify-items-center gap-2 pb-2 pt-4 text-center">
          <span className="animate-pop grid size-16 place-items-center rounded-full border-2 border-ink bg-lime shadow-[3px_3px_0_var(--color-ink)]"><Check className="size-8" strokeWidth={3} /></span>
          <div className="num mt-2 font-display text-5xl font-extrabold tracking-tight">{inr(amount)}</div>
          <p className="text-sm text-muted">Added to the food allowance</p>
          <p className="num text-xs text-subtle">Ref {ref} · test mode, no real money moved</p>
          <button className="btn mt-5 w-full" onClick={close}>Done</button>
        </div>
      ) : (
        <div className="grid gap-5">
          <div className="rounded-[20px] border-2 border-ink bg-sun-soft px-4 py-6 text-center">
            {editable ? (
              <label className="flex items-baseline justify-center gap-1 font-display font-extrabold tracking-tight">
                <span className="text-3xl text-muted">₹</span>
                <input type="number" inputMode="numeric" min={50} max={30000} step={50} value={amount || ""} onChange={(e) => setAmount(Number(e.target.value))}
                  className="num w-[6ch] bg-transparent text-center text-5xl outline-none [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none" aria-label="Amount in rupees" />
              </label>
            ) : <div className="num font-display text-5xl font-extrabold tracking-tight">{inr(amount)}</div>}
            {editable && (
              <div className="mt-4 flex flex-wrap justify-center gap-2">
                {PRESETS[kind].map((a) => (
                  <button key={a} type="button" onClick={() => setAmount(a)}
                    className={`num h-9 rounded-full border-2 border-ink px-3.5 text-sm font-bold transition ${amount === a ? "bg-ink text-white" : "bg-surface text-ink hover:bg-lime-soft"}`}>{inr(a)}</button>
                ))}
              </div>
            )}
          </div>
          {kind !== "allowance" && (
            <div>
              <label className="label" htmlFor="note">Note (they&apos;ll see it)</label>
              <input id="note" className="field" maxLength={160} value={note} onChange={(e) => setNote(e.target.value)} placeholder="All the best for your exams" />
            </div>
          )}
          {err && <p className="text-sm font-semibold text-bad">{err}</p>}
          <div className="grid gap-2">
            <button className="btn w-full" disabled={stage === "paying" || !valid} onClick={pay}>
              {stage === "paying" ? <><Spinner /> Processing UPI…</> : `Pay ${inr(amount || 0)} with UPI`}
            </button>
            <p className="text-center text-xs text-subtle">Test mode · no real money moves yet</p>
          </div>
        </div>
      )}
    </Sheet>
  );
}

export function RequestRow({ r }: { r: TopupRequest }) {
  const tone = r.status === "approved" ? "bg-lime" : r.status === "declined" ? "bg-pink" : "bg-sun";
  return (
    <li className="flex items-center justify-between gap-3 px-4 py-3">
      <span className="min-w-0">
        <span className="num block truncate text-[15px] font-bold">{inr(r.amount)}{r.reason && <span className="font-medium text-muted"> · {r.reason}</span>}</span>
        <span className="block text-[13px] text-muted">{timeAgo(r.created_at)}</span>
      </span>
      <span className={`sticker capitalize ${tone}`}>{r.status}</span>
    </li>
  );
}
