"use client";

import { useState } from "react";
import { FlaskConical, KeyRound, Leaf, LogOut, ShieldCheck, Sparkles } from "lucide-react";
import { AVATARS, EmojiAvatar } from "@/components/brand";
import { Alert, Row, Section, Spinner, Toggle, api } from "@/components/ui";
import { browserSupabase } from "@/lib/supabase/client";
import type { Profile } from "@/lib/types";
import { useApp } from "../app-context";
import { SwiggyLink } from "../swiggy-link";

export default function MePage() {
  const { me } = useApp();
  if (!me?.profile) return null;
  return <ProfileForm key={me.profile.id} p={me.profile} email={me.email} />;
}

function ProfileForm({ p, email }: { p: Profile; email?: string }) {
  const { refresh, toast } = useApp();
  const [name, setName] = useState(p.full_name);
  const [avatar, setAvatar] = useState(p.avatar);
  const [college, setCollege] = useState(p.college ?? "");
  const [city, setCity] = useState(p.city);
  const [veg, setVeg] = useState(p.veg);
  const [dislikes, setDislikes] = useState(p.dislikes);
  const [hostel, setHostel] = useState(p.hostel ?? "");
  const [gate, setGate] = useState(p.gate ?? "");
  const [curfew, setCurfew] = useState(p.curfew?.slice(0, 5) ?? "");
  const [busy, setBusy] = useState(false);
  const student = p.role === "student";
  const dirty = name !== p.full_name || avatar !== p.avatar || college !== (p.college ?? "") || city !== p.city || veg !== p.veg || dislikes !== p.dislikes
    || hostel !== (p.hostel ?? "") || gate !== (p.gate ?? "") || curfew !== (p.curfew?.slice(0, 5) ?? "");

  async function save() {
    setBusy(true);
    try {
      await api("/api/profile", { role: p.role, full_name: name, avatar, city, college: student ? college : undefined, veg, dislikes,
        ...(student ? { hostel, gate, curfew: curfew || null } : {}) });
      await refresh(); toast("Saved");
    } catch (e) { toast((e as Error).message, "err"); }
    setBusy(false);
  }
  async function signOut() {
    await browserSupabase().auth.signOut({ scope: "local" }); // the app provider then leaves the app
  }

  return (
    <div className="mx-auto grid max-w-2xl grid-cols-1 gap-7">
      <div className={`card pop flex items-center gap-4 p-5 ${student ? "bg-lime" : "bg-pink"}`}>
        <EmojiAvatar emoji={avatar} role={p.role} size={76} className="bg-surface!" />
        <div className="min-w-0">
          <h1 className="truncate font-display text-[28px] font-extrabold leading-tight tracking-tight">{p.full_name}</h1>
          <p className="truncate text-sm font-semibold text-ink-2">{email}</p>
          <span className="sticker mt-1.5 max-w-full bg-surface"><span className="truncate">{student ? `Student${p.college ? ` · ${p.college}` : ""}` : "Parent"}</span></span>
        </div>
      </div>

      {student && <Section title="Swiggy"><SwiggyLink next="/app/me" /></Section>}

      <Section title="Profile">
        <div className="card grid grid-cols-1 gap-5 p-5">
          <div>
            <label className="label" htmlFor="name">Name</label>
            <input id="name" className="field" maxLength={40} value={name} onChange={(e) => setName(e.target.value)} />
          </div>
          <div className="min-w-0">
            <p className="label">Avatar</p>
            <div className="no-scrollbar -mx-5 flex gap-2 overflow-x-auto px-5 py-1 sm:mx-0 sm:flex-wrap sm:overflow-visible sm:px-0">
              {AVATARS.map((a) => (
                <button key={a} onClick={() => setAvatar(a)} aria-label={`Avatar ${a}`} aria-pressed={avatar === a}
                  className={`grid size-12 shrink-0 place-items-center rounded-full border-2 text-[24px] transition active:scale-95 ${avatar === a ? "border-ink bg-lime shadow-[2px_2px_0_var(--color-ink)]" : "border-transparent bg-sunken hover:border-ink"}`}>{a}</button>
              ))}
            </div>
          </div>
          {student && (
            <div className="grid gap-3 sm:grid-cols-[1.4fr_1fr]">
              <div><label className="label" htmlFor="college">College</label><input id="college" className="field" maxLength={80} value={college} onChange={(e) => setCollege(e.target.value)} /></div>
              <div><label className="label" htmlFor="city">City</label><input id="city" className="field" maxLength={40} value={city} onChange={(e) => setCity(e.target.value)} /></div>
            </div>
          )}
          {!student && (
            <div><label className="label" htmlFor="city">City</label><input id="city" className="field" maxLength={40} value={city} onChange={(e) => setCity(e.target.value)} /></div>
          )}
        </div>
      </Section>

      {student && (
        <Section title="Where food reaches you">
          <div className="card grid grid-cols-1 gap-4 p-5">
            <div className="grid gap-3 sm:grid-cols-2">
              <div><label className="label" htmlFor="hostel">Hostel or PG</label><input id="hostel" className="field" maxLength={60} value={hostel} onChange={(e) => setHostel(e.target.value)} placeholder="Boys Hostel B" /></div>
              <div><label className="label" htmlFor="gate">Gate for riders</label><input id="gate" className="field" maxLength={40} value={gate} onChange={(e) => setGate(e.target.value)} placeholder="Gate 2" /></div>
            </div>
            <div className="sm:max-w-[50%] sm:pr-1.5">
              <label className="label" htmlFor="curfew">Gate closes at</label>
              <input id="curfew" type="time" className="field" value={curfew} onChange={(e) => setCurfew(e.target.value)} />
            </div>
            <p className="text-[13px] text-muted">We warn you before ordering anything that would arrive after the gate closes, tell the rider which gate to come to, and find hostel-mates ordering from the same kitchen so you can share a delivery.</p>
          </div>
        </Section>
      )}

      {student && (
        <Section title="Food preferences">
          <div className="group-list">
            <Toggle bare icon={Leaf} checked={veg} onChange={setVeg} label="Vegetarian" hint="Only veg suggestions when you order" />
            <div className="px-4 py-3">
              <label className="label" htmlFor="dislikes">Foods you skip</label>
              <input id="dislikes" className="field" maxLength={120} value={dislikes} onChange={(e) => setDislikes(e.target.value)} placeholder="paneer, mushroom" />
            </div>
          </div>
        </Section>
      )}

      {dirty && (
        <div className="animate-rise sticky bottom-24 z-20 lg:bottom-6">
          <button className="btn w-full" disabled={busy || !name.trim()} onClick={save}>{busy ? <><Spinner /> Saving…</> : "Save changes"}</button>
        </div>
      )}

      <Section title="Account">
        {/* The shared demo family's sign-in is locked so every visitor gets the same accounts. */}
        {email?.endsWith("@wellfed.test")
          ? <div className="card p-4 text-[13px] text-muted"><b className="text-ink">Demo account.</b> Its email and password can&apos;t be changed. Sign out and create your own account to keep your data.</div>
          : <Password />}
      </Section>

      <Section title="About">
        <div className="group-list">
          <Row icon={ShieldCheck} tone="lime" title="Your privacy" href={student ? "/app/family" : undefined}
            sub={student ? "Parents only see the numbers you switch on" : "You see totals your child shares, never their orders"} />
          <Row icon={FlaskConical} tone="sun" title="Test mode" sub="Payments and orders are simulated while we launch" />
          <Row icon={Sparkles} tone="sky" title="WellFed 1.0" sub="Made in Dehradun for hostel students" />
        </div>
      </Section>

      <button className="btn-ghost text-bad hover:bg-bad-soft" onClick={signOut}><LogOut className="size-[18px]" aria-hidden />Sign out</button>
    </div>
  );
}

// Change password while signed in.
function Password() {
  const { toast } = useApp();
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    const f = new FormData(form);
    const password = String(f.get("password"));
    if (password !== String(f.get("confirm"))) return setErr("The two passwords don't match.");
    setBusy(true); setErr(null);
    const { error } = await browserSupabase().auth.updateUser({ password });
    setBusy(false);
    if (error) return setErr(/different from the old/i.test(error.message) ? "That's your current password. Pick a new one." : error.message);
    form.reset(); setOpen(false); toast("Password changed");
  }

  if (!open) {
    return (
      <button onClick={() => setOpen(true)} className="card press flex w-full items-center gap-3 p-4 text-left">
        <span className="grid size-10 place-items-center rounded-xl border-2 border-ink bg-sky"><KeyRound className="size-[18px]" aria-hidden /></span>
        <span className="font-bold">Change password</span>
      </button>
    );
  }
  return (
    <form onSubmit={submit} className="card grid gap-4 p-5">
      <div>
        <label className="label" htmlFor="new-password">New password</label>
        <input id="new-password" name="password" type="password" required minLength={8} autoComplete="new-password" className="field" placeholder="8+ characters" />
      </div>
      <div>
        <label className="label" htmlFor="confirm-password">Type it again</label>
        <input id="confirm-password" name="confirm" type="password" required minLength={8} autoComplete="new-password" className="field" />
      </div>
      {err && <Alert kind="err">{err}</Alert>}
      <div className="grid grid-cols-2 gap-2">
        <button type="button" className="btn-ghost" onClick={() => { setOpen(false); setErr(null); }}>Cancel</button>
        <button className="btn" disabled={busy}>{busy ? <><Spinner /> Saving…</> : "Save"}</button>
      </div>
    </form>
  );
}
