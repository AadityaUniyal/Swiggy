"use client";

import { createContext, use, useCallback, useEffect, useState, type ReactNode } from "react";
import { usePathname, useRouter } from "next/navigation";
import { CircleAlert, CircleCheck, Sparkles } from "lucide-react";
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
      <div className="pointer-events-none fixed inset-x-0 top-3 z-[60] mx-auto grid max-w-sm justify-items-center gap-2 px-4 lg:top-5" aria-live="polite">
        {toasts.map((t) => (
          <div key={t.id} className="animate-pop pointer-events-auto relative flex items-center gap-2.5 rounded-full bg-ink py-2.5 pl-3 pr-4 text-sm font-medium text-white shadow-[0_10px_30px_rgba(17,17,24,0.25)]">
            {t.kind === "err" ? <CircleAlert className="size-[18px] shrink-0 text-[#ff8a8e]" />
              : t.kind === "party" ? <Sparkles className="size-[18px] shrink-0 text-[#b9b9ff]" />
              : <CircleCheck className="size-[18px] shrink-0 text-[#5fd394]" />}
            {t.text}
            {t.kind === "party" && <Burst />}
          </div>
        ))}
      </div>
    </AppCtx>
  );
}

// Small celebratory burst of dots for streak bonuses.
function Burst() {
  const colors = ["#3b3bf5", "#12a150", "#f5a524", "#e5484d", "#8b8bff"];
  return (
    <span aria-hidden className="pointer-events-none absolute left-1/2 top-1/2">
      {Array.from({ length: 14 }).map((_, i) => {
        const a = (i / 14) * Math.PI * 2;
        return (
          <span key={i} className="absolute size-1.5 rounded-full"
            style={{ background: colors[i % colors.length], ["--dx" as string]: `${Math.cos(a) * 110}px`, ["--dy" as string]: `${Math.sin(a) * 46}px`, animation: `burst 1.1s ${i * 0.02}s cubic-bezier(.2,.7,.2,1) both` }} />
        );
      })}
    </span>
  );
}
