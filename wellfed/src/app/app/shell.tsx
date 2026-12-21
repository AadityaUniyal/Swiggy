"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import { LogoMark } from "@/components/brand";
import { AppProvider, useApp } from "./app-context";

const TABS = {
  student: [
    { href: "/app", label: "Home", icon: "🏠" },
    { href: "/app/eat", label: "Eat", icon: "🍛" },
    { href: "/app/wallet", label: "Wallet", icon: "👛" },
    { href: "/app/family", label: "Family", icon: "💛" },
    { href: "/app/me", label: "Me", icon: "🙂" },
  ],
  parent: [
    { href: "/app", label: "Home", icon: "🏠" },
    { href: "/app/pay", label: "Send", icon: "💸" },
    { href: "/app/requests", label: "Requests", icon: "📨" },
    { href: "/app/me", label: "Me", icon: "🙂" },
  ],
};

function Frame({ children }: { children: ReactNode }) {
  const { me } = useApp();
  const path = usePathname();
  const tabs = me?.profile ? TABS[me.profile.role] : [];
  const pending = me?.profile?.role === "parent" ? (me.families ?? []).flatMap((f) => f.requests).filter((r) => r.status === "pending").length : 0;

  return (
    <div className="mx-auto flex min-h-dvh max-w-lg flex-col">
      <header className="sticky top-0 z-30 flex items-center justify-between bg-cream/85 px-5 py-3 backdrop-blur">
        <Link href="/app" className="flex items-center gap-2 font-display text-xl font-extrabold tracking-tight" aria-label="WellFed home">
          <LogoMark size={28} /><span>Well<span className="text-leaf">Fed</span></span>
        </Link>
        <span className="chip bg-white text-muted ring-1 ring-line">{me?.profile ? (me.profile.role === "student" ? "Student" : "Parent") : "…"}</span>
      </header>
      <main className="flex-1 px-4 pb-28 pt-1">{me ? children : <Loading />}</main>
      {tabs.length > 0 && (
        <nav className="pb-safe fixed inset-x-0 bottom-0 z-40 mx-auto max-w-lg px-3" aria-label="Main">
          <div className="mb-2 flex justify-around rounded-[1.75rem] border border-line bg-white/95 p-1.5 shadow-[0_8px_30px_rgba(23,36,29,0.12)] backdrop-blur">
            {tabs.map((t) => {
              const active = t.href === "/app" ? path === "/app" : path.startsWith(t.href);
              return (
                <Link key={t.href} href={t.href} aria-current={active ? "page" : undefined}
                  className={`relative flex flex-1 flex-col items-center gap-0.5 rounded-2xl py-2 text-[11px] font-semibold transition tap ${active ? "bg-leaf-soft text-leaf-dark" : "text-muted"}`}>
                  <span className={`text-xl transition ${active ? "scale-110" : "grayscale-[60%]"}`}>{t.icon}</span>
                  {t.label}
                  {t.href === "/app/requests" && pending > 0 && (
                    <span className="absolute right-3 top-1 grid size-5 place-items-center rounded-full bg-berry text-[10px] text-white">{pending}</span>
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
      <div className="skeleton h-44" /><div className="skeleton h-28" /><div className="skeleton h-40" />
    </div>
  );
}

export default function Shell({ children }: { children: ReactNode }) {
  return <AppProvider><Frame>{children}</Frame></AppProvider>;
}
