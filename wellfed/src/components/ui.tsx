"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useState, type ComponentType, type ReactNode } from "react";
import { ChevronRight, CircleAlert, CircleCheck, Info, LoaderCircle, Lock, X, type LucideProps } from "lucide-react";

export type Icon = ComponentType<LucideProps>;
export type Tone = "accent" | "ok" | "warn" | "bad" | "neutral" | "lime" | "pink" | "sun" | "sky";

const TONE: Record<Tone, { soft: string; fg: string; solid: string }> = {
  accent: { soft: "bg-grape-soft", fg: "text-grape", solid: "bg-grape" },
  ok: { soft: "bg-ok-soft", fg: "text-ok", solid: "bg-ok" },
  warn: { soft: "bg-sun-soft", fg: "text-warn", solid: "bg-sun" },
  bad: { soft: "bg-bad-soft", fg: "text-bad", solid: "bg-bad" },
  neutral: { soft: "bg-sunken", fg: "text-ink", solid: "bg-ink" },
  lime: { soft: "bg-lime-soft", fg: "text-ink", solid: "bg-lime" },
  pink: { soft: "bg-pink-soft", fg: "text-ink", solid: "bg-pink" },
  sun: { soft: "bg-sun-soft", fg: "text-ink", solid: "bg-sun" },
  sky: { soft: "bg-sky-soft", fg: "text-ink", solid: "bg-sky" },
};
export const toneText = (t: Tone) => TONE[t].fg;
export const toneSoft = (t: Tone) => TONE[t].soft;
export const toneSolid = (t: Tone) => TONE[t].solid;

export function Spinner({ className = "size-4" }: { className?: string }) {
  return <LoaderCircle className={`animate-spin ${className}`} aria-hidden />;
}

export function IconTile({ icon: I, tone = "accent", size = 40 }: { icon: Icon; tone?: Tone; size?: number }) {
  return (
    <span className={`grid shrink-0 place-items-center rounded-xl border-[1.5px] border-ink text-ink ${TONE[tone].soft}`} style={{ width: size, height: size }}>
      <I size={size * 0.5} strokeWidth={2.1} aria-hidden />
    </span>
  );
}

// A 3D food illustration on a coloured sticker tile.
export function Food({ src, size = 56, tone = "sun", tile = true, className = "" }: { src: string; size?: number; tone?: Tone; tile?: boolean; className?: string }) {
  const img = <Image src={src} alt="" width={tile ? Math.round(size * 0.78) : size} height={tile ? Math.round(size * 0.78) : size} className="pointer-events-none select-none" aria-hidden />;
  if (!tile) return <span className={`inline-grid shrink-0 place-items-center ${className}`}>{img}</span>;
  return (
    <span className={`grid shrink-0 place-items-center rounded-2xl border-[1.5px] border-ink ${TONE[tone].soft} ${className}`} style={{ width: size, height: size }}>
      {img}
    </span>
  );
}

export function PageHeader({ title, sub, action }: { title: ReactNode; sub?: ReactNode; action?: ReactNode }) {
  return (
    <div className="flex items-end justify-between gap-4 pt-1">
      <div className="min-w-0">
        <h1 className="font-display text-[32px] font-extrabold leading-[1.05] tracking-tight lg:text-[40px]">{title}</h1>
        {sub && <p className="mt-1.5 text-[15px] text-muted">{sub}</p>}
      </div>
      {action}
    </div>
  );
}

export function SectionTitle({ title, action }: { title: ReactNode; action?: ReactNode }) {
  return (
    <div className="flex items-center justify-between gap-3 px-1">
      <h2 className="font-display text-lg font-bold tracking-tight">{title}</h2>
      {action}
    </div>
  );
}

export function Section({ title, action, children, className = "" }: { title: ReactNode; action?: ReactNode; children: ReactNode; className?: string }) {
  return (
    <section className={`grid grid-cols-1 content-start gap-3 ${className}`}>
      <SectionTitle title={title} action={action} />
      {children}
    </section>
  );
}

// A row inside a .group-list: icon, title + subtitle, and something on the right.
export function Row({ icon, tone = "neutral", lead, title, sub, right, href, onClick, chevron }: {
  icon?: Icon; tone?: Tone; lead?: ReactNode; title: ReactNode; sub?: ReactNode; right?: ReactNode; href?: string; onClick?: () => void; chevron?: boolean;
}) {
  const body = (
    <>
      {lead ?? (icon && <IconTile icon={icon} tone={tone} />)}
      <span className="min-w-0 flex-1">
        <span className="block truncate text-[15px] font-semibold text-ink">{title}</span>
        {sub && <span className="block text-[13px] leading-snug text-muted">{sub}</span>}
      </span>
      {right}
      {(chevron ?? !!(href || onClick)) && <ChevronRight className="size-5 shrink-0 text-ink" strokeWidth={2.2} aria-hidden />}
    </>
  );
  const cls = "flex w-full items-center gap-3 px-4 py-3 text-left";
  if (href) return <Link href={href} className={`${cls} transition hover:bg-sunken`}>{body}</Link>;
  if (onClick) return <button type="button" onClick={onClick} className={`${cls} transition hover:bg-sunken`}>{body}</button>;
  return <div className={cls}>{body}</div>;
}

export function Stat({ label, value, sub, tone, locked }: { label: string; value: ReactNode; sub?: ReactNode; tone?: Tone; locked?: boolean }) {
  return (
    <div className="min-w-0 p-4">
      <div className="text-[12px] font-semibold text-muted">{label}</div>
      <div className={`num mt-1 flex items-center gap-1.5 font-display text-[22px] font-extrabold tracking-tight sm:text-[26px] ${locked ? "text-subtle" : tone ? TONE[tone].fg : "text-ink"}`}>
        {locked ? <><Lock className="size-4" aria-hidden /><span className="text-base font-bold">Private</span></> : value}
      </div>
      {sub && !locked && <div className="mt-0.5 text-xs text-muted">{sub}</div>}
    </div>
  );
}

export function Segmented<T extends string>({ value, onChange, options, className = "" }: {
  value: T; onChange: (v: T) => void; options: { value: T; label: ReactNode }[]; className?: string;
}) {
  return (
    <div role="tablist" className={`grid auto-cols-fr grid-flow-col gap-1 rounded-2xl border-2 border-ink bg-surface p-1 ${className}`}>
      {options.map((o) => (
        <button key={o.value} role="tab" type="button" aria-selected={value === o.value} onClick={() => onChange(o.value)}
          className={`inline-flex h-9 items-center justify-center gap-1.5 rounded-xl px-3 text-sm font-bold transition ${value === o.value ? "bg-ink text-white" : "text-ink hover:bg-sunken"}`}>
          {o.label}
        </button>
      ))}
    </div>
  );
}

export function Switch({ checked, onChange, disabled, label }: { checked: boolean; onChange: (v: boolean) => void; disabled?: boolean; label: string }) {
  return (
    <button type="button" role="switch" aria-checked={checked} aria-label={label} disabled={disabled} onClick={() => onChange(!checked)}
      className={`relative h-[30px] w-[52px] shrink-0 rounded-full border-2 border-ink transition disabled:opacity-50 ${checked ? "bg-lime" : "bg-sunken"}`}>
      <span className={`absolute top-[3px] size-5 rounded-full border-2 border-ink transition-all ${checked ? "left-[25px] bg-ink" : "left-[3px] bg-white"}`} />
    </button>
  );
}

// A full-width switch row. Use bare inside a .group-list.
export function Toggle({ checked, onChange, label, hint, disabled, bare, icon }: {
  checked: boolean; onChange: (v: boolean) => void; label: string; hint?: string; disabled?: boolean; bare?: boolean; icon?: Icon;
}) {
  return (
    <label className={`flex cursor-pointer items-center gap-3 px-4 py-3 ${bare ? "" : "rounded-[20px] border-2 border-ink bg-surface"}`}>
      {icon && <IconTile icon={icon} tone="neutral" size={36} />}
      <span className="min-w-0 flex-1">
        <span className="block text-[15px] font-semibold">{label}</span>
        {hint && <span className="block text-[13px] text-muted">{hint}</span>}
      </span>
      <Switch checked={checked} onChange={onChange} disabled={disabled} label={label} />
    </label>
  );
}

// Bottom sheet on phones, centred dialog on larger screens.
export function Sheet({ open, onClose, title, children }: { open: boolean; onClose: () => void; title: string; children: ReactNode }) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => { window.removeEventListener("keydown", onKey); document.body.style.overflow = prev; };
  }, [open, onClose]);
  if (!open) return null;
  return (
    <div className="animate-fade fixed inset-0 z-50 flex items-end justify-center bg-ink/40 sm:items-center sm:p-6" onClick={onClose}>
      <div role="dialog" aria-modal="true" aria-label={title} onClick={(e) => e.stopPropagation()}
        className="animate-sheet sm:animate-pop max-h-[92dvh] w-full max-w-md overflow-y-auto rounded-t-[28px] border-2 border-b-0 border-ink bg-surface p-5 pb-[max(1.5rem,env(safe-area-inset-bottom))] sm:rounded-[28px] sm:border-b-2 sm:shadow-[6px_6px_0_var(--color-ink)]">
        <div className="mx-auto mb-3 h-1.5 w-10 rounded-full bg-ink/20 sm:hidden" />
        <div className="mb-4 flex items-center justify-between gap-4">
          <h2 className="font-display text-xl font-extrabold tracking-tight">{title}</h2>
          <button onClick={onClose} className="grid size-9 place-items-center rounded-full border-2 border-ink bg-surface transition hover:bg-sunken" aria-label="Close">
            <X className="size-4" strokeWidth={2.5} />
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}

// Circular progress ring.
export function Ring({ value, size = 120, stroke = 10, color = "var(--color-lime)", track = "var(--color-sunken)", children }:
  { value: number; size?: number; stroke?: number; color?: string; track?: string; children?: ReactNode }) {
  const r = (size - stroke) / 2 - 2;
  const c = 2 * Math.PI * r;
  const v = Math.max(0, Math.min(1, value));
  return (
    <div className="relative grid shrink-0 place-items-center" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90">
        <circle cx={size / 2} cy={size / 2} r={r + stroke / 2} fill="none" stroke="var(--color-ink)" strokeWidth={2} />
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke={track} strokeWidth={stroke} />
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke={color} strokeWidth={stroke}
          strokeDasharray={c} strokeDashoffset={c * (1 - v)} style={{ transition: "stroke-dashoffset .9s cubic-bezier(.2,.7,.2,1)" }} />
        <circle cx={size / 2} cy={size / 2} r={r - stroke / 2} fill="none" stroke="var(--color-ink)" strokeWidth={2} />
      </svg>
      <div className="absolute inset-0 grid place-items-center text-center">{children}</div>
    </div>
  );
}

export function Bar({ value, tone = "lime", className = "h-3" }: { value: number; tone?: Tone; className?: string }) {
  return (
    <div className={`overflow-hidden rounded-full border-2 border-ink bg-surface ${className}`}>
      <div className={`h-full border-r-2 border-ink ${TONE[tone].solid} transition-all duration-700`} style={{ width: `${Math.max(0, Math.min(1, value)) * 100}%` }} />
    </div>
  );
}

export function Empty({ icon: I, art, title, body, action }: { icon?: Icon; art?: string; title: string; body: string; action?: ReactNode }) {
  return (
    <div className="card grid place-items-center gap-2 py-10 text-center">
      {art ? <Food src={art} size={72} tile={false} className="animate-float" />
        : I && <span className="grid size-14 place-items-center rounded-full border-2 border-ink bg-sun-soft"><I className="size-6" strokeWidth={2} /></span>}
      <div className="mt-1 font-display text-lg font-extrabold">{title}</div>
      <p className="max-w-xs text-sm text-muted">{body}</p>
      {action && <div className="mt-2">{action}</div>}
    </div>
  );
}

export function Alert({ kind, children }: { kind: "ok" | "err" | "info" | "warn"; children: ReactNode }) {
  const map = {
    ok: { cls: "bg-lime-soft", I: CircleCheck },
    err: { cls: "bg-bad-soft", I: CircleAlert },
    warn: { cls: "bg-sun-soft", I: CircleAlert },
    info: { cls: "bg-grape-soft", I: Info },
  }[kind];
  return (
    <div role={kind === "err" ? "alert" : "status"} className={`animate-rise flex items-start gap-2.5 rounded-2xl border-2 border-ink px-3.5 py-3 text-sm font-semibold text-ink ${map.cls}`}>
      <map.I className="mt-px size-4 shrink-0" strokeWidth={2.4} aria-hidden /><div className="min-w-0">{children}</div>
    </div>
  );
}

// Veg / non-veg mark as used on Indian food packaging.
export function VegMark({ veg }: { veg: boolean }) {
  return (
    <span className={`grid size-4 shrink-0 place-items-center rounded-[3px] border-[1.5px] bg-white ${veg ? "border-ok" : "border-bad"}`} aria-label={veg ? "veg" : "non-veg"} role="img">
      <span className={`size-1.5 rounded-full ${veg ? "bg-ok" : "bg-bad"}`} />
    </span>
  );
}

export async function api<T = Record<string, unknown>>(path: string, body?: unknown): Promise<T> {
  const res = await fetch(path, body === undefined ? { cache: "no-store" } : {
    method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw Object.assign(new Error(data.error ?? "Something went wrong."), { status: res.status });
  return data as T;
}

// Current time that ticks once a minute (keeps renders pure).
export function useNow(intervalMs = 60_000) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), intervalMs);
    return () => clearInterval(t);
  }, [intervalMs]);
  return now;
}
