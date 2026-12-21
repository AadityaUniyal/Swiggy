"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { AVATARS, EmojiAvatar } from "@/components/brand";
import { Toggle, api } from "@/components/ui";
import { browserSupabase } from "@/lib/supabase/client";
import type { Profile } from "@/lib/types";
import { useApp } from "../app-context";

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
  const dirty = name !== p.full_name || avatar !== p.avatar || college !== (p.college ?? "") || city !== p.city || veg !== p.veg || dislikes !== p.dislikes;

  async function save() {
    setBusy(true);
    try {
      await api("/api/profile", { role: p.role, full_name: name, avatar, city, college: p.role === "student" ? college : undefined, veg, dislikes });
      await refresh(); toast("Saved ✓");
    } catch (e) { toast((e as Error).message, "err"); }
    setBusy(false);
  }
  async function signOut() {
    await browserSupabase().auth.signOut();
    router.replace("/");
    router.refresh();
  }

  return (
    <div className="grid gap-5 pt-2">
      <div className="flex flex-col items-center gap-2 py-2 text-center">
        <EmojiAvatar emoji={avatar} role={p.role} size={88} />
        <div className="font-display text-2xl font-extrabold">{p.full_name}</div>
        <div className="text-sm text-muted">{email} · {p.role}</div>
      </div>
      <div className="card grid gap-4">
        <div>
          <label className="label" htmlFor="name">Name</label>
          <input id="name" className="field" maxLength={40} value={name} onChange={(e) => setName(e.target.value)} />
        </div>
        <div>
          <p className="label">Avatar</p>
          <div className="no-scrollbar -mx-5 flex gap-2 overflow-x-auto px-5">
            {AVATARS.map((a) => (
              <button key={a} onClick={() => setAvatar(a)} aria-label={`Avatar ${a}`}
                className={`grid size-11 shrink-0 place-items-center rounded-2xl text-2xl tap ${avatar === a ? "bg-leaf-soft ring-2 ring-leaf" : "bg-cream"}`}>{a}</button>
            ))}
          </div>
        </div>
        {p.role === "student" && (
          <div className="grid grid-cols-[1.4fr_1fr] gap-3">
            <div><label className="label" htmlFor="college">College</label><input id="college" className="field" maxLength={80} value={college} onChange={(e) => setCollege(e.target.value)} /></div>
            <div><label className="label" htmlFor="city">City</label><input id="city" className="field" maxLength={40} value={city} onChange={(e) => setCity(e.target.value)} /></div>
          </div>
        )}
        {p.role === "student" && (
          <>
            <Toggle checked={veg} onChange={setVeg} label="Vegetarian 🌱" hint="Only veg suggestions" />
            <div>
              <label className="label" htmlFor="dislikes">Foods you don&apos;t like</label>
              <input id="dislikes" className="field" maxLength={120} value={dislikes} onChange={(e) => setDislikes(e.target.value)} placeholder="paneer, mushroom" />
            </div>
          </>
        )}
        {dirty && <button className="btn" disabled={busy || !name.trim()} onClick={save}>{busy ? "Saving…" : "Save changes"}</button>}
      </div>
      <div className="card grid gap-2 text-sm text-muted">
        <b className="text-ink">About WellFed</b>
        <p>Your meals stay yours: parents only see the numbers you switch on in Family. Payments are in test mode while we launch, so no real money moves yet.</p>
        <p className="text-xs">WellFed v1.0 · Made in Dehradun</p>
      </div>
      <button className="btn-ghost text-berry" onClick={signOut}>Sign out</button>
    </div>
  );
}
