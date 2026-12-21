"use client";

import { useRef, useState } from "react";
import { Alert, Ring, api } from "@/components/ui";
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

const VERDICT = {
  eat: { title: "Eat at the mess ✅", tone: "bg-leaf text-white", sub: "Good plate. Save your allowance tonight." },
  eat_plus: { title: "Mess + a small add-on 👍", tone: "bg-turmeric text-ink", sub: "Fine base, a bit light. Add some protein." },
  skip: { title: "Skip it, order something 🛵", tone: "bg-berry text-white", sub: "Not much nutrition here tonight." },
};

export default function MessCheck({ onSkip }: { onSkip: () => void }) {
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
    try { setPhoto(await toJpeg(f)); } catch { setErr("Couldn't open that photo. Try another or type the menu."); }
  }

  async function check() {
    setBusy("check"); setErr(null); setResult(null);
    try {
      setResult(await api<Result>("/api/mess/check", { text: text || undefined, image: photo ? { data: photo.data, mediaType: photo.mediaType } : undefined }));
    } catch (e) { setErr((e as Error).message); }
    setBusy(null);
  }

  async function logMess(ticket?: string, thenOrder?: { id: string; name: string }) {
    setBusy("log"); setErr(null);
    try {
      const r = await api<{ bonus: number; streak: number }>("/api/mess/log", ticket ? { ticket } : { quick: true });
      if (thenOrder) {
        const o = await api<{ eta: number; bonus: number }>("/api/order", { item_id: thenOrder.id });
        toast(`Mess logged + ${thenOrder.name} on the way (~${o.eta} min) 🛵`);
        if (o.bonus) toast(`Streak bonus +${inr(o.bonus)} 🎉`, "party");
      } else {
        toast(r.streak > 0 ? `Mess meal logged · 🔥 ${r.streak} healthy in a row` : "Mess meal logged · ₹0 spent 💚");
      }
      if (r.bonus) toast(`Streak bonus +${inr(r.bonus)} 🎉`, "party");
      setResult(null); setPhoto(null); setText("");
      await refresh();
    } catch (e) { setErr((e as Error).message); }
    setBusy(null);
  }

  if (result) {
    const v = VERDICT[result.verdict];
    return (
      <div className="grid gap-4 animate-rise">
        <div className="card grid gap-4">
          <div className="flex items-center gap-4">
            <Ring value={result.score / 10} size={92} stroke={9}
              color={result.score >= 7 ? "var(--color-leaf)" : result.score >= 4 ? "var(--color-turmeric)" : "var(--color-berry)"}>
              <div><div className="font-display text-2xl font-extrabold">{result.score}</div><div className="text-[10px] text-muted">/10</div></div>
            </Ring>
            <div className="min-w-0">
              <div className="text-xs font-semibold uppercase tracking-wider text-muted">Tonight&apos;s mess</div>
              <p className="text-sm">{result.reason}</p>
              <div className="mt-1 text-xs text-muted">Protein: <b className={result.protein === "low" ? "text-berry" : "text-leaf"}>{result.protein}</b></div>
            </div>
          </div>
          {result.items.length > 0 && (
            <div className="flex flex-wrap gap-1.5">{result.items.map((i) => <span key={i} className="chip bg-cream py-1 text-[13px]">{i}</span>)}</div>
          )}
          <div className={`rounded-2xl p-4 ${v.tone}`}>
            <div className="font-display text-lg font-bold">{v.title}</div>
            <div className="text-sm opacity-90">{v.sub}</div>
          </div>
          <div className="text-[10px] text-muted">Read by {result.engine}</div>
        </div>
        {err && <Alert kind="err">{err}</Alert>}
        <div className="grid gap-2">
          {result.verdict !== "skip" && <button className="btn" disabled={!!busy} onClick={() => logMess(result.ticket)}>{busy === "log" ? "Logging…" : "I'm eating mess · log it (₹0)"}</button>}
          {result.verdict === "eat_plus" && result.addon_item && (
            <button className="btn-warm" disabled={!!busy} onClick={() => logMess(result.ticket, result.addon_item)}>
              Eat mess + add {result.addon_item.name} · {inr(result.addon_item.total)}
            </button>
          )}
          <button className={result.verdict === "skip" ? "btn" : "btn-ghost"} disabled={!!busy} onClick={onSkip}>Find something on Swiggy instead</button>
          <button className="text-sm font-semibold text-muted" onClick={() => setResult(null)}>Check again</button>
        </div>
      </div>
    );
  }

  return (
    <div className="grid gap-4">
      <div className="card grid gap-4">
        <div>
          <h2 className="font-display text-xl font-bold">What&apos;s on the mess menu?</h2>
          <p className="text-sm text-muted">Snap the board or type it. WellFed tells you if it&apos;s worth eating.</p>
        </div>
        <input ref={fileRef} type="file" accept="image/*" capture="environment" className="hidden" onChange={(e) => pick(e.target.files?.[0])} />
        {photo ? (
          <div className="relative overflow-hidden rounded-2xl">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={photo.preview} alt="Mess menu photo" className="max-h-64 w-full object-cover" />
            <button className="absolute right-2 top-2 rounded-full bg-ink/70 px-3 py-1 text-xs font-semibold text-white" onClick={() => setPhoto(null)}>Remove</button>
          </div>
        ) : (
          <button onClick={() => fileRef.current?.click()} className="grid place-items-center gap-1 rounded-2xl border-2 border-dashed border-line bg-cream py-8 text-center tap hover:border-leaf">
            <span className="text-4xl">📸</span>
            <span className="font-semibold">Snap the menu board</span>
            <span className="text-xs text-muted">or upload a photo</span>
          </button>
        )}
        <div className="flex items-center gap-3 text-xs text-muted"><span className="h-px flex-1 bg-line" />or type it<span className="h-px flex-1 bg-line" /></div>
        <textarea className="field min-h-20 resize-none" maxLength={600} value={text} onChange={(e) => setText(e.target.value)}
          placeholder="e.g. dal, aloo gobhi, rice, roti, salad" />
        {err && <Alert kind="err">{err}</Alert>}
        <button className="btn" disabled={!!busy || (!text.trim() && !photo)} onClick={check}>
          {busy === "check" ? <><span className="size-4 animate-spin rounded-full border-2 border-white/40 border-t-white" /> Reading the menu…</> : "Check the mess"}
        </button>
      </div>
      <button className="btn-ghost" disabled={!!busy} onClick={() => logMess()}>Already ate at the mess · just log it</button>
    </div>
  );
}
