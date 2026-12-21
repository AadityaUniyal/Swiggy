"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import { House, Inbox, ScanLine, Send, UtensilsCrossed, Users, Wallet } from "lucide-react";
import { EmojiAvatar, Wordmark } from "@/components/brand";
import type { Icon } from "@/components/ui";
import { AppProvider, useApp } from "./app-context";

type Tab = { href: string; label: string; icon: Icon; center?: boolean };
const TABS: Record<"student" | "parent", Tab[]> = {
  student: [
    { href: "/app", label: "Home", icon: House },
    { href: "/app/order", label: "Order", icon: UtensilsCrossed },
    { href: "/app/scan", label: "Scan mess", icon: ScanLine, center: true },
    { href: "/app/wallet", label: "Wallet", icon: Wallet },
    { href: "/app/family", label: "Family", icon: Users },
  ],
  parent: [
    { href: "/app", label: "Home", icon: House },
    { href: "/app/pay", label: "Send money", icon: Send },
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
  const badge = (t: Tab) => t.href === "/app/requests" && pending > 0
    ? <span className="num grid h-5 min-w-5 place-items-center rounded-full bg-bad px-1 text-[11px] font-semibold text-white">{pending}</span> : null;

  return (
    <div className="min-h-dvh">
      {/* Desktop sidebar */}
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 flex-col border-r border-line bg-surface px-4 py-5 lg:flex">
        <Link href="/app" className="px-2" aria-label="WellFed home"><Wordmark size={28} /></Link>
        <nav className="mt-8 grid gap-1" aria-label="Main">
          {tabs.map((t) => {
            const on = isActive(path, t.href);
            return (
              <Link key={t.href} href={t.href} aria-current={on ? "page" : undefined}
                className={`flex h-10 items-center gap-3 rounded-xl px-3 text-[15px] font-medium transition ${on ? "bg-accent-soft text-accent-ink" : "text-ink-2 hover:bg-sunken"}`}>
                <t.icon className="size-[18px]" strokeWidth={on ? 2.2 : 1.8} aria-hidden />
                <span className="flex-1">{t.label}</span>
                {badge(t)}
              </Link>
            );
          })}
        </nav>
        {p && (
          <Link href="/app/me" className={`mt-auto flex items-center gap-3 rounded-xl p-2 transition hover:bg-sunken ${isActive(path, "/app/me") ? "bg-sunken" : ""}`}>
            <EmojiAvatar emoji={p.avatar} size={36} />
            <span className="min-w-0">
              <span className="block truncate text-sm font-semibold">{p.full_name}</span>
              <span className="block text-xs text-muted">{p.role === "student" ? "Student" : "Parent"} · Settings</span>
            </span>
          </Link>
        )}
      </aside>

      {/* Mobile top bar */}
      <header className="sticky top-0 z-30 flex items-center justify-between bg-canvas/85 px-5 pb-2 pt-[max(0.75rem,env(safe-area-inset-top))] backdrop-blur-md lg:hidden">
        <Link href="/app" aria-label="WellFed home"><Wordmark size={26} /></Link>
        {p && (
          <Link href="/app/me" aria-label="Your profile and settings" className="rounded-full ring-offset-2 ring-offset-canvas transition active:scale-95">
            <EmojiAvatar emoji={p.avatar} size={34} />
          </Link>
        )}
      </header>

      <main className="lg:pl-64">
        <div className="mx-auto w-full max-w-lg px-4 pb-32 pt-2 lg:max-w-4xl lg:px-10 lg:pb-16 lg:pt-10">
          {me ? children : <Loading />}
        </div>
      </main>

      {/* Mobile tab bar */}
      {tabs.length > 0 && (
        <nav className="pb-safe fixed inset-x-0 bottom-0 z-40 border-t border-line bg-surface/95 backdrop-blur-md lg:hidden" aria-label="Main">
          <div className="mx-auto flex max-w-lg items-end justify-around px-2 pt-1.5">
            {tabs.map((t) => {
              const on = isActive(path, t.href);
              if (t.center) {
                return (
                  <Link key={t.href} href={t.href} aria-current={on ? "page" : undefined} aria-label={t.label}
                    className="-mt-6 flex flex-1 flex-col items-center gap-1 text-[11px] font-medium text-muted">
                    <span className={`grid size-14 place-items-center rounded-full bg-accent text-white shadow-[0_8px_20px_rgba(59,59,245,0.35)] ring-4 ring-surface transition active:scale-95 ${on ? "bg-accent-hover" : ""}`}>
                      <t.icon className="size-6" strokeWidth={2} aria-hidden />
                    </span>
                    <span className={on ? "text-accent-ink" : ""}>Scan</span>
                  </Link>
                );
              }
              return (
                <Link key={t.href} href={t.href} aria-current={on ? "page" : undefined}
                  className={`relative flex flex-1 flex-col items-center gap-1 py-1.5 text-[11px] font-medium transition active:scale-95 ${on ? "text-accent" : "text-muted"}`}>
                  <t.icon className="size-[22px]" strokeWidth={on ? 2.2 : 1.7} aria-hidden />
                  {t.label === "Send money" ? "Send" : t.label}
                  {pending > 0 && t.href === "/app/requests" && (
                    <span className="num absolute right-[calc(50%-20px)] top-0 grid h-4 min-w-4 place-items-center rounded-full bg-bad px-1 text-[10px] font-semibold text-white">{pending}</span>
                  )}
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
      <div className="skeleton h-8 w-48" /><div className="skeleton h-44" /><div className="skeleton h-24" /><div className="skeleton h-56" />
    </div>
  );
}

export default function Shell({ children }: { children: ReactNode }) {
  return <AppProvider><Frame>{children}</Frame></AppProvider>;
}
