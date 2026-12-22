"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Check, Link2 } from "lucide-react";
import { EmojiAvatar, Wordmark } from "@/components/brand";
import { Alert, Food, Spinner, api } from "@/components/ui";
import { ART } from "@/lib/food-art";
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
    <div className="relative min-h-dvh overflow-hidden bg-pink-soft">
      <Food src={ART.thali} size={96} tile={false} className="animate-float absolute left-[7%] top-28 hidden -rotate-12 md:inline-grid" />
      <Food src={ART.money} size={80} tile={false} className="animate-float absolute bottom-20 right-[8%] hidden md:inline-grid" />
      <div className="relative mx-auto flex min-h-dvh max-w-md flex-col px-5 py-6 sm:py-10">
        <Link href="/" className="w-fit" aria-label="WellFed home"><Wordmark size={30} /></Link>

        {err && !preview ? (
          <div className="card pop animate-rise mt-12 grid justify-items-center gap-3 px-6 py-10 text-center">
            <span className="grid size-14 place-items-center rounded-full border-2 border-ink bg-sun-soft"><Link2 className="size-6" strokeWidth={2.2} /></span>
            <h1 className="mt-1 font-display text-2xl font-extrabold tracking-tight">This invite doesn&apos;t work any more</h1>
            <p className="text-[15px] text-muted">Invites expire after 7 days or once used. Ask your child to send a fresh one from the Family tab.</p>
            <Link href="/" className="btn-ghost mt-3 w-full">Go to WellFed</Link>
          </div>
        ) : !preview ? (
          <div className="skeleton mt-12 h-[460px]" aria-busy="true" aria-label="Loading invite" />
        ) : (
          <div className="animate-rise mt-12 grid gap-4">
            <div className="card pop relative overflow-hidden p-0">
              <Food src={ART.party} size={56} tile={false} className="animate-wiggle absolute right-3 top-3" />
              <div className="grid justify-items-center gap-3 px-6 pb-6 pt-8 text-center">
                <EmojiAvatar emoji={preview.avatar} role="student" size={84} className="shadow-[3px_3px_0_var(--color-ink)]" />
                <span className="sticker mt-1 bg-pink">You&apos;re invited</span>
                <h1 className="font-display text-[28px] font-extrabold leading-[1.05] tracking-tight">{preview.student} invited you to WellFed</h1>
                <p className="text-sm text-muted">
                  {preview.college ?? "College"} · usually spends about <span className="num font-bold text-ink">{inr(preview.monthly_need)}</span> a month on food outside the mess
                </p>
              </div>
              <ul className="grid gap-3 border-t-2 border-ink bg-lime-soft px-6 py-5 text-[15px]">
                {["The money can only be spent on food.", `Every week you see how many meals ${preview.student} ate and how healthy they were.`,
                  `You never see what was ordered. ${preview.student} decides what's shared.`, "Reward healthy eating with a small streak bonus, if you like."]
                  .map((t) => (
                    <li key={t} className="flex gap-3">
                      <span className="mt-0.5 grid size-6 shrink-0 place-items-center rounded-full border-2 border-ink bg-lime"><Check className="size-3.5" strokeWidth={3} aria-hidden /></span>
                      <span className="font-medium text-ink">{t}</span>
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
            <p className="text-center text-[13px] font-semibold text-muted">No app download needed. Payments by UPI, in test mode for now.</p>
          </div>
        )}
      </div>
    </div>
  );
}
