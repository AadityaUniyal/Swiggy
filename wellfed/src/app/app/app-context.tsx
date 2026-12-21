"use client";

import { createContext, use, useCallback, useEffect, useState, type ReactNode } from "react";
import { usePathname, useRouter } from "next/navigation";
import { api } from "@/components/ui";
import type { Me } from "@/lib/types";

type Toast = { id: number; text: string; kind: "ok" | "err" | "party" };
type Ctx = { me: Me | null; refresh: () => Promise<void>; toast: (text: string, kind?: Toast["kind"]) => void; familyIndex: number; setFamilyIndex: (i: number) => void };
const AppCtx = createContext<Ctx | null>(null);

export function useApp() {
  const c = use(AppCtx);
  if (!c) throw new Error("useApp outside AppProvider");
  return c;
}

export function AppProvider({ children }: { children: ReactNode }) {
  const router = useRouter();
  const path = usePathname();
  const [me, setMe] = useState<Me | null>(null);
  const [toasts, setToasts] = useState<Toast[]>([]);
  const [familyIndex, setFamilyIndex] = useState(0);

  const refresh = useCallback(async () => {
    try {
      const data = await api<Me>("/api/me");
      if (!data.profile) return router.replace("/onboarding");
      setMe(data);
    } catch (e) {
      if ((e as { status?: number }).status === 401) router.replace(`/login?next=${encodeURIComponent(path)}`);
    }
  }, [router, path]);

  useEffect(() => {
    const first = setTimeout(refresh, 0);
    const poll = setInterval(() => document.visibilityState === "visible" && refresh(), 8000); // see the other side's updates
    return () => { clearTimeout(first); clearInterval(poll); };
  }, [refresh]);

  const toast = useCallback((text: string, kind: Toast["kind"] = "ok") => {
    const id = Date.now() + Math.random();
    setToasts((t) => [...t, { id, text, kind }]);
    setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), kind === "party" ? 5000 : 3500);
  }, []);

  return (
    <AppCtx value={{ me, refresh, toast, familyIndex, setFamilyIndex }}>
      {children}
      <div className="pointer-events-none fixed inset-x-0 top-3 z-[60] mx-auto grid max-w-md gap-2 px-4" aria-live="polite">
        {toasts.map((t) => (
          <div key={t.id} className={`animate-pop pointer-events-auto relative overflow-hidden rounded-2xl px-4 py-3 text-sm font-semibold shadow-lg ${
            t.kind === "err" ? "bg-berry text-white" : t.kind === "party" ? "bg-turmeric text-ink" : "bg-ink text-white"}`}>
            {t.text}
            {t.kind === "party" && <Confetti />}
          </div>
        ))}
      </div>
    </AppCtx>
  );
}

function Confetti() {
  const bits = ["🎉", "✨", "🥗", "💚", "⭐", "🎊"];
  return (
    <span aria-hidden className="absolute inset-0">
      {bits.map((b, i) => (
        <span key={i} className="absolute -top-2 text-base" style={{ left: `${10 + i * 15}%`, animation: `confetti 1.6s ${i * 0.08}s ease-out both` }}>{b}</span>
      ))}
    </span>
  );
}
