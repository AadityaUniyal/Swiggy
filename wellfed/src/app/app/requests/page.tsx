"use client";

import { useState } from "react";
import { Inbox } from "lucide-react";
import { EmojiAvatar } from "@/components/brand";
import { Empty, PageHeader, Section, Spinner, api } from "@/components/ui";
import { ART } from "@/lib/food-art";
import { inr, timeAgo } from "@/lib/money";
import { useApp } from "../app-context";
import { RequestRow } from "../parts";

export default function RequestsPage() {
  const { me, refresh, toast } = useApp();
  const [busy, setBusy] = useState<string | null>(null);
  if (me?.profile?.role !== "parent") return <Empty icon={Inbox} title="For parents" body="Top-up requests from your child show up here." />;
  const all = (me.families ?? []).flatMap((f) => f.requests.map((r) => ({ ...r, student: f.student })));
  const pending = all.filter((r) => r.status === "pending");
  const done = all.filter((r) => r.status !== "pending");
  const kids = (me.families ?? []).map((f) => f.student.full_name.split(" ")[0]).filter(Boolean);
  const kid = kids.length === 1 ? kids[0] : "your child";

  async function decide(id: string, approve: boolean, amount: number, name: string) {
    setBusy(id);
    try {
      await api(`/api/requests/${id}`, { approve });
      toast(approve ? `Sent ${inr(amount)} to ${name}` : "Request declined");
      await refresh();
    } catch (e) { toast((e as Error).message, "err"); }
    setBusy(null);
  }

  return (
    <div className="mx-auto grid max-w-2xl gap-6">
      <PageHeader title="Requests" sub={pending.length ? `${pending.length} waiting for you` : undefined} />
      {pending.length === 0 ? (
        <Empty art={ART.party} title="You're all caught up" body={`When ${kid} asks for a top-up, it shows up here with the reason.`} />
      ) : (
        <div className="grid gap-3">
          {pending.map((r) => {
            const name = r.student.full_name.split(" ")[0];
            return (
              <div key={r.id} className="card pop animate-rise grid gap-4 p-5">
                <div className="flex items-center gap-3">
                  <EmojiAvatar emoji={r.student.avatar} role="student" size={48} />
                  <div className="min-w-0 flex-1">
                    <div className="text-[15px] font-semibold"><b className="font-extrabold">{name}</b> asked for a top-up</div>
                    <div className="text-[13px] text-muted">{timeAgo(r.created_at)}</div>
                  </div>
                  <div className="num rounded-xl border-2 border-ink bg-sun px-2.5 py-1 font-display text-2xl font-extrabold tracking-tight">{inr(r.amount)}</div>
                </div>
                <p className="rounded-2xl border-2 border-ink bg-pink-soft px-4 py-3 text-[15px] font-medium text-ink">“{r.reason}”</p>
                <div className="grid grid-cols-2 gap-2">
                  <button className="btn-ghost" disabled={!!busy} onClick={() => decide(r.id, false, r.amount, name)}>Decline</button>
                  <button className="btn" disabled={!!busy} onClick={() => decide(r.id, true, r.amount, name)}>{busy === r.id ? <><Spinner /> Paying…</> : `Approve · ${inr(r.amount)}`}</button>
                </div>
              </div>
            );
          })}
        </div>
      )}
      {done.length > 0 && (
        <Section title="Answered">
          <ul className="group-list">{done.map((r) => <RequestRow key={r.id} r={r} />)}</ul>
        </Section>
      )}
    </div>
  );
}
