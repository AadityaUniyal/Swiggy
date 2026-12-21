"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { EmojiAvatar, Wordmark } from "@/components/brand";
import { Alert, api } from "@/components/ui";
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
    <div className="mx-auto flex min-h-dvh max-w-md flex-col px-5 py-6">
      <Wordmark size={28} />
      {err && !preview ? (
        <div className="mt-16 grid gap-4 text-center">
          <div className="text-5xl">🔗</div>
          <h1 className="font-display text-2xl font-extrabold">This invite doesn&apos;t work any more</h1>
          <p className="text-muted">Invites expire after 7 days or once used. Ask your child to send a fresh one from the Family tab.</p>
        </div>
      ) : !preview ? (
        <div className="skeleton mt-10 h-80" />
      ) : (
        <div className="animate-rise mt-10 grid gap-5">
          <div className="card grid justify-items-center gap-3 bg-gradient-to-b from-turmeric-soft to-white py-8 text-center">
            <EmojiAvatar emoji={preview.avatar} role="student" size={84} ring />
            <h1 className="font-display text-2xl font-extrabold leading-tight">{preview.student} invited you to WellFed 💛</h1>
            <p className="text-sm text-muted">{preview.college ?? "College"} · usually spends about {inr(preview.monthly_need)} a month on food outside the mess</p>
          </div>
          <ul className="grid gap-2 text-sm">
            {["The money can only be spent on food.", `Every week you see how many meals ${preview.student} ate and how healthy they were.`,
              `You never see what was ordered. ${preview.student} decides what's shared.`, "Reward healthy eating with a small streak bonus, if you like."]
              .map((t) => <li key={t} className="flex gap-2"><span className="text-leaf">✓</span>{t}</li>)}
          </ul>
          {err && <Alert kind="err">{err}</Alert>}
          {preview.taken ? (
            <Alert kind="info">A parent has already joined. If that was you, sign in.</Alert>
          ) : me === null ? (
            <div className="skeleton h-12" />
          ) : !signedIn ? (
            <div className="grid gap-2">
              <button className="btn" onClick={() => startAccount("signup")}>Create a parent account</button>
              <button className="btn-ghost" onClick={() => startAccount("signin")}>I already have an account</button>
            </div>
          ) : !profile ? (
            <button className="btn" onClick={() => { sessionStorage.setItem("wf_join_code", code); router.push("/onboarding"); }}>Finish setting up</button>
          ) : profile.role === "parent" ? (
            <button className="btn" disabled={busy} onClick={connect}>{busy ? "Connecting…" : `Connect with ${preview.student}`}</button>
          ) : (
            <Alert kind="info">You&apos;re signed in as a student. Parents need their own account; open this link on your parent&apos;s phone.</Alert>
          )}
        </div>
      )}
    </div>
  );
}
