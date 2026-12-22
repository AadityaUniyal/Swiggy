"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowLeft, Check, GraduationCap, House, Leaf, X } from "lucide-react";
import { AVATARS, EmojiAvatar, Wordmark } from "@/components/brand";
import { Alert, Food, Spinner, Toggle, api } from "@/components/ui";
import { ART } from "@/lib/food-art";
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
  const last = step === steps - 1;

  return (
    <div className="relative min-h-dvh overflow-hidden bg-canvas sm:py-12">
      <Food src={ART.thali} size={96} tile={false} className="animate-float absolute left-[8%] top-16 hidden rotate-[-10deg] md:inline-grid" />
      <Food src={ART.salad} size={80} tile={false} className="animate-float absolute bottom-16 right-[9%] hidden md:inline-grid" />
      <div className="relative mx-auto flex min-h-dvh max-w-md flex-col bg-surface sm:min-h-0 sm:rounded-[28px] sm:border-2 sm:border-ink sm:shadow-[6px_6px_0_var(--color-ink)]">
        <header className="sticky top-0 z-10 bg-surface/90 px-5 pb-3 pt-4 backdrop-blur sm:static sm:rounded-t-[28px] sm:px-7 sm:pt-6">
          <div className="flex h-9 items-center justify-between">
            {step > 0 ? (
              <button type="button" onClick={() => setStep(step - 1)} disabled={busy} aria-label="Back"
                className="grid size-9 place-items-center rounded-full border-2 border-ink text-ink transition hover:bg-sunken disabled:opacity-40">
                <ArrowLeft className="size-5" />
              </button>
            ) : <Wordmark size={26} />}
            <span className="num sticker bg-sun">Step {step + 1} of {steps}</span>
          </div>
          <div className="mt-3 flex gap-1.5" role="progressbar" aria-valuemin={1} aria-valuemax={steps} aria-valuenow={step + 1} aria-label="Setup progress">
            {Array.from({ length: steps }).map((_, i) => (
              <span key={i} className={`h-2.5 flex-1 rounded-full border-[1.5px] border-ink transition-colors duration-500 ${i <= step ? "bg-lime" : "bg-surface"}`} />
            ))}
          </div>
        </header>

        <div key={step} className="animate-rise flex-1 px-5 pb-6 pt-6 sm:px-7">
          {step === 0 && (
            <>
              <Food src={ART.party} size={56} tile={false} className="animate-wiggle mb-2" />
              <h1 className="font-display text-[32px] font-extrabold leading-[1.05] tracking-tight">Who&apos;s joining?</h1>
              <p className="mt-2 text-[15px] text-muted">Pick one. This can&apos;t be changed later.</p>
              <div className="mt-7 grid gap-3">
                {([
                  { r: "student", I: GraduationCap, t: "I'm a student", d: "Living in a hostel or PG. I want my food money to last and to eat better.", bg: "bg-lime-soft", solid: "bg-lime" },
                  { r: "parent", I: House, t: "I'm a parent", d: "I pay for my child's food and want to know they're eating, without nagging.", bg: "bg-pink-soft", solid: "bg-pink" },
                ] as const).map((o) => {
                  const on = role === o.r;
                  return (
                    <button key={o.r} type="button" aria-pressed={on}
                      onClick={() => { setRole(o.r); setAvatar(o.r === "student" ? "🦊" : "👩"); setStep(1); }}
                      className={`press flex items-start gap-4 rounded-[20px] border-2 border-ink p-5 text-left shadow-[4px_4px_0_var(--color-ink)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-grape ${o.bg}`}>
                      <span className={`grid size-12 shrink-0 place-items-center rounded-2xl border-2 border-ink text-ink ${o.solid}`}><o.I className="size-6" strokeWidth={2.2} /></span>
                      <span className="min-w-0 flex-1">
                        <span className="block font-display text-xl font-extrabold tracking-tight">{o.t}</span>
                        <span className="mt-0.5 block text-sm text-ink-2">{o.d}</span>
                      </span>
                      <span className={`mt-1 grid size-6 shrink-0 place-items-center rounded-full border-2 border-ink ${on ? "bg-ink text-white" : "bg-white"}`}>
                        {on && <Check className="size-3" strokeWidth={3} />}
                      </span>
                    </button>
                  );
                })}
              </div>
            </>
          )}

          {step === 1 && role && (
            <>
              <h1 className="font-display text-[32px] font-extrabold leading-[1.05] tracking-tight">What should we call you?</h1>
              <div className="mt-7 flex justify-center"><EmojiAvatar emoji={avatar} role={role} size={96} className="animate-pop shadow-[4px_4px_0_var(--color-ink)]" key={avatar} /></div>
              <label className="label mt-7" htmlFor="name">{role === "student" ? "Your first name" : "Your name"}</label>
              <input id="name" className="field" maxLength={40} value={name} onChange={(e) => setName(e.target.value)} placeholder={role === "student" ? "Aarav" : "Sunita Sharma"} autoFocus />
              <p className="label mt-6" id="avatar-label">Pick an avatar</p>
              <div className="grid grid-cols-5 gap-2.5" role="radiogroup" aria-labelledby="avatar-label">
                {AVATARS.map((a) => (
                  <button key={a} type="button" role="radio" aria-checked={avatar === a} onClick={() => setAvatar(a)} aria-label={`Avatar ${a}`}
                    className={`grid aspect-square place-items-center rounded-full border-2 text-2xl transition active:scale-95 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-grape ${avatar === a ? `border-ink ${role === "parent" ? "bg-pink" : "bg-lime"} shadow-[2px_2px_0_var(--color-ink)]` : "border-transparent bg-sunken hover:border-ink"}`}>{a}</button>
                ))}
              </div>
            </>
          )}

          {step === 2 && role === "student" && (
            <>
              <h1 className="font-display text-[32px] font-extrabold leading-[1.05] tracking-tight">Your food preferences</h1>
              <p className="mt-2 text-[15px] text-muted">So suggestions actually fit you.</p>
              <div className="mt-7 grid gap-5">
                <div className="grid grid-cols-[1.4fr_1fr] gap-3">
                  <div><label className="label" htmlFor="college">College</label><input id="college" className="field" maxLength={80} value={college} onChange={(e) => setCollege(e.target.value)} placeholder="Graphic Era University" /></div>
                  <div><label className="label" htmlFor="city">City</label><input id="city" className="field" maxLength={40} value={city} onChange={(e) => setCity(e.target.value)} /></div>
                </div>
                <Toggle checked={veg} onChange={setVeg} icon={Leaf} label="I'm vegetarian" hint="Only veg suggestions" />
                <div>
                  <p className="label" id="dislikes-label">Not a fan of</p>
                  <div className="flex flex-wrap gap-2" role="group" aria-labelledby="dislikes-label">
                    {DISLIKES.map((d) => {
                      const on = dislikes.includes(d);
                      return (
                        <button key={d} type="button" aria-pressed={on} onClick={() => setDislikes(on ? dislikes.filter((x) => x !== d) : [...dislikes, d])}
                          className={`inline-flex h-9 items-center gap-1.5 rounded-full border-2 border-ink px-3.5 text-sm font-bold capitalize transition active:scale-95 focus-visible:outline-2 focus-visible:outline-grape ${on ? "bg-pink text-ink" : "bg-surface text-ink hover:bg-sunken"}`}>
                          {on && <X className="size-3.5" strokeWidth={2.5} aria-hidden />}{d}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
            </>
          )}

          {step === 3 && role === "student" && (
            <>
              <h1 className="font-display text-[32px] font-extrabold leading-[1.05] tracking-tight">How much goes on food outside the mess?</h1>
              <p className="mt-2 text-[15px] text-muted">Per month: Swiggy, canteen, Maggi runs, all of it. Your parent sees this only as a suggestion.</p>
              <div className="relative mt-8 rounded-[22px] border-2 border-ink bg-sun-soft px-5 pb-5 pt-7 text-center shadow-[4px_4px_0_var(--color-ink)]">
                <Food src={ART.money} size={52} tile={false} className="absolute -right-3 -top-5 rotate-12" />
                <div className="num font-display text-[60px] font-extrabold leading-none tracking-tight">{inr(need)}</div>
                <div className="mt-2 text-sm font-semibold text-muted">about <span className="num font-bold text-ink">{inr(need / 30)}</span> a day</div>
                <input type="range" min={1000} max={12000} step={250} value={need} onChange={(e) => setNeed(Number(e.target.value))}
                  className="mt-7 w-full" aria-label="Monthly food spend" />
                <div className="num mt-1 flex justify-between text-xs font-semibold text-muted"><span>₹1,000</span><span>₹12,000</span></div>
              </div>
            </>
          )}

          {step === 2 && role === "parent" && (
            <>
              <h1 className="font-display text-[32px] font-extrabold leading-[1.05] tracking-tight">Connect with your child</h1>
              <p className="mt-2 text-[15px] text-muted">Enter the invite code they sent you. You can also do this later.</p>
              <label className="label mt-7" htmlFor="code">Invite code</label>
              <input id="code" className="field num font-mono font-bold tracking-[0.3em] uppercase" style={{ fontSize: 18 }} maxLength={16} value={code} onChange={(e) => setCode(e.target.value.toUpperCase())} placeholder="8 LETTERS" />
              <label className="label mt-5" htmlFor="pcity">Your city (optional)</label>
              <input id="pcity" className="field" maxLength={40} value={city} onChange={(e) => setCity(e.target.value)} />
            </>
          )}
        </div>

        {(step > 0 || err) && (
          <div className="pb-safe sticky bottom-0 z-10 border-t-2 border-ink bg-surface/95 px-5 pt-3 backdrop-blur sm:static sm:rounded-b-[28px] sm:border-0 sm:px-7 sm:pb-7 sm:pt-0">
            {err && <div className="mb-3"><Alert kind="err">{err}</Alert></div>}
            {step > 0 && (
              last ? (
                <button className="btn mb-2 w-full" disabled={busy || !name.trim()} onClick={finish}>
                  {busy ? <><Spinner /> Setting up…</> : role === "student" ? "Start using WellFed" : "Finish"}
                </button>
              ) : (
                <button className="btn mb-2 w-full" disabled={step === 1 && !name.trim()} onClick={() => setStep(step + 1)}>Continue</button>
              )
            )}
          </div>
        )}
      </div>
    </div>
  );
}
