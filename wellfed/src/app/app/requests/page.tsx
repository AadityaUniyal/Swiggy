"use client";

import { useState } from "react";
import { EmojiAvatar } from "@/components/brand";
import { Empty, api } from "@/components/ui";
import { inr, timeAgo } from "@/lib/money";
import { useApp } from "../app-context";
import { Section } from "../parts";

export default function RequestsPage() {
  const { me, refresh, toast } = useApp();
  const [busy, setBusy] = useState<string | null>(null);
  if (me?.profile?.role !== "parent") return <Empty emoji="📨" title="For parents" body="Top-up requests from your child show up here." />;
  const all = (me.families ?? []).flatMap((f) => f.requests.map((r) => ({ ...r, student: f.student })));
  const pending = all.filter((r) => r.status === "pending");
  const done = all.filter((r) => r.status !== "pending");

  async function decide(id: string, approve: boolean, amount: number, name: string) {
    setBusy(id);
    try {
      await api(`/api/requests/${id}`, { approve });
      toast(approve ? `Sent ${inr(amount)} to ${name} 💸` : "Request declined");
      await refresh();
    } catch (e) { toast((e as Error).message, "err"); }
    setBusy(null);
  }

  return (
    <div className="grid gap-6 pt-2">
      <h1 className="font-display text-3xl font-extrabold tracking-tight">Requests</h1>
      {pending.length === 0 ? (
        <Empty emoji="📭" title="No requests right now" body="When your child asks for a top-up, it shows up here with their reason." />
      ) : (
        <div className="grid gap-3">
          {pending.map((r) => {
            const name = r.student.full_name.split(" ")[0];
            return (
              <div key={r.id} className="card animate-rise grid gap-4">
                <div className="flex items-center gap-3">
                  <EmojiAvatar emoji={r.student.avatar} role="student" size={44} />
                  <div className="flex-1"><b>{name}</b> asked for <b>{inr(r.amount)}</b><div className="text-xs text-muted">{timeAgo(r.created_at)}</div></div>
                </div>
                <p className="rounded-2xl bg-cream p-3 text-sm">“{r.reason}”</p>
                <div className="grid grid-cols-2 gap-2">
                  <button className="btn-ghost" disabled={!!busy} onClick={() => decide(r.id, false, r.amount, name)}>Not now</button>
                  <button className="btn" disabled={!!busy} onClick={() => decide(r.id, true, r.amount, name)}>{busy === r.id ? "Paying…" : `Send ${inr(r.amount)}`}</button>
                </div>
              </div>
            );
          })}
        </div>
      )}
      {done.length > 0 && (
        <Section title="Answered">
          <ul className="card divide-y divide-line py-1">
            {done.map((r) => (
              <li key={r.id} className="flex items-center justify-between gap-3 py-3 text-sm">
                <span>{inr(r.amount)} · {r.reason}<br /><span className="text-xs text-muted">{timeAgo(r.created_at)}</span></span>
                <span className={`chip ${r.status === "approved" ? "bg-leaf-soft text-leaf-dark" : "bg-berry-soft text-berry"}`}>{r.status}</span>
              </li>
            ))}
          </ul>
        </Section>
      )}
    </div>
  );
}
