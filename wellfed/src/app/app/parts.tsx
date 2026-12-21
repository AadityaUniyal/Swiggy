"use client";

import { useState, type ReactNode } from "react";
import { Sheet, api } from "@/components/ui";
import { inr, timeAgo } from "@/lib/money";
import type { Entry } from "@/lib/types";
import { useApp } from "./app-context";

const KIND: Record<Entry["kind"], { label: string; icon: string }> = {
  allowance: { label: "Monthly allowance", icon: "🗓️" },
  topup: { label: "Top-up", icon: "➕" },
  treat: { label: "Treat", icon: "🍰" },
  bonus: { label: "Healthy streak bonus", icon: "🏆" },
  meal: { label: "Meal", icon: "🛵" },
  mess: { label: "Ate at the mess", icon: "🍛" },
};

export function LedgerRow({ e, privateView = true }: { e: Pick<Entry, "kind" | "amount" | "note" | "created_at"> & Partial<Entry>; privateView?: boolean }) {
  const k = KIND[e.kind];
  const title = privateView && (e.kind === "meal" || e.kind === "mess") && e.details?.title ? e.details.title : k.label;
  return (
    <li className="flex items-center gap-3 py-3">
      <span className={`grid size-11 shrink-0 place-items-center rounded-2xl text-xl ${e.amount > 0 ? "bg-leaf-soft" : e.kind === "mess" ? "bg-turmeric-soft" : "bg-cream"}`}>{k.icon}</span>
      <span className="min-w-0 flex-1">
        <span className="block truncate text-sm font-semibold">{title}</span>
        <span className="block truncate text-xs text-muted">
          {timeAgo(e.created_at)}
          {privateView && e.details?.vendor ? ` · ${e.details.vendor}` : ""}
          {e.note ? ` · “${e.note}”` : ""}
        </span>
      </span>
      <span className="text-right">
        <span className={`block text-sm font-bold ${e.amount > 0 ? "text-leaf" : ""}`}>
          {e.amount === 0 ? "₹0" : `${e.amount > 0 ? "+" : "−"}${inr(Math.abs(e.amount))}`}
        </span>
        {e.healthy && <span className="text-[10px] font-semibold text-leaf">healthy</span>}
      </span>
    </li>
  );
}

export function Section({ title, action, children }: { title: string; action?: ReactNode; children: ReactNode }) {
  return (
    <section className="grid gap-3">
      <div className="flex items-end justify-between px-1">
        <h2 className="font-display text-lg font-bold">{title}</h2>
        {action}
      </div>
      {children}
    </section>
  );
}

export function Tile({ value, label, tone = "white", locked }: { value: ReactNode; label: string; tone?: "white" | "leaf" | "turmeric" | "berry" | "sky"; locked?: boolean }) {
  const cls = { white: "bg-white ring-1 ring-line", leaf: "bg-leaf-soft", turmeric: "bg-turmeric-soft", berry: "bg-berry-soft", sky: "bg-sky-soft" }[tone];
  return (
    <div className={`rounded-3xl p-4 ${cls}`}>
      <div className="font-display text-2xl font-extrabold leading-none">{locked ? "🔒" : value}</div>
      <div className="mt-1.5 text-xs font-medium text-muted">{locked ? "not shared" : label}</div>
    </div>
  );
}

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

  async function pay() {
    setStage("paying"); setErr(null);
    try {
      const [r] = await Promise.all([
        api<{ payment_ref: string }>("/api/fund", { family_id: familyId, kind, amount, note: note || undefined }),
        new Promise((res) => setTimeout(res, 900)),
      ]);
      setRef(r.payment_ref); setStage("done");
      await refresh();
      toast(`${inr(amount)} sent 💸`);
    } catch (e) { setErr((e as Error).message); setStage("form"); }
  }
  function close() { setStage("form"); setErr(null); onClose(); }

  return (
    <Sheet open={open} onClose={close} title={stage === "done" ? "Payment successful" : title}>
      {stage === "done" ? (
        <div className="grid justify-items-center gap-3 py-4 text-center">
          <div className="animate-pop grid size-20 place-items-center rounded-full bg-leaf text-4xl text-white">✓</div>
          <div className="font-display text-3xl font-extrabold">{inr(amount)}</div>
          <p className="text-sm text-muted">Added to the food allowance. Ref {ref} (demo payment, no real money moved).</p>
          <button className="btn mt-2 w-full" onClick={close}>Done</button>
        </div>
      ) : (
        <div className="grid gap-4">
          {editable ? (
            <div className="rounded-3xl bg-cream p-4 text-center">
              <div className="font-display text-4xl font-extrabold">{inr(amount)}</div>
              <div className="mt-3 flex flex-wrap justify-center gap-2">
                {(kind === "allowance" ? [3000, 4000, 5000, 6000, 8000] : kind === "treat" ? [150, 250, 500] : [300, 500, 1000, 2000]).map((a) => (
                  <button key={a} onClick={() => setAmount(a)} className={`chip py-1.5 text-sm tap ${amount === a ? "bg-ink text-white" : "bg-white ring-1 ring-line"}`}>{inr(a)}</button>
                ))}
              </div>
              <input type="number" min={50} max={30000} step={50} value={amount} onChange={(e) => setAmount(Number(e.target.value))}
                className="field mt-3 text-center" aria-label="Amount" />
            </div>
          ) : (
            <div className="rounded-3xl bg-cream p-4 text-center font-display text-4xl font-extrabold">{inr(amount)}</div>
          )}
          {kind !== "allowance" && (
            <div>
              <label className="label" htmlFor="note">Add a note (they&apos;ll see it)</label>
              <input id="note" className="field" maxLength={160} value={note} onChange={(e) => setNote(e.target.value)} placeholder="All the best for exams! 💛" />
            </div>
          )}
          {err && <p className="text-sm text-berry">{err}</p>}
          <button className="btn w-full" disabled={stage === "paying" || amount < 50 || amount > 30000} onClick={pay}>
            {stage === "paying" ? <><span className="size-4 animate-spin rounded-full border-2 border-white/40 border-t-white" /> Processing UPI…</> : `Pay ${inr(amount)} with UPI`}
          </button>
          <p className="text-center text-[11px] text-muted">Demo payment · no real money moves in this prototype</p>
        </div>
      )}
    </Sheet>
  );
}
