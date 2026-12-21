"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { AVATARS, EmojiAvatar, Wordmark } from "@/components/brand";
import { Alert, Toggle, api } from "@/components/ui";
import { inr } from "@/lib/money";
import type { Me, Role } from "@/lib/types";

const DISLIKES = ["paneer", "mushroom", "egg", "spicy", "onion", "lauki", "karela", "fish"];

export default function Onboarding() {
  const router = useRouter();
  const [step, setStep] = useState(0);
  const [role, setRole] = useState<Role | null>(null);
  const [name, setName] = useState("");
  const [avatar, setAvatar] = useState("🦊");
  const [college, setCollege] = useState("");
  const [city, setCity] = useState("Dehradun");
  const [veg, setVeg] = useState(false);
  const [dislikes, setDislikes] = useState<string[]>([]);
  const [need, setNeed] = useState(4000);
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  useEffect(() => {
    api<Me>("/api/me").then((m) => { if (m.profile) router.replace("/app"); }).catch(() => router.replace("/login?next=/onboarding"));
    const saved = sessionStorage.getItem("wf_join_code");
    if (saved) {
      const t = setTimeout(() => { setCode(saved); setRole("parent"); setAvatar("👩"); setStep(1); }, 0);
      return () => clearTimeout(t);
    }
  }, [router]);

  async function finish() {
    if (!role) return;
    setBusy(true); setErr(null);
    try {
      await api("/api/profile", {
        role, full_name: name, avatar, city,
        ...(role === "student" ? { college, veg, dislikes: dislikes.join(", "), monthly_need: need } : {}),
      });
      if (role === "parent" && code.trim()) {
        await api("/api/invite/claim", { code: code.trim() });
        sessionStorage.removeItem("wf_join_code");
      }
      router.replace(role === "student" ? "/app/family?welcome=1" : "/app");
    } catch (e) { setErr((e as Error).message); setBusy(false); }
  }

  const steps = role === "student" ? 4 : 3;
  return (
    <div className="mx-auto flex min-h-dvh max-w-md flex-col px-5 py-6">
      <div className="flex items-center justify-between">
        <Wordmark size={28} />
        <div className="flex gap-1.5" aria-label={`Step ${step + 1} of ${steps}`}>
          {Array.from({ length: steps }).map((_, i) => <span key={i} className={`h-1.5 rounded-full transition-all ${i <= step ? "w-6 bg-leaf" : "w-3 bg-line"}`} />)}
        </div>
      </div>

      <div key={step} className="animate-rise mt-10 flex-1">
        {step === 0 && (
          <>
            <h1 className="font-display text-3xl font-extrabold tracking-tight">Who&apos;s joining?</h1>
            <p className="mt-1 text-muted">Pick one. You can&apos;t switch later, so choose the real you.</p>
            <div className="mt-6 grid gap-3">
              {([
                { r: "student", e: "🎒", t: "I'm a student", d: "Living in a hostel or PG. I want my food money to last and to eat better." },
                { r: "parent", e: "🏡", t: "I'm a parent", d: "I pay for my child's food and want to know they're eating, without nagging." },
              ] as const).map((o) => (
                <button key={o.r} onClick={() => { setRole(o.r); setAvatar(o.r === "student" ? "🦊" : "👩"); setStep(1); }}
                  className={`card flex items-center gap-4 text-left tap hover:border-leaf ${role === o.r ? "border-leaf ring-4 ring-leaf-soft" : ""}`}>
                  <span className="text-4xl">{o.e}</span>
                  <span><span className="block font-display text-lg font-bold">{o.t}</span><span className="text-sm text-muted">{o.d}</span></span>
                </button>
              ))}
            </div>
          </>
        )}

        {step === 1 && role && (
          <>
            <h1 className="font-display text-3xl font-extrabold tracking-tight">What should we call you?</h1>
            <div className="mt-6 flex justify-center"><EmojiAvatar emoji={avatar} role={role} size={88} /></div>
            <label className="label mt-6" htmlFor="name">{role === "student" ? "Your first name" : "Your name"}</label>
            <input id="name" className="field" maxLength={40} value={name} onChange={(e) => setName(e.target.value)} placeholder={role === "student" ? "Aarav" : "Sunita Sharma"} autoFocus />
            <p className="label mt-5">Pick an avatar</p>
            <div className="grid grid-cols-6 gap-2 sm:grid-cols-10">
              {AVATARS.map((a) => (
                <button key={a} onClick={() => setAvatar(a)} aria-label={`Avatar ${a}`}
                  className={`grid aspect-square place-items-center rounded-2xl text-2xl tap ${avatar === a ? "bg-leaf-soft ring-2 ring-leaf" : "bg-white ring-1 ring-line"}`}>{a}</button>
              ))}
            </div>
          </>
        )}

        {step === 2 && role === "student" && (
          <>
            <h1 className="font-display text-3xl font-extrabold tracking-tight">Your food vibe 🍽️</h1>
            <p className="mt-1 text-muted">So suggestions actually fit you.</p>
            <div className="mt-6 grid gap-4">
              <div className="grid grid-cols-[1.4fr_1fr] gap-3">
                <div><label className="label" htmlFor="college">College</label><input id="college" className="field" maxLength={80} value={college} onChange={(e) => setCollege(e.target.value)} placeholder="Graphic Era University" /></div>
                <div><label className="label" htmlFor="city">City</label><input id="city" className="field" maxLength={40} value={city} onChange={(e) => setCity(e.target.value)} /></div>
              </div>
              <Toggle checked={veg} onChange={setVeg} label="I'm vegetarian 🌱" hint="Only veg suggestions" />
              <div>
                <p className="label">Not a fan of…</p>
                <div className="flex flex-wrap gap-2">
                  {DISLIKES.map((d) => {
                    const on = dislikes.includes(d);
                    return <button key={d} onClick={() => setDislikes(on ? dislikes.filter((x) => x !== d) : [...dislikes, d])}
                      className={`chip border py-1.5 text-sm tap ${on ? "border-berry bg-berry-soft text-berry" : "border-line bg-white"}`}>{on ? "✕ " : ""}{d}</button>;
                  })}
                </div>
              </div>
            </div>
          </>
        )}

        {step === 3 && role === "student" && (
          <>
            <h1 className="font-display text-3xl font-extrabold tracking-tight">How much goes on food outside the mess?</h1>
            <p className="mt-1 text-muted">Per month: Swiggy, canteen, Maggi runs, all of it. Be honest; your parent sees this only as a suggestion.</p>
            <div className="card mt-6 text-center">
              <div className="font-display text-5xl font-extrabold text-leaf">{inr(need)}</div>
              <div className="text-sm text-muted">about {inr(need / 30)} a day</div>
              <input type="range" min={1000} max={12000} step={250} value={need} onChange={(e) => setNeed(Number(e.target.value))}
                className="mt-5 w-full accent-[var(--color-leaf)]" aria-label="Monthly food spend" />
              <div className="flex justify-between text-xs text-muted"><span>₹1,000</span><span>₹12,000</span></div>
            </div>
          </>
        )}

        {step === 2 && role === "parent" && (
          <>
            <h1 className="font-display text-3xl font-extrabold tracking-tight">Connect with your child</h1>
            <p className="mt-1 text-muted">Enter the invite code they sent you. You can also do this later.</p>
            <label className="label mt-6" htmlFor="code">Invite code</label>
            <input id="code" className="field font-mono text-lg tracking-[0.3em] uppercase" maxLength={16} value={code} onChange={(e) => setCode(e.target.value.toUpperCase())} placeholder="8 LETTERS" />
            <label className="label mt-4" htmlFor="pcity">Your city (optional)</label>
            <input id="pcity" className="field" maxLength={40} value={city} onChange={(e) => setCity(e.target.value)} />
          </>
        )}
      </div>

      {err && <div className="mb-3"><Alert kind="err">{err}</Alert></div>}
      {step > 0 && (
        <div className="flex gap-3">
          <button className="btn-ghost" onClick={() => setStep(step - 1)} disabled={busy}>Back</button>
          {step < steps - 1 ? (
            <button className="btn flex-1" disabled={step === 1 && !name.trim()} onClick={() => setStep(step + 1)}>Continue</button>
          ) : (
            <button className="btn flex-1" disabled={busy || !name.trim()} onClick={finish}>{busy ? "Setting up…" : role === "student" ? "Let's eat 🍛" : "Finish"}</button>
          )}
        </div>
      )}
    </div>
  );
}
