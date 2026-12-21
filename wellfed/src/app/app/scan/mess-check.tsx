"use client";

import { useEffect, useRef, useState } from "react";
import type { Worker } from "tesseract.js";
import { useRouter } from "next/navigation";
import { CircleCheck, CirclePlus, CircleX, ImagePlus, RotateCcw, X } from "lucide-react";
import { Alert, Food, Ring, Spinner, api } from "@/components/ui";
import { ART, dishArt } from "@/lib/food-art";
import { inr } from "@/lib/money";
import type { PlanResult } from "@/lib/planner";
import type { StudentFamily } from "@/lib/types";
import { useApp } from "../app-context";
import { PickCard, useCheckout } from "../checkout";
import { MESS_REQUEST, budgetSteps, getPicks, prefetchPicks } from "../picks";

type Result = {
  items: string[]; score: number; protein: "low" | "ok" | "good"; healthy: boolean; verdict: "eat" | "eat_plus" | "skip";
  reason: string; addon?: string; addon_item?: { id: string; name: string; total: number }; engine: string; ticket: string;
};
type Photo = { data: string; mediaType: "image/jpeg"; preview: string };

// Shrink the photo in the browser before upload (keeps requests small and fast).
async function toJpeg(file: File, max = 1600): Promise<Photo> {
  const bmp = await createImageBitmap(file);
  const scale = Math.min(1, max / Math.max(bmp.width, bmp.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(bmp.width * scale);
  canvas.height = Math.round(bmp.height * scale);
  canvas.getContext("2d")!.drawImage(bmp, 0, 0, canvas.width, canvas.height);
  const url = canvas.toDataURL("image/jpeg", 0.85);
  return { data: url.split(",")[1], mediaType: "image/jpeg", preview: url };
}

// Read the text on the menu board on the phone itself (used when no vision AI is set up on the server).
// The reader (~10 MB, first visit only) starts loading as soon as Scan opens and
// stays ready, so a photo reads in seconds instead of ~20 s.
let reader: Promise<Worker> | null = null;
let onRead: ((p: number) => void) | null = null;
function warmReader() {
  reader ??= import("tesseract.js").then(({ createWorker }) => createWorker("eng", 1, {
    logger: (m: { status: string; progress: number }) => { if (m.status === "recognizing text") onRead?.(m.progress); },
  }));
  reader.catch(() => { reader = null; });
  return reader;
}
async function readBoard(image: string, onProgress: (p: number) => void) {
  const worker = await warmReader();
  onRead = onProgress;
  try { return (await worker.recognize(image)).data.text; }
  finally { onRead = null; }
}

const VERDICT: Record<Result["verdict"], { title: string; sub: string; bg: string; ring: string; icon: typeof CircleCheck }> = {
  eat: { title: "Eat at the mess", sub: "Good plate. Save your allowance tonight.", bg: "bg-lime", ring: "var(--color-lime)", icon: CircleCheck },
  eat_plus: { title: "Mess + a small add-on", sub: "Fine base, a bit light. Add some protein.", bg: "bg-sun", ring: "var(--color-sun)", icon: CirclePlus },
  skip: { title: "Skip it tonight", sub: "Not much nutrition here. Order something decent.", bg: "bg-pink", ring: "var(--color-pink)", icon: CircleX },
};
const EXAMPLES = ["Rajma, rice, salad, curd", "Dal, roti, rice, bhindi", "Puri, aloo sabzi, halwa"];

export default function MessCheck() {
  const router = useRouter();
  const { me, refresh, toast } = useApp();
  const family = me?.family ?? null;
  const veg = me?.profile?.veg ?? false;
  // The "mess was bad" picks, shown right on the verdict when it says skip.
  const messQuery = family ? { request: MESS_REQUEST, veg, budget: budgetSteps(family.balance).initial } : null;
  const [picks, setPicks] = useState<PlanResult | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const [text, setText] = useState("");
  const [photo, setPhoto] = useState<Photo | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [ocrPct, setOcrPct] = useState<number | null>(null);
  const [result, setResult] = useState<Result | null>(null);
  const [err, setErr] = useState<string | null>(null);

  useEffect(() => {
    const t = setTimeout(() => { warmReader().catch(() => {}); }, 400);
    return () => clearTimeout(t);
  }, []);

  async function pick(f?: File | null) {
    if (!f) return;
    setErr(null);
    try { setPhoto(await toJpeg(f)); } catch { setErr("Couldn't open that photo. Try another one or type the menu."); }
  }

  async function check() {
    setBusy("check"); setErr(null); setResult(null); setOcrPct(null); setPicks(null);
    // Search Swiggy while the menu is being judged, so a "skip" verdict comes with food ready.
    if (messQuery) prefetchPicks(messQuery);
    try {
      const image = photo ? { data: photo.data, mediaType: photo.mediaType } : undefined;
      let r = await api<Result & { needs_ocr?: boolean }>("/api/mess/check", { text: text.trim() || undefined, image });
      if (r.needs_ocr && photo) {
        setOcrPct(0);
        const ocr = await readBoard(photo.preview, setOcrPct).catch(() => "");
        r = await api<Result>("/api/mess/check", { ocr });
      }
      setResult(r);
      if (r.verdict === "skip" && r.items.length && messQuery) getPicks(messQuery).then(setPicks, () => {});
    } catch (e) { setErr((e as Error).message); }
    setBusy(null); setOcrPct(null);
  }

  async function logMess(ticket?: string, thenOrder?: { id: string; name: string }) {
    setBusy(thenOrder ? "addon" : "log"); setErr(null);
    try {
      const r = await api<{ bonus: number; streak: number; eta?: number }>("/api/mess/log",
        ticket ? { ticket, with_addon: !!thenOrder } : { quick: true });
      if (thenOrder) toast(`${thenOrder.name} on the way, ~${r.eta ?? 20} min`);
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
    const unread = result.items.length === 0;
    const level = { low: 1, ok: 2, good: 3 }[result.protein];
    return (
      <div className="animate-rise grid grid-cols-1 gap-4">
        <div className="card pop overflow-hidden p-0">
          <div className={`flex items-center gap-5 border-b-2 border-ink p-5 ${v.bg}`}>
            <Ring value={result.score / 10} size={100} stroke={10} color="var(--color-ink)" track="var(--color-surface)">
              <div><div className="num font-display text-[30px] font-extrabold leading-none">{result.score}</div><div className="mt-0.5 text-[11px] font-bold">out of 10</div></div>
            </Ring>
            <div className="min-w-0">
              <div className="eyebrow text-ink">Tonight&apos;s mess</div>
              <div className="mt-1 font-display text-2xl font-extrabold leading-tight tracking-tight">{unread ? "Couldn't read it" : v.title}</div>
              <p className="mt-0.5 text-sm font-semibold text-ink-2">{unread ? "Type the menu instead, it takes 5 seconds." : v.sub}</p>
            </div>
          </div>

          <div className="grid gap-5 p-5">
            <p className="text-[15px] leading-relaxed">{result.reason}</p>
            {!unread && (
              <div>
                <div className="mb-2 text-[13px] font-bold text-muted">On the plate</div>
                <div className="flex flex-wrap gap-2">
                  {result.items.map((i) => (
                    <span key={i} className="inline-flex items-center gap-1.5 rounded-full border-[1.5px] border-ink bg-surface py-1 pl-1 pr-3 text-[13px] font-semibold capitalize">
                      <Food src={dishArt(i)} size={22} tile={false} />{i}
                    </span>
                  ))}
                </div>
              </div>
            )}
            {!unread && (
              <div className="flex items-center gap-3">
                <span className="text-[13px] font-bold text-muted">Protein</span>
                <div className="flex w-36 gap-1" aria-hidden>
                  {[1, 2, 3].map((i) => <span key={i} className={`h-3 flex-1 rounded-full border-[1.5px] border-ink ${i <= level ? (level === 1 ? "bg-pink" : "bg-lime") : "bg-surface"}`} />)}
                </div>
                <span className="sticker capitalize bg-surface">{result.protein}</span>
              </div>
            )}
            {!/rules|wellfed/i.test(result.engine) && <div className="text-[11px] font-semibold text-subtle">Read with {result.engine}</div>}
          </div>
        </div>

        {err && <Alert kind="err">{err}</Alert>}

        {result.verdict === "skip" && !unread && family && <VerdictPicks family={family} plan={picks} />}

        <div className="grid gap-2.5">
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
          {!unread && (
            <button className={result.verdict === "skip" && !family ? "btn" : "btn-ghost"} disabled={!!busy} onClick={() => router.push("/app/order?mood=mess")}>
              {result.verdict === "skip" && family ? "See more options" : "Find something to order instead"}
            </button>
          )}
          <button className={unread ? "btn" : "mt-1 inline-flex items-center justify-center gap-1.5 text-sm font-bold text-muted hover:text-ink"} onClick={() => { setResult(null); if (unread) setPhoto(null); }}>
            <RotateCcw className="size-3.5" aria-hidden /> {unread ? "Type the menu" : "Check another menu"}
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 gap-4">
      <input ref={fileRef} type="file" accept="image/*" capture="environment" className="hidden" onChange={(e) => { pick(e.target.files?.[0]); e.target.value = ""; }} />
      {photo ? (
        <div className="card relative overflow-hidden bg-ink p-0">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={photo.preview} alt="Mess menu photo" className={`max-h-80 w-full object-cover transition ${busy === "check" ? "opacity-60" : ""}`} />
          {busy === "check" && <span aria-hidden className="absolute inset-x-0 h-1 bg-lime shadow-[0_0_18px_6px_rgba(198,242,78,0.7)]" style={{ animation: "scanline 2s ease-in-out infinite" }} />}
          {ocrPct != null && (
            <span className="absolute inset-x-3 bottom-3 flex items-center gap-2 rounded-xl border-2 border-ink bg-surface px-3 py-2 text-sm font-bold">
              <Spinner /> Reading the board on your phone… <span className="num ml-auto">{Math.round(ocrPct * 100)}%</span>
            </span>
          )}
          <button className="absolute right-2 top-2 grid size-9 place-items-center rounded-full border-2 border-ink bg-surface" onClick={() => setPhoto(null)} disabled={!!busy} aria-label="Remove photo">
            <X className="size-4" strokeWidth={2.5} />
          </button>
        </div>
      ) : (
        <button onClick={() => fileRef.current?.click()}
          className="card pop press relative grid min-h-52 place-items-center gap-2 overflow-hidden bg-lime px-4 py-8 text-center">
          <Food src={ART.camera} size={96} tile={false} className="animate-float" />
          <span>
            <span className="block font-display text-2xl font-extrabold tracking-tight">Snap the menu board</span>
            <span className="mt-1 inline-flex items-center gap-1 text-[13px] font-semibold text-ink-2"><ImagePlus className="size-3.5" aria-hidden /> or pick a photo from your gallery</span>
          </span>
        </button>
      )}

      <div className="card grid gap-3 p-4">
        <label htmlFor="menu" className="label mb-0">{photo ? "Anything to add? (optional)" : "Or type what's on the menu"}</label>
        <textarea id="menu" className="field min-h-20 resize-none" maxLength={600} value={text} onChange={(e) => setText(e.target.value)}
          placeholder="e.g. dal, aloo gobhi, rice, roti, salad" />
        {!photo && (
          <div className="flex flex-wrap gap-1.5">
            {EXAMPLES.map((x) => (
              <button key={x} type="button" onClick={() => setText(x.toLowerCase())} className="sticker bg-surface font-semibold transition hover:bg-lime-soft">{x}</button>
            ))}
          </div>
        )}
      </div>

      {err && <Alert kind="err">{err}</Alert>}
      <button className="btn" disabled={!!busy || (!text.trim() && !photo)} onClick={check}>
        {busy === "check" ? <><Spinner /> {ocrPct != null ? "Reading the board…" : "Checking the menu…"}</> : "Is it worth eating?"}
      </button>

      <button className="card press mt-2 flex items-center gap-3 p-4 text-left hover:bg-sunken" disabled={!!busy} onClick={() => logMess()}>
        <Food src={ART.mess} size={48} tone="sky" />
        <span className="min-w-0 flex-1">
          <span className="block text-[15px] font-bold">Already ate at the mess?</span>
          <span className="block text-[13px] text-muted">{busy === "log" ? "Logging…" : "Log it in one tap. It costs ₹0."}</span>
        </span>
      </button>
    </div>
  );
}

// Skip verdict: the best two orders, one tap away (same picks as Order → "Mess was bad").
function VerdictPicks({ family, plan }: { family: StudentFamily; plan: PlanResult | null }) {
  const checkout = useCheckout(family);
  return (
    <section className="grid grid-cols-1 gap-3" aria-busy={!plan}>
      <div className="flex items-baseline justify-between gap-3 px-1">
        <h2 className="font-display text-xl font-extrabold tracking-tight">Order this instead</h2>
        {plan?.source === "swiggy" && <span className="sticker bg-sun">Live on Swiggy</span>}
      </div>
      {!plan ? <div className="skeleton h-48" /> : plan.suggestions.length === 0
        ? <Alert kind="info">Nothing fits today&apos;s budget. Try See more options.</Alert>
        : <div className="grid grid-cols-1 gap-3 lg:grid-cols-2">
            {plan.suggestions.slice(0, 2).map((s, i) => <PickCard key={s.id} s={s} i={i} primary={i === 0} busy={checkout.busy} onOrder={checkout.start} />)}
          </div>}
      {checkout.sheets}
    </section>
  );
}
