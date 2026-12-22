"use client";

import { createContext, use, useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { usePathname, useRouter } from "next/navigation";
import { CircleAlert, CircleCheck, Sparkles } from "lucide-react";
import { api } from "@/components/ui";
import { browserSupabase } from "@/lib/supabase/client";
import type { Me } from "@/lib/types";

type Toast = { id: number; text: string; kind: "ok" | "err" | "party" };
type Ctx = { me: Me | null; live: boolean; refresh: () => Promise<void>; toast: (text: string, kind?: Toast["kind"]) => void; familyIndex: number; setFamilyIndex: (i: number) => void };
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

  // Signed out here or in another tab: leave the app.
  useEffect(() => {
    const { data } = browserSupabase().auth.onAuthStateChange((event) => {
      if (event === "SIGNED_OUT") router.replace("/login?mode=signin");
    });
    return () => data.subscription.unsubscribe();
  }, [router]);

  // Latest refresh for the realtime handler, without re-subscribing on every route change.
  const refreshRef = useRef(refresh);
  useEffect(() => { refreshRef.current = refresh; }, [refresh]);
  const [live, setLive] = useState(false);
  const uid = me?.profile?.id;

  useEffect(() => {
    const first = setTimeout(refresh, 0);
    const back = () => document.visibilityState === "visible" && refresh();
    document.addEventListener("visibilitychange", back);
    return () => { clearTimeout(first); document.removeEventListener("visibilitychange", back); };
  }, [refresh]);

  // Live updates: the database pings `user:<id>` whenever this user's family
  // data changes (see 0006_realtime.sql). A burst of pings becomes one reload.
  useEffect(() => {
    if (!uid) return;
    const sb = browserSupabase();
    let timer: ReturnType<typeof setTimeout> | undefined;
    const reload = () => { clearTimeout(timer); timer = setTimeout(() => refreshRef.current(), 250); };
    let channel: ReturnType<typeof sb.channel> | null = null;
    let gone = false;
    (async () => {
      await sb.realtime.setAuth();
      if (gone) return;
      channel = sb.channel(`user:${uid}`, { config: { private: true } })
        .on("broadcast", { event: "changed" }, reload)
        .subscribe((status) => {
          setLive(status === "SUBSCRIBED");
          if (status === "SUBSCRIBED") reload(); // catch anything missed while connecting
        });
    })();
    // Fallback if the live connection drops.
    const poll = setInterval(() => { if (channel?.state !== "joined" && document.visibilityState === "visible") refreshRef.current(); }, 20000);
    return () => { gone = true; clearTimeout(timer); clearInterval(poll); setLive(false); if (channel) sb.removeChannel(channel); };
  }, [uid]);

  const toast = useCallback((text: string, kind: Toast["kind"] = "ok") => {
    const id = Date.now() + Math.random();
    setToasts((t) => [...t, { id, text, kind }]);
    setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), kind === "party" ? 5000 : 3500);
  }, []);

  return (
    <AppCtx value={{ me, live, refresh, toast, familyIndex, setFamilyIndex }}>
      {children}
      <div className="pointer-events-none fixed inset-x-0 top-3 z-[60] mx-auto grid max-w-sm justify-items-center gap-2 px-4 lg:top-5" aria-live="polite">
        {toasts.map((t) => (
          <div key={t.id} className={`animate-pop pointer-events-auto relative flex items-center gap-2.5 rounded-2xl border-2 border-ink py-2.5 pl-3 pr-4 text-sm font-bold text-ink shadow-[3px_3px_0_var(--color-ink)] ${t.kind === "err" ? "bg-pink" : t.kind === "party" ? "bg-sun" : "bg-lime"}`}>
            {t.kind === "err" ? <CircleAlert className="size-[18px] shrink-0" strokeWidth={2.5} />
              : t.kind === "party" ? <Sparkles className="size-[18px] shrink-0" strokeWidth={2.5} />
              : <CircleCheck className="size-[18px] shrink-0" strokeWidth={2.5} />}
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
  const colors = ["#7b61ff", "#c6f24e", "#ff9ccc", "#8fd3ff", "#111111"];
  return (
    <span aria-hidden className="pointer-events-none absolute left-1/2 top-1/2">
      {Array.from({ length: 14 }).map((_, i) => {
        const a = (i / 14) * Math.PI * 2;
        return (
          <span key={i} className="absolute size-2 rounded-full"
            style={{ background: colors[i % colors.length], ["--dx" as string]: `${Math.cos(a) * 110}px`, ["--dy" as string]: `${Math.sin(a) * 46}px`, animation: `burst 1.1s ${i * 0.02}s cubic-bezier(.2,.7,.2,1) both` }} />
        );
      })}
    </span>
  );
}
