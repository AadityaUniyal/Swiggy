"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Camera, CircleCheck, CirclePlus, CircleX, ImagePlus, RotateCcw, Soup, X } from "lucide-react";
import { Alert, Ring, Spinner, toneText, type Tone } from "@/components/ui";
import { api } from "@/components/ui";
import { inr } from "@/lib/money";
import { useApp } from "../app-context";

type Result = {
  items: string[]; score: number; protein: "low" | "ok" | "good"; healthy: boolean; verdict: "eat" | "eat_plus" | "skip";
  reason: string; addon?: string; addon_item?: { id: string; name: string; total: number }; engine: string; ticket: string;
};

// Shrink the photo in the browser before upload (keeps requests small and fast).
async function toJpeg(file: File, max = 1280): Promise<{ data: string; mediaType: "image/jpeg"; preview: string }> {
  const bmp = await createImageBitmap(file);
  const scale = Math.min(1, max / Math.max(bmp.width, bmp.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(bmp.width * scale);
  canvas.height = Math.round(bmp.height * scale);
  canvas.getContext("2d")!.drawImage(bmp, 0, 0, canvas.width, canvas.height);
  const url = canvas.toDataURL("image/jpeg", 0.8);
  return { data: url.split(",")[1], mediaType: "image/jpeg", preview: url };
}

const VERDICT: Record<Result["verdict"], { title: string; sub: string; tone: Tone; icon: typeof CircleCheck; ring: string }> = {
  eat: { title: "Eat at the mess", sub: "Good plate. Save your allowance tonight.", tone: "ok", icon: CircleCheck, ring: "var(--color-ok)" },
  eat_plus: { title: "Mess, plus a small add-on", sub: "Fine base, a bit light. Add some protein.", tone: "warn", icon: CirclePlus, ring: "#f5a524" },
  skip: { title: "Skip it tonight", sub: "Not much nutrition here. Order something decent.", tone: "bad", icon: CircleX, ring: "var(--color-bad)" },
};
const SOFT: Record<Tone, string> = { ok: "bg-ok-soft", warn: "bg-warn-soft", bad: "bg-bad-soft", accent: "bg-accent-soft", neutral: "bg-sunken" };
const EXAMPLES = ["Rajma, rice, salad, curd", "Dal, roti, rice, bhindi", "Puri, aloo sabzi, halwa"];

export default function MessCheck() {
  const router = useRouter();
  const { refresh, toast } = useApp();
  const fileRef = useRef<HTMLInputElement>(null);
  const [text, setText] = useState("");
  const [photo, setPhoto] = useState<{ data: string; mediaType: "image/jpeg"; preview: string } | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [result, setResult] = useState<Result | null>(null);
  const [err, setErr] = useState<string | null>(null);

  async function pick(f?: File | null) {
    if (!f) return;
    setErr(null);
    try { setPhoto(await toJpeg(f)); } catch { setErr("Couldn't open that photo. Try another one or type the menu."); }
  }

  async function check() {
    setBusy("check"); setErr(null); setResult(null);
    try {
      setResult(await api<Result>("/api/mess/check", { text: text || undefined, image: photo ? { data: photo.data, mediaType: photo.mediaType } : undefined }));
    } catch (e) { setErr((e as Error).message); }
    setBusy(null);
  }

  async function logMess(ticket?: string, thenOrder?: { id: string; name: string }) {
    setBusy(thenOrder ? "addon" : "log"); setErr(null);
    try {
      const r = await api<{ bonus: number; streak: number; eta?: number }>("/api/mess/log",
        ticket ? { ticket, with_addon: !!thenOrder } : { quick: true });
      if (thenOrder) toast(`${thenOrder.name} on the way, ~${r.eta ?? 20} min. Logged as a healthy meal.`);
      else toast(r.streak > 0 ? `Mess meal logged · ${r.streak} healthy in a row` : "Mess meal logged · ₹0 spent");
      if (r.bonus) toast(`Streak bonus: +${inr(r.bonus)} added`, "party");
      setResult(null); setPhoto(null); setText("");
      await refresh();
      router.push("/app");
    } catch (e) { setErr((e as Error).message); }
    setBusy(null);
  }

  if (result) {
    const v = VERDICT[result.verdict];
    const level = { low: 1, ok: 2, good: 3 }[result.protein];
    return (
      <div className="animate-rise grid gap-4">
        <div className="card grid gap-5 p-6">
          <div className="flex items-center gap-5">
            <Ring value={result.score / 10} size={96} stroke={8} color={v.ring}>
              <div><div className="num font-display text-[28px] font-semibold leading-none">{result.score}</div><div className="mt-0.5 text-[11px] text-muted">out of 10</div></div>
            </Ring>
            <div className="min-w-0">
              <div className="eyebrow">Tonight&apos;s mess</div>
              <div className={`mt-1 flex items-center gap-1.5 font-display text-xl font-semibold tracking-tight ${toneText(v.tone)}`}>
                <v.icon className="size-5 shrink-0" aria-hidden />{v.title}
              </div>
              <p className="mt-0.5 text-sm text-muted">{v.sub}</p>
            </div>
          </div>

          <div className={`rounded-xl p-4 text-sm leading-relaxed text-ink-2 ${SOFT[v.tone]}`}>{result.reason}</div>

          <div className="grid gap-4 sm:grid-cols-[1fr_auto] sm:items-end">
            {result.items.length > 0 && (
              <div>
                <div className="mb-2 text-[13px] font-medium text-muted">On the plate</div>
                <div className="flex flex-wrap gap-1.5">{result.items.map((i) => <span key={i} className="chip bg-sunken text-[13px] text-ink-2">{i}</span>)}</div>
              </div>
            )}
            <div>
              <div className="mb-2 text-[13px] font-medium text-muted">Protein · <span className={result.protein === "low" ? "text-bad" : "text-ok"}>{result.protein}</span></div>
              <div className="flex w-32 gap-1" aria-hidden>
                {[1, 2, 3].map((i) => <span key={i} className={`h-1.5 flex-1 rounded-full ${i <= level ? (level === 1 ? "bg-bad" : "bg-ok") : "bg-sunken"}`} />)}
              </div>
            </div>
          </div>
          <div className="text-[11px] text-subtle">Read by {result.engine}</div>
        </div>

        {err && <Alert kind="err">{err}</Alert>}

        <div className="grid gap-2">
          {result.verdict === "eat_plus" && result.addon_item && (
            <button className="btn" disabled={!!busy} onClick={() => logMess(result.ticket, result.addon_item)}>
              {busy === "addon" ? <><Spinner /> Ordering…</> : `Eat mess + add ${result.addon_item.name} · ${inr(result.addon_item.total)}`}
            </button>
          )}
          {result.verdict !== "skip" && (
            <button className={result.verdict === "eat" ? "btn" : "btn-ghost"} disabled={!!busy} onClick={() => logMess(result.ticket)}>
              {busy === "log" ? <><Spinner /> Logging…</> : "I'm eating at the mess · log it (₹0)"}
            </button>
          )}
          <button className={result.verdict === "skip" ? "btn" : "btn-ghost"} disabled={!!busy} onClick={() => router.push("/app/order?mood=mess")}>
            Find something to order instead
          </button>
          <button className="mt-1 inline-flex items-center justify-center gap-1.5 text-sm font-medium text-muted hover:text-ink" onClick={() => setResult(null)}>
            <RotateCcw className="size-3.5" aria-hidden /> Check another menu
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="grid gap-4">
      <div className="card grid gap-5 p-5">
        <input ref={fileRef} type="file" accept="image/*" capture="environment" className="hidden" onChange={(e) => pick(e.target.files?.[0])} />
        {photo ? (
          <div className="relative overflow-hidden rounded-xl bg-ink">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={photo.preview} alt="Mess menu photo" className={`max-h-72 w-full object-cover transition ${busy === "check" ? "opacity-70" : ""}`} />
            {busy === "check" && <span aria-hidden className="absolute inset-x-0 h-0.5 bg-accent shadow-[0_0_16px_4px_rgba(59,59,245,0.6)]" style={{ animation: "scanline 2s ease-in-out infinite" }} />}
            <button className="absolute right-2 top-2 grid size-8 place-items-center rounded-full bg-ink/70 text-white backdrop-blur" onClick={() => setPhoto(null)} aria-label="Remove photo">
              <X className="size-4" />
            </button>
          </div>
        ) : (
          <button onClick={() => fileRef.current?.click()}
            className="group grid place-items-center gap-3 rounded-xl border-[1.5px] border-dashed border-line-strong bg-sunken/50 px-4 py-10 text-center transition hover:border-accent hover:bg-accent-soft/40">
            <span className="grid size-14 place-items-center rounded-full bg-surface text-accent shadow-[0_0_0_1px_var(--color-line)] transition group-hover:scale-105">
              <Camera className="size-6" strokeWidth={1.8} aria-hidden />
            </span>
            <span>
              <span className="block font-semibold">Take a photo of the menu</span>
              <span className="mt-0.5 inline-flex items-center gap-1 text-[13px] text-muted"><ImagePlus className="size-3.5" aria-hidden /> or upload one from your gallery</span>
            </span>
          </button>
        )}

        <div className="flex items-center gap-3 text-xs font-medium text-subtle"><span className="h-px flex-1 bg-line" />or type it<span className="h-px flex-1 bg-line" /></div>

        <div className="grid gap-2.5">
          <label htmlFor="menu" className="sr-only">Tonight&apos;s mess menu</label>
          <textarea id="menu" className="field min-h-24 resize-none" maxLength={600} value={text} onChange={(e) => setText(e.target.value)}
            placeholder="e.g. dal, aloo gobhi, rice, roti, salad" />
          <div className="flex flex-wrap gap-1.5">
            <span className="py-1 text-xs text-subtle">Try:</span>
            {EXAMPLES.map((x) => (
              <button key={x} type="button" onClick={() => setText(x.toLowerCase())} className="chip bg-sunken text-ink-2 transition hover:bg-accent-soft hover:text-accent-ink">{x}</button>
            ))}
          </div>
        </div>

        {err && <Alert kind="err">{err}</Alert>}
        <button className="btn" disabled={!!busy || (!text.trim() && !photo)} onClick={check}>
          {busy === "check" ? <><Spinner /> Reading the menu…</> : "Check the menu"}
        </button>
      </div>

      <button className="card tap flex items-center gap-3 p-4 text-left transition hover:bg-sunken/40" disabled={!!busy} onClick={() => logMess()}>
        <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-sunken text-ink-2"><Soup className="size-5" strokeWidth={1.9} aria-hidden /></span>
        <span className="min-w-0 flex-1">
          <span className="block text-[15px] font-medium">Already ate at the mess?</span>
          <span className="block text-[13px] text-muted">{busy === "log" ? "Logging…" : "Log it in one tap. It costs ₹0."}</span>
        </span>
      </button>
    </div>
  );
}
