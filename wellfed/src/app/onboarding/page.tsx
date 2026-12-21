"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowLeft, Check, GraduationCap, House, Leaf, X } from "lucide-react";
import { AVATARS, EmojiAvatar, Wordmark } from "@/components/brand";
import { Alert, Spinner, Toggle, api } from "@/components/ui";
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
    <div className="min-h-dvh bg-canvas sm:py-10">
      <div className="mx-auto flex min-h-dvh max-w-md flex-col bg-surface sm:min-h-0 sm:rounded-3xl sm:shadow-[0_0_0_1px_var(--color-line),0_12px_40px_-12px_rgba(17,17,24,0.12)]">
        <header className="sticky top-0 z-10 bg-surface/90 px-5 pb-3 pt-4 backdrop-blur sm:static sm:rounded-t-3xl sm:px-7 sm:pt-6">
          <div className="flex h-9 items-center justify-between">
            {step > 0 ? (
              <button type="button" onClick={() => setStep(step - 1)} disabled={busy} aria-label="Back"
                className="-ml-2 grid size-9 place-items-center rounded-full text-ink-2 transition hover:bg-sunken disabled:opacity-40">
                <ArrowLeft className="size-5" />
              </button>
            ) : <Wordmark size={26} />}
            <span className="num text-[13px] font-medium text-muted">Step {step + 1} of {steps}</span>
          </div>
          <div className="mt-3 flex gap-1.5" role="progressbar" aria-valuemin={1} aria-valuemax={steps} aria-valuenow={step + 1} aria-label="Setup progress">
            {Array.from({ length: steps }).map((_, i) => (
              <span key={i} className={`h-1 flex-1 rounded-full transition-colors duration-500 ${i <= step ? "bg-accent" : "bg-sunken"}`} />
            ))}
          </div>
        </header>

        <div key={step} className="animate-rise flex-1 px-5 pb-6 pt-6 sm:px-7">
          {step === 0 && (
            <>
              <h1 className="font-display text-[30px] font-semibold leading-tight tracking-tight">Who&apos;s joining?</h1>
              <p className="mt-2 text-[15px] text-muted">Pick one. This can&apos;t be changed later.</p>
              <div className="mt-7 grid gap-3">
                {([
                  { r: "student", I: GraduationCap, t: "I'm a student", d: "Living in a hostel or PG. I want my food money to last and to eat better." },
                  { r: "parent", I: House, t: "I'm a parent", d: "I pay for my child's food and want to know they're eating, without nagging." },
                ] as const).map((o) => {
                  const on = role === o.r;
                  return (
                    <button key={o.r} type="button" aria-pressed={on}
                      onClick={() => { setRole(o.r); setAvatar(o.r === "student" ? "🦊" : "👩"); setStep(1); }}
                      className={`flex items-start gap-4 rounded-2xl p-5 text-left transition active:scale-[0.99] focus-visible:outline-2 focus-visible:outline-accent ${on ? "bg-accent-soft shadow-[0_0_0_2px_var(--color-accent)]" : "bg-surface shadow-[0_0_0_1px_var(--color-line-strong)] hover:bg-sunken/60"}`}>
                      <span className={`grid size-11 shrink-0 place-items-center rounded-xl ${on ? "bg-accent text-white" : "bg-sunken text-ink-2"}`}><o.I className="size-5" strokeWidth={1.9} /></span>
                      <span className="min-w-0 flex-1">
                        <span className="block text-[17px] font-semibold">{o.t}</span>
                        <span className="mt-0.5 block text-sm text-muted">{o.d}</span>
                      </span>
                      <span className={`mt-1 grid size-5 shrink-0 place-items-center rounded-full ${on ? "bg-accent text-white" : "shadow-[inset_0_0_0_1.5px_var(--color-line-strong)]"}`}>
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
              <h1 className="font-display text-[30px] font-semibold leading-tight tracking-tight">What should we call you?</h1>
              <div className="mt-7 flex justify-center"><EmojiAvatar emoji={avatar} size={88} /></div>
              <label className="label mt-7" htmlFor="name">{role === "student" ? "Your first name" : "Your name"}</label>
              <input id="name" className="field" maxLength={40} value={name} onChange={(e) => setName(e.target.value)} placeholder={role === "student" ? "Aarav" : "Sunita Sharma"} autoFocus />
              <p className="label mt-6" id="avatar-label">Pick an avatar</p>
              <div className="grid grid-cols-5 gap-2.5" role="radiogroup" aria-labelledby="avatar-label">
                {AVATARS.map((a) => (
                  <button key={a} type="button" role="radio" aria-checked={avatar === a} onClick={() => setAvatar(a)} aria-label={`Avatar ${a}`}
                    className={`grid aspect-square place-items-center rounded-full text-2xl transition active:scale-95 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent ${avatar === a ? "bg-accent-soft shadow-[0_0_0_2px_var(--color-accent)]" : "bg-sunken hover:bg-line"}`}>{a}</button>
                ))}
              </div>
            </>
          )}

          {step === 2 && role === "student" && (
            <>
              <h1 className="font-display text-[30px] font-semibold leading-tight tracking-tight">Your food preferences</h1>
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
                          className={`inline-flex h-9 items-center gap-1.5 rounded-full px-3.5 text-sm font-medium capitalize transition active:scale-95 focus-visible:outline-2 focus-visible:outline-accent ${on ? "bg-bad-soft text-[#b42328] shadow-[0_0_0_1px_rgba(229,72,77,0.35)]" : "bg-surface text-ink-2 shadow-[0_0_0_1px_var(--color-line-strong)] hover:bg-sunken"}`}>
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
              <h1 className="font-display text-[30px] font-semibold leading-tight tracking-tight">How much goes on food outside the mess?</h1>
              <p className="mt-2 text-[15px] text-muted">Per month: Swiggy, canteen, Maggi runs, all of it. Your parent sees this only as a suggestion.</p>
              <div className="mt-8 rounded-2xl bg-sunken px-5 pb-5 pt-7 text-center">
                <div className="num font-display text-[56px] font-semibold leading-none tracking-tight">{inr(need)}</div>
                <div className="mt-2 text-sm text-muted">about <span className="num font-medium text-ink-2">{inr(need / 30)}</span> a day</div>
                <input type="range" min={1000} max={12000} step={250} value={need} onChange={(e) => setNeed(Number(e.target.value))}
                  className="mt-7 w-full" aria-label="Monthly food spend" />
                <div className="num mt-1 flex justify-between text-xs text-subtle"><span>₹1,000</span><span>₹12,000</span></div>
              </div>
            </>
          )}

          {step === 2 && role === "parent" && (
            <>
              <h1 className="font-display text-[30px] font-semibold leading-tight tracking-tight">Connect with your child</h1>
              <p className="mt-2 text-[15px] text-muted">Enter the invite code they sent you. You can also do this later.</p>
              <label className="label mt-7" htmlFor="code">Invite code</label>
              <input id="code" className="field num font-mono tracking-[0.3em] uppercase" style={{ fontSize: 18 }} maxLength={16} value={code} onChange={(e) => setCode(e.target.value.toUpperCase())} placeholder="8 LETTERS" />
              <label className="label mt-5" htmlFor="pcity">Your city (optional)</label>
              <input id="pcity" className="field" maxLength={40} value={city} onChange={(e) => setCity(e.target.value)} />
            </>
          )}
        </div>

        {(step > 0 || err) && (
          <div className="pb-safe sticky bottom-0 z-10 border-t border-line bg-surface/95 px-5 pt-3 backdrop-blur sm:static sm:rounded-b-3xl sm:border-0 sm:px-7 sm:pb-7 sm:pt-0">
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
