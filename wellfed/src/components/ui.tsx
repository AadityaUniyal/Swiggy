"use client";

import Link from "next/link";
import { useEffect, useState, type ComponentType, type ReactNode } from "react";
import { ChevronRight, CircleAlert, CircleCheck, Info, LoaderCircle, Lock, X, type LucideProps } from "lucide-react";

export type Icon = ComponentType<LucideProps>;
export type Tone = "accent" | "ok" | "warn" | "bad" | "neutral";

const TONE: Record<Tone, { soft: string; fg: string; solid: string }> = {
  accent: { soft: "bg-accent-soft", fg: "text-accent", solid: "bg-accent" },
  ok: { soft: "bg-ok-soft", fg: "text-ok", solid: "bg-ok" },
  warn: { soft: "bg-warn-soft", fg: "text-warn", solid: "bg-warn" },
  bad: { soft: "bg-bad-soft", fg: "text-bad", solid: "bg-bad" },
  neutral: { soft: "bg-sunken", fg: "text-ink-2", solid: "bg-ink" },
};
export const toneText = (t: Tone) => TONE[t].fg;
export const toneSolid = (t: Tone) => TONE[t].solid;

export function Spinner({ className = "size-4" }: { className?: string }) {
  return <LoaderCircle className={`animate-spin ${className}`} aria-hidden />;
}

export function IconTile({ icon: I, tone = "accent", size = 40 }: { icon: Icon; tone?: Tone; size?: number }) {
  return (
    <span className={`grid shrink-0 place-items-center rounded-xl ${TONE[tone].soft} ${TONE[tone].fg}`} style={{ width: size, height: size }}>
      <I size={size * 0.48} strokeWidth={1.9} aria-hidden />
    </span>
  );
}

export function PageHeader({ title, sub, action }: { title: string; sub?: ReactNode; action?: ReactNode }) {
  return (
    <div className="flex items-end justify-between gap-4 pt-1">
      <div className="min-w-0">
        <h1 className="font-display text-[28px] font-semibold leading-tight tracking-tight lg:text-[32px]">{title}</h1>
        {sub && <p className="mt-1 text-[15px] text-muted">{sub}</p>}
      </div>
      {action}
    </div>
  );
}

export function SectionTitle({ title, action }: { title: string; action?: ReactNode }) {
  return (
    <div className="flex items-center justify-between px-1">
      <h2 className="text-[15px] font-semibold text-ink">{title}</h2>
      {action}
    </div>
  );
}

export function Section({ title, action, children, className = "" }: { title: string; action?: ReactNode; children: ReactNode; className?: string }) {
  return (
    <section className={`grid grid-cols-1 content-start gap-2.5 ${className}`}>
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
        <span className="block truncate text-[15px] font-medium text-ink">{title}</span>
        {sub && <span className="block truncate text-[13px] text-muted">{sub}</span>}
      </span>
      {right}
      {(chevron ?? !!(href || onClick)) && <ChevronRight className="size-4 shrink-0 text-subtle" aria-hidden />}
    </>
  );
  const cls = "flex w-full items-center gap-3 px-4 py-3 text-left";
  if (href) return <Link href={href} className={`${cls} transition hover:bg-sunken/60`}>{body}</Link>;
  if (onClick) return <button type="button" onClick={onClick} className={`${cls} transition hover:bg-sunken/60`}>{body}</button>;
  return <div className={cls}>{body}</div>;
}

export function Stat({ label, value, sub, tone, locked }: { label: string; value: ReactNode; sub?: ReactNode; tone?: Tone; locked?: boolean }) {
  return (
    <div className="min-w-0 p-4">
      <div className="text-[13px] text-muted">{label}</div>
      <div className={`num mt-1 flex items-center gap-1.5 font-display text-xl font-semibold tracking-tight sm:text-2xl ${locked ? "text-subtle" : tone ? TONE[tone].fg : "text-ink"}`}>
        {locked ? <><Lock className="size-4" aria-hidden /><span className="text-base font-medium">Private</span></> : value}
      </div>
      {sub && !locked && <div className="mt-0.5 text-xs text-muted">{sub}</div>}
    </div>
  );
}

export function Segmented<T extends string>({ value, onChange, options, className = "" }: {
  value: T; onChange: (v: T) => void; options: { value: T; label: ReactNode }[]; className?: string;
}) {
  return (
    <div role="tablist" className={`grid auto-cols-fr grid-flow-col rounded-xl bg-sunken p-1 ${className}`}>
      {options.map((o) => (
        <button key={o.value} role="tab" type="button" aria-selected={value === o.value} onClick={() => onChange(o.value)}
          className={`inline-flex h-9 items-center justify-center gap-1.5 rounded-lg px-3 text-sm font-semibold transition ${value === o.value ? "bg-surface text-ink shadow-[0_1px_3px_rgba(17,17,24,0.12)]" : "text-muted hover:text-ink"}`}>
          {o.label}
        </button>
      ))}
    </div>
  );
}

export function Switch({ checked, onChange, disabled, label }: { checked: boolean; onChange: (v: boolean) => void; disabled?: boolean; label: string }) {
  return (
    <button type="button" role="switch" aria-checked={checked} aria-label={label} disabled={disabled} onClick={() => onChange(!checked)}
      className={`relative h-[30px] w-[50px] shrink-0 rounded-full transition disabled:opacity-50 ${checked ? "bg-accent" : "bg-line-strong"}`}>
      <span className={`absolute top-[3px] size-6 rounded-full bg-white shadow-[0_2px_4px_rgba(0,0,0,0.18)] transition-all ${checked ? "left-[23px]" : "left-[3px]"}`} />
    </button>
  );
}

// A full-width switch row. Use bare inside a .group-list.
export function Toggle({ checked, onChange, label, hint, disabled, bare, icon }: {
  checked: boolean; onChange: (v: boolean) => void; label: string; hint?: string; disabled?: boolean; bare?: boolean; icon?: Icon;
}) {
  return (
    <label className={`flex cursor-pointer items-center gap-3 px-4 py-3 ${bare ? "" : "rounded-2xl bg-surface shadow-[0_0_0_1px_var(--color-line)]"}`}>
      {icon && <IconTile icon={icon} tone="neutral" size={36} />}
      <span className="min-w-0 flex-1">
        <span className="block text-[15px] font-medium">{label}</span>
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
    <div className="animate-fade fixed inset-0 z-50 flex items-end justify-center bg-ink/30 backdrop-blur-[2px] sm:items-center sm:p-6" onClick={onClose}>
      <div role="dialog" aria-modal="true" aria-label={title} onClick={(e) => e.stopPropagation()}
        className="animate-sheet sm:animate-pop max-h-[92dvh] w-full max-w-md overflow-y-auto rounded-t-3xl bg-surface p-5 pb-[max(1.5rem,env(safe-area-inset-bottom))] shadow-2xl sm:rounded-3xl">
        <div className="mx-auto mb-3 h-1 w-9 rounded-full bg-line-strong sm:hidden" />
        <div className="mb-4 flex items-center justify-between gap-4">
          <h2 className="font-display text-lg font-semibold tracking-tight">{title}</h2>
          <button onClick={onClose} className="grid size-8 place-items-center rounded-full bg-sunken text-muted transition hover:text-ink" aria-label="Close">
            <X className="size-4" />
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}

// Circular progress ring.
export function Ring({ value, size = 120, stroke = 8, color = "var(--color-accent)", track = "var(--color-sunken)", children }:
  { value: number; size?: number; stroke?: number; color?: string; track?: string; children?: ReactNode }) {
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  const v = Math.max(0, Math.min(1, value));
  return (
    <div className="relative grid shrink-0 place-items-center" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90">
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke={track} strokeWidth={stroke} />
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke={color} strokeWidth={stroke} strokeLinecap="round"
          strokeDasharray={c} strokeDashoffset={c * (1 - v)} style={{ transition: "stroke-dashoffset .9s cubic-bezier(.2,.7,.2,1)" }} />
      </svg>
      <div className="absolute inset-0 grid place-items-center text-center">{children}</div>
    </div>
  );
}

export function Bar({ value, tone = "accent", className = "h-1.5" }: { value: number; tone?: Tone; className?: string }) {
  return (
    <div className={`overflow-hidden rounded-full bg-sunken ${className}`}>
      <div className={`h-full rounded-full ${TONE[tone].solid} transition-all duration-700`} style={{ width: `${Math.max(0, Math.min(1, value)) * 100}%` }} />
    </div>
  );
}

export function Empty({ icon: I, title, body, action }: { icon: Icon; title: string; body: string; action?: ReactNode }) {
  return (
    <div className="card grid place-items-center gap-2 py-10 text-center">
      <span className="grid size-12 place-items-center rounded-full bg-sunken text-muted"><I className="size-5" strokeWidth={1.8} /></span>
      <div className="mt-1 font-semibold">{title}</div>
      <p className="max-w-xs text-sm text-muted">{body}</p>
      {action && <div className="mt-2">{action}</div>}
    </div>
  );
}

export function Alert({ kind, children }: { kind: "ok" | "err" | "info" | "warn"; children: ReactNode }) {
  const map = {
    ok: { cls: "bg-ok-soft text-[#0b6b35]", I: CircleCheck },
    err: { cls: "bg-bad-soft text-[#b42328]", I: CircleAlert },
    warn: { cls: "bg-warn-soft text-[#8a5300]", I: CircleAlert },
    info: { cls: "bg-accent-soft text-accent-ink", I: Info },
  }[kind];
  return (
    <div role={kind === "err" ? "alert" : "status"} className={`animate-rise flex items-start gap-2.5 rounded-xl px-3.5 py-3 text-sm font-medium ${map.cls}`}>
      <map.I className="mt-px size-4 shrink-0" aria-hidden /><div className="min-w-0">{children}</div>
    </div>
  );
}

// Veg / non-veg mark as used on Indian food packaging.
export function VegMark({ veg }: { veg: boolean }) {
  return (
    <span className={`grid size-4 shrink-0 place-items-center rounded-[3px] border-[1.5px] ${veg ? "border-ok" : "border-bad"}`} aria-label={veg ? "veg" : "non-veg"} role="img">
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
