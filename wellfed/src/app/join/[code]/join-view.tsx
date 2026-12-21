"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Check, Link2 } from "lucide-react";
import { EmojiAvatar, Wordmark } from "@/components/brand";
import { Alert, Spinner, api } from "@/components/ui";
import { inr } from "@/lib/money";
import type { Me } from "@/lib/types";

type Preview = { student: string; avatar: string; college: string | null; monthly_need: number; taken: boolean };

export default function JoinView({ code }: { code: string }) {
  const router = useRouter();
  const [preview, setPreview] = useState<Preview | null>(null);
  const [me, setMe] = useState<Me | null | "signed-out">(null);
  const [err, setErr] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    api<Preview>(`/api/invite/${code}`).then(setPreview).catch((e) => setErr(e.message));
    api<Me>("/api/me").then(setMe).catch(() => setMe("signed-out"));
  }, [code]);

  function startAccount(mode: "signup" | "signin") {
    sessionStorage.setItem("wf_join_code", code);
    router.push(`/login?mode=${mode}&next=${encodeURIComponent(`/join/${code}`)}`);
  }

  async function connect() {
    setBusy(true); setErr(null);
    try { await api("/api/invite/claim", { code }); router.replace("/app"); }
    catch (e) { setErr((e as Error).message); setBusy(false); }
  }

  const signedIn = me && me !== "signed-out";
  const profile = signedIn ? (me as Me).profile : null;

  return (
    <div className="min-h-dvh bg-canvas">
      <div className="mx-auto flex min-h-dvh max-w-md flex-col px-5 py-6 sm:py-10">
        <Link href="/" className="w-fit" aria-label="WellFed home"><Wordmark size={28} /></Link>

        {err && !preview ? (
          <div className="card animate-rise mt-12 grid justify-items-center gap-3 px-6 py-10 text-center">
            <span className="grid size-14 place-items-center rounded-full bg-sunken text-muted"><Link2 className="size-6" strokeWidth={1.8} /></span>
            <h1 className="mt-1 font-display text-2xl font-semibold tracking-tight">This invite doesn&apos;t work any more</h1>
            <p className="text-[15px] text-muted">Invites expire after 7 days or once used. Ask your child to send a fresh one from the Family tab.</p>
            <Link href="/" className="btn-ghost mt-3 w-full">Go to WellFed</Link>
          </div>
        ) : !preview ? (
          <div className="skeleton mt-12 h-[460px]" aria-busy="true" aria-label="Loading invite" />
        ) : (
          <div className="animate-rise mt-12 grid gap-4">
            <div className="overflow-hidden rounded-2xl bg-surface shadow-[0_0_0_1px_var(--color-line),0_1px_2px_rgba(17,17,24,0.04)]">
              <div className="grid justify-items-center gap-3 px-6 pb-6 pt-8 text-center">
                <EmojiAvatar emoji={preview.avatar} size={80} />
                <div className="eyebrow mt-1">You&apos;re invited</div>
                <h1 className="font-display text-[26px] font-semibold leading-tight tracking-tight">{preview.student} invited you to WellFed</h1>
                <p className="text-sm text-muted">
                  {preview.college ?? "College"} · usually spends about <span className="num font-medium text-ink-2">{inr(preview.monthly_need)}</span> a month on food outside the mess
                </p>
              </div>
              <ul className="grid gap-3 border-t border-line px-6 py-5 text-[15px]">
                {["The money can only be spent on food.", `Every week you see how many meals ${preview.student} ate and how healthy they were.`,
                  `You never see what was ordered. ${preview.student} decides what's shared.`, "Reward healthy eating with a small streak bonus, if you like."]
                  .map((t) => (
                    <li key={t} className="flex gap-3">
                      <span className="mt-0.5 grid size-5 shrink-0 place-items-center rounded-full bg-ok-soft text-ok"><Check className="size-3" strokeWidth={3} aria-hidden /></span>
                      <span className="text-ink-2">{t}</span>
                    </li>
                  ))}
              </ul>
            </div>

            {err && <Alert kind="err">{err}</Alert>}
            {preview.taken ? (
              <Alert kind="info">A parent has already joined. If that was you, sign in.</Alert>
            ) : me === null ? (
              <div className="skeleton h-12" />
            ) : !signedIn ? (
              <div className="grid gap-2.5">
                <button className="btn" onClick={() => startAccount("signup")}>Create a parent account</button>
                <button className="btn-ghost" onClick={() => startAccount("signin")}>I already have an account</button>
              </div>
            ) : !profile ? (
              <button className="btn" onClick={() => { sessionStorage.setItem("wf_join_code", code); router.push("/onboarding"); }}>Finish setting up</button>
            ) : profile.role === "parent" ? (
              <button className="btn" disabled={busy} onClick={connect}>{busy ? <><Spinner /> Connecting…</> : `Connect with ${preview.student}`}</button>
            ) : (
              <Alert kind="info">You&apos;re signed in as a student. Parents need their own account, so open this link on your parent&apos;s phone.</Alert>
            )}
            <p className="text-center text-[13px] text-subtle">No app download needed. Payments by UPI.</p>
          </div>
        )}
      </div>
    </div>
  );
}
