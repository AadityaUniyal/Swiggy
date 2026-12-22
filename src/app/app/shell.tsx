"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import { House, Inbox, ScanLine, Send, UtensilsCrossed, Users, Wallet } from "lucide-react";
import { EmojiAvatar, Wordmark } from "@/components/brand";
import type { Icon } from "@/components/ui";
import { AppProvider, useApp } from "./app-context";

type Tab = { href: string; label: string; short?: string; icon: Icon; center?: boolean };
const TABS: Record<"student" | "parent", Tab[]> = {
  student: [
    { href: "/app", label: "Home", icon: House },
    { href: "/app/order", label: "Order food", short: "Order", icon: UtensilsCrossed },
    { href: "/app/scan", label: "Scan mess", short: "Scan", icon: ScanLine, center: true },
    { href: "/app/wallet", label: "Wallet", icon: Wallet },
    { href: "/app/family", label: "Family", icon: Users },
  ],
  parent: [
    { href: "/app", label: "Home", icon: House },
    { href: "/app/pay", label: "Send money", short: "Send", icon: Send },
    { href: "/app/requests", label: "Requests", icon: Inbox },
  ],
};

const isActive = (path: string, href: string) => (href === "/app" ? path === "/app" : path.startsWith(href));

function Frame({ children }: { children: ReactNode }) {
  const { me } = useApp();
  const path = usePathname();
  const p = me?.profile;
  const tabs = p ? TABS[p.role] : [];
  const pending = p?.role === "parent" ? (me?.families ?? []).flatMap((f) => f.requests).filter((r) => r.status === "pending").length : 0;
  const Badge = ({ t, small }: { t: Tab; small?: boolean }) => t.href === "/app/requests" && pending > 0
    ? <span className={`num grid place-items-center rounded-full border-[1.5px] border-ink bg-pink font-bold text-ink ${small ? "absolute right-[calc(50%-22px)] -top-0.5 h-[18px] min-w-[18px] px-1 text-[10px]" : "h-6 min-w-6 px-1.5 text-xs"}`}>{pending}</span> : null;

  return (
    <div className="min-h-dvh">
      {/* Desktop sidebar */}
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 flex-col border-r-2 border-ink bg-surface px-4 py-6 lg:flex">
        <Link href="/app" className="px-2" aria-label="WellFed home"><Wordmark size={30} /></Link>
        <nav className="mt-8 grid gap-1.5" aria-label="Main">
          {tabs.map((t) => {
            const on = isActive(path, t.href);
            return (
              <Link key={t.href} href={t.href} aria-current={on ? "page" : undefined}
                className={`flex h-12 items-center gap-3 rounded-2xl border-2 px-3.5 text-[15px] font-bold transition ${on ? "border-ink bg-lime shadow-[3px_3px_0_var(--color-ink)]" : "border-transparent text-ink-2 hover:border-ink hover:bg-sunken"}`}>
                <t.icon className="size-5" strokeWidth={2.2} aria-hidden />
                <span className="flex-1">{t.label}</span>
                <Badge t={t} />
              </Link>
            );
          })}
        </nav>
        {p && (
          <Link href="/app/me" className={`mt-auto flex items-center gap-3 rounded-2xl border-2 p-2.5 transition ${isActive(path, "/app/me") ? "border-ink bg-sunken" : "border-transparent hover:border-ink"}`}>
            <EmojiAvatar emoji={p.avatar} role={p.role} size={40} />
            <span className="min-w-0">
              <span className="block truncate text-sm font-bold">{p.full_name}</span>
              <span className="block text-xs text-muted">{p.role === "student" ? "Student" : "Parent"} · Profile & settings</span>
            </span>
          </Link>
        )}
      </aside>

      {/* Mobile top bar */}
      <header className="sticky top-0 z-30 flex items-center justify-between bg-canvas/90 px-5 pb-2 pt-[max(0.75rem,env(safe-area-inset-top))] backdrop-blur-md lg:hidden">
        <Link href="/app" aria-label="WellFed home"><Wordmark size={26} /></Link>
        {p && (
          <Link href="/app/me" aria-label="Your profile and settings" className="transition active:scale-95">
            <EmojiAvatar emoji={p.avatar} role={p.role} size={38} />
          </Link>
        )}
      </header>

      <main className="lg:pl-64">
        <div className="mx-auto w-full max-w-lg px-4 pb-36 pt-2 lg:max-w-4xl lg:px-10 lg:pb-16 lg:pt-10">
          {me ? children : <Loading />}
        </div>
      </main>

      {/* Mobile tab bar: a floating ink pill */}
      {tabs.length > 0 && (
        <nav className="fixed inset-x-0 bottom-0 z-40 px-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] lg:hidden" aria-label="Main">
          <div className="mx-auto flex max-w-md items-center justify-around rounded-[26px] border-2 border-ink bg-ink px-1.5 py-1.5 shadow-[0_8px_24px_rgba(0,0,0,0.18)]">
            {tabs.map((t) => {
              const on = isActive(path, t.href);
              if (t.center) {
                return (
                  <Link key={t.href} href={t.href} aria-current={on ? "page" : undefined} aria-label={t.label}
                    className="flex flex-1 justify-center">
                    <span className={`grid size-[52px] -translate-y-3 place-items-center rounded-full border-2 border-ink bg-lime text-ink shadow-[0_3px_0_var(--color-ink)] transition active:translate-y-[-9px] active:shadow-none ${on ? "ring-4 ring-grape" : ""}`}>
                      <t.icon className="size-6" strokeWidth={2.4} aria-hidden />
                    </span>
                  </Link>
                );
              }
              return (
                <Link key={t.href} href={t.href} aria-current={on ? "page" : undefined}
                  className={`relative flex flex-1 flex-col items-center gap-0.5 rounded-[20px] py-2 text-[11px] font-bold transition active:scale-95 ${on ? "bg-lime text-ink" : "text-white/70"}`}>
                  <t.icon className="size-[21px]" strokeWidth={on ? 2.4 : 2} aria-hidden />
                  {t.short ?? t.label}
                  <Badge t={t} small />
                </Link>
              );
            })}
          </div>
        </nav>
      )}
    </div>
  );
}

function Loading() {
  return (
    <div className="grid gap-4 pt-2" aria-busy="true" aria-label="Loading">
      <div className="skeleton h-9 w-52" /><div className="skeleton h-48" /><div className="skeleton h-28" /><div className="skeleton h-56" />
    </div>
  );
}

export default function Shell({ children }: { children: ReactNode }) {
  return <AppProvider><Frame>{children}</Frame></AppProvider>;
}
