"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { FlaskConical, Leaf, LogOut, ShieldCheck, Sparkles } from "lucide-react";
import { AVATARS, EmojiAvatar } from "@/components/brand";
import { Row, Section, Spinner, Toggle, api } from "@/components/ui";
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
  const router = useRouter();
  const [name, setName] = useState(p.full_name);
  const [avatar, setAvatar] = useState(p.avatar);
  const [college, setCollege] = useState(p.college ?? "");
  const [city, setCity] = useState(p.city);
  const [veg, setVeg] = useState(p.veg);
  const [dislikes, setDislikes] = useState(p.dislikes);
  const [busy, setBusy] = useState(false);
  const student = p.role === "student";
  const dirty = name !== p.full_name || avatar !== p.avatar || college !== (p.college ?? "") || city !== p.city || veg !== p.veg || dislikes !== p.dislikes;

  async function save() {
    setBusy(true);
    try {
      await api("/api/profile", { role: p.role, full_name: name, avatar, city, college: student ? college : undefined, veg, dislikes });
      await refresh(); toast("Saved");
    } catch (e) { toast((e as Error).message, "err"); }
    setBusy(false);
  }
  async function signOut() {
    await browserSupabase().auth.signOut();
    router.replace("/");
    router.refresh();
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
            <div className="no-scrollbar -mx-5 flex gap-2 overflow-x-auto px-5 py-1">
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
