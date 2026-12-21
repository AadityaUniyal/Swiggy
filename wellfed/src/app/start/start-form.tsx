"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

export default function StartForm() {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    setBusy(true); setErr(null);
    const res = await fetch("/api/families", {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        student_name: f.get("student_name"), college: f.get("college"), city: f.get("city"),
        monthly_need: Number(f.get("monthly_need")),
      }),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) { setErr(data.error ?? "Something went wrong."); setBusy(false); return; }
    // The invite code is shown once on the next screen; it is never stored in plain text.
    sessionStorage.setItem(`wf_invite_${data.slug}`, data.invite_code);
    router.push(`/f/${data.slug}`);
  }

  return (
    <form onSubmit={submit} className="card grid gap-4">
      <div>
        <label className="label" htmlFor="student_name">Your first name</label>
        <input id="student_name" name="student_name" required maxLength={40} className="field" placeholder="Aarav" />
      </div>
      <div className="grid gap-4 sm:grid-cols-[1.4fr_1fr]">
        <div>
          <label className="label" htmlFor="college">College</label>
          <input id="college" name="college" required maxLength={80} className="field" placeholder="Graphic Era University" />
        </div>
        <div>
          <label className="label" htmlFor="city">City</label>
          <input id="city" name="city" maxLength={40} className="field" defaultValue="Dehradun" />
        </div>
      </div>
      <div>
        <label className="label" htmlFor="monthly_need">What you usually spend on food outside the mess, per month</label>
        <div className="flex items-center gap-2">
          <span className="font-semibold">₹</span>
          <input id="monthly_need" name="monthly_need" type="number" required min={500} max={30000} step={100} defaultValue={4000} className="field" />
        </div>
        <p className="mt-1 text-xs text-muted">Your parent sees this as a suggestion and picks the actual amount.</p>
      </div>
      {err && <p className="rounded-xl bg-berry-soft px-3 py-2 text-sm text-berry">{err}</p>}
      <button className="btn" disabled={busy}>{busy ? "Setting up…" : "Continue"}</button>
    </form>
  );
}
