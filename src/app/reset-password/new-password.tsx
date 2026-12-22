"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Alert, Spinner } from "@/components/ui";
import { browserSupabase } from "@/lib/supabase/client";

// Reached from the reset email, after /auth/callback has signed the user in.
export default function NewPassword() {
  const router = useRouter();
  const [ready, setReady] = useState<boolean | null>(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  useEffect(() => {
    browserSupabase().auth.getUser().then(({ data }) => setReady(!!data.user));
  }, []);

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const password = String(f.get("password"));
    if (password !== String(f.get("confirm"))) return setErr("The two passwords don't match.");
    setBusy(true); setErr(null);
    const { error } = await browserSupabase().auth.updateUser({ password });
    setBusy(false);
    if (error) return setErr(/different from the old/i.test(error.message) ? "Pick a password you haven't used here before." : error.message);
    router.replace("/app");
    router.refresh();
  }

  if (ready === null) return <div className="skeleton h-72 w-full" />;
  if (!ready) {
    return (
      <div className="card pop grid w-full gap-4 p-6">
        <h1 className="font-display text-[28px] font-extrabold leading-tight tracking-tight">Link expired</h1>
        <p className="text-[15px] text-muted">Reset links work once, in the browser that asked for them.</p>
        <Link href="/login?mode=signin" className="btn">Back to sign in</Link>
      </div>
    );
  }
  return (
    <form onSubmit={submit} className="card pop grid w-full gap-4 p-6">
      <h1 className="font-display text-[28px] font-extrabold leading-tight tracking-tight">Set a new password</h1>
      <div>
        <label className="label" htmlFor="password">New password</label>
        <input id="password" name="password" type="password" required minLength={8} autoComplete="new-password" className="field" placeholder="8+ characters" />
      </div>
      <div>
        <label className="label" htmlFor="confirm">Type it again</label>
        <input id="confirm" name="confirm" type="password" required minLength={8} autoComplete="new-password" className="field" />
      </div>
      {err && <Alert kind="err">{err}</Alert>}
      <button className="btn w-full" disabled={busy}>{busy ? <><Spinner /> Saving…</> : "Save and continue"}</button>
    </form>
  );
}
