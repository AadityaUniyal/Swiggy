"use client";

import { useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Eye, EyeOff, ShieldCheck } from "lucide-react";
import { browserSupabase } from "@/lib/supabase/client";
import { Alert, Segmented, Spinner } from "@/components/ui";
import { safeNext } from "@/lib/safe-next";

const friendly = (m: string) =>
  /invalid login/i.test(m) ? "Wrong email or password."
  : /already registered|already exists/i.test(m) ? "You already have an account. Sign in instead."
  : /rate limit/i.test(m) ? "Too many attempts. Wait a minute and try again."
  : /password/i.test(m) ? "Use at least 8 characters for your password."
  : m;

export default function AuthForm() {
  const router = useRouter();
  const params = useSearchParams();
  const next = safeNext(params.get("next"));
  const [mode, setMode] = useState<"signup" | "signin">(params.get("mode") === "signin" || params.get("error") ? "signin" : "signup");
  const [forgot, setForgot] = useState(false);
  const [show, setShow] = useState(false);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ kind: "err" | "info"; text: string } | null>(
    params.get("error") === "link" ? { kind: "err", text: "That link has expired or was already used. Sign in, or ask for a new one." }
    : params.get("error") === "confirmed" ? { kind: "info", text: "Your email is confirmed. Sign in with your password to continue." }
    : params.get("error") === "demo" ? { kind: "err", text: "The demo couldn't start just now. Try again, or create your own account." } : null,
  );
  const google = process.env.NEXT_PUBLIC_GOOGLE_AUTH === "on";

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const email = String(f.get("email")).trim();
    setBusy(true); setMsg(null);
    const sb = browserSupabase();
    if (forgot) {
      const { error } = await sb.auth.resetPasswordForEmail(email, { redirectTo: `${location.origin}/auth/callback?next=/reset-password` });
      setBusy(false);
      if (error) return setMsg({ kind: "err", text: friendly(error.message) });
      return setMsg({ kind: "info", text: "If that email has an account, a reset link is on its way. Open it in this browser." });
    }
    const password = String(f.get("password"));
    const { data, error } = mode === "signup"
      ? await sb.auth.signUp({ email, password, options: { emailRedirectTo: `${location.origin}/auth/callback?next=${encodeURIComponent(next)}` } })
      : await sb.auth.signInWithPassword({ email, password });
    setBusy(false);
    if (error) {
      if (/already registered/i.test(error.message)) setMode("signin");
      return setMsg({ kind: "err", text: friendly(error.message) });
    }
    if (!data.session) return setMsg({ kind: "info", text: "Almost there. Open the link we just emailed you in this browser, and you're in." });
    router.replace(next);
    router.refresh();
  }

  async function withGoogle() {
    await browserSupabase().auth.signInWithOAuth({ provider: "google", options: { redirectTo: `${location.origin}/auth/callback?next=${encodeURIComponent(next)}` } });
  }

  return (
    <div className="card pop relative z-10 w-full max-w-sm animate-rise p-6 sm:p-7">
      <h1 className="font-display text-[32px] font-extrabold leading-[1.05] tracking-tight">{forgot ? "Reset password" : mode === "signup" ? "Create your account" : "Welcome back"}</h1>
      <p className="mt-2 text-[15px] text-muted">{forgot ? "We'll email you a link to set a new one." : mode === "signup" ? "Students and parents both start here. It takes 30 seconds." : "Sign in to your WellFed account."}</p>

      {!forgot && <Segmented className="mt-6" value={mode} onChange={(m) => { setMode(m); setMsg(null); }}
        options={[{ value: "signup", label: "Create account" }, { value: "signin", label: "Sign in" }]} />}

      {google && !forgot && (
        <>
          <button type="button" onClick={withGoogle} className="btn-ghost mt-5 w-full">
            <svg width="18" height="18" viewBox="0 0 48 48" aria-hidden><path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5z"/><path fill="#FF3D00" d="m6.3 14.7 6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z"/><path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-8l-6.5 5C9.5 39.6 16.2 44 24 44z"/><path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.4-.4-3.5z"/></svg>
            Continue with Google
          </button>
          <div className="my-5 flex items-center gap-3 text-xs font-bold text-muted"><span className="h-0.5 flex-1 bg-ink/15" />or with email<span className="h-0.5 flex-1 bg-ink/15" /></div>
        </>
      )}

      <form onSubmit={submit} className={`grid gap-4 ${google && !forgot ? "" : "mt-6"}`}>
        <div>
          <label className="label" htmlFor="email">Email</label>
          <input id="email" name="email" type="email" required autoComplete="email" className="field" placeholder="you@college.edu" />
        </div>
        {!forgot && <div>
          <div className="flex items-baseline justify-between">
            <label className="label" htmlFor="password">Password</label>
            {mode === "signin" && <button type="button" onClick={() => { setForgot(true); setMsg(null); }} className="text-[13px] font-bold text-grape hover:underline">Forgot password?</button>}
          </div>
          <div className="relative">
            <input id="password" name="password" type={show ? "text" : "password"} required minLength={8}
              autoComplete={mode === "signup" ? "new-password" : "current-password"} className="field" style={{ paddingRight: 48 }} placeholder="8+ characters" />
            <button type="button" onClick={() => setShow(!show)} aria-label={show ? "Hide password" : "Show password"}
              className="absolute right-2 top-1/2 grid size-9 -translate-y-1/2 place-items-center rounded-xl text-ink transition hover:bg-sunken focus-visible:outline-2 focus-visible:outline-grape">
              {show ? <EyeOff className="size-[18px]" /> : <Eye className="size-[18px]" />}
            </button>
          </div>
        </div>}
        {msg && <Alert kind={msg.kind}>{msg.text}</Alert>}
        <button className="btn mt-1 h-13 w-full text-base" disabled={busy}>
          {busy ? <><Spinner /> One sec…</> : forgot ? "Send reset link" : mode === "signup" ? "Create account" : "Sign in"}
        </button>
        {forgot && <button type="button" onClick={() => { setForgot(false); setMsg(null); }} className="text-sm font-bold text-muted hover:text-ink">Back to sign in</button>}
      </form>
      <p className="mt-6 flex items-start gap-2 rounded-2xl border-[1.5px] border-ink bg-lime-soft px-3 py-2.5 text-[13px] font-semibold text-ink-2">
        <ShieldCheck className="mt-px size-4 shrink-0" aria-hidden />
        Your meals stay private. Parents only see what you choose to share.
      </p>
    </div>
  );
}
