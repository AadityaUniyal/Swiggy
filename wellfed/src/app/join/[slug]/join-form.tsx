"use client";

import { useState, useSyncExternalStore } from "react";
import { useRouter } from "next/navigation";

// The invite code travels in the link's #fragment, which browsers never send to the server.
const subscribe = () => () => {};
const codeFromHash = () => new URLSearchParams(window.location.hash.slice(1)).get("code") ?? "";

export default function JoinForm({ slug, studentName }: { slug: string; studentName: string }) {
  const router = useRouter();
  const hashCode = useSyncExternalStore(subscribe, codeFromHash, () => "");
  const [typed, setTyped] = useState<string | null>(null);
  const code = typed ?? hashCode;
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    setBusy(true); setErr(null);
    const res = await fetch(`/api/families/${slug}/join`, {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ parent_name: f.get("parent_name"), code }),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) { setErr(data.error ?? "Something went wrong."); setBusy(false); return; }
    history.replaceState(null, "", window.location.pathname); // drop the used code from the address bar
    router.push(`/f/${slug}?as=parent`);
  }

  return (
    <form onSubmit={submit} className="card grid gap-4">
      <div>
        <label className="label" htmlFor="parent_name">Your name</label>
        <input id="parent_name" name="parent_name" required maxLength={40} className="field" placeholder={`${studentName}'s mom / dad`} />
      </div>
      <div>
        <label className="label" htmlFor="code">Invite code</label>
        <input id="code" value={code} onChange={(e) => setTyped(e.target.value.toUpperCase())} required minLength={4} maxLength={16}
          className="field font-mono tracking-widest" placeholder="8 letters" />
      </div>
      {err && <p className="rounded-xl bg-berry-soft px-3 py-2 text-sm text-berry">{err}</p>}
      <button className="btn" disabled={busy}>{busy ? "Joining…" : "Join and set the allowance"}</button>
    </form>
  );
}
