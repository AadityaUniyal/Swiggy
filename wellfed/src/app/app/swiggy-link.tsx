"use client";

import { useCallback, useEffect, useState } from "react";
import { MapPin, Unplug, Zap } from "lucide-react";
import { Spinner, api } from "@/components/ui";
import { useApp } from "./app-context";
import { clearPicks } from "./picks";

type Status = { available: boolean; connected: boolean; address: string | null };

const RESULT: Record<string, [string, "ok" | "err"]> = {
  connected: ["Swiggy connected · picks are live now", "ok"],
  cancelled: ["Swiggy sign-in cancelled", "err"],
  error: ["Couldn't connect Swiggy. Try again.", "err"],
  unavailable: ["Live Swiggy turns on once Swiggy approves this web address", "err"],
};

// Connect the student's own Swiggy account (sign-in happens on Swiggy's page).
// `compact` is the one-line strip above Order's picks.
export function SwiggyLink({ next = "/app/order", compact, onChange }: { next?: string; compact?: boolean; onChange?: () => void }) {
  const { toast } = useApp();
  const [st, setSt] = useState<Status | null>(null);
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    try { setSt(await api<Status>("/api/swiggy/status")); } catch { setSt(null); }
  }, []);

  useEffect(() => {
    const t = setTimeout(() => {
      load();
      // Coming back from Swiggy: say how it went, then clean the URL.
      const url = new URL(window.location.href);
      const r = RESULT[url.searchParams.get("swiggy") ?? ""];
      if (r) {
        toast(r[0], r[1]);
        url.searchParams.delete("swiggy");
        window.history.replaceState(null, "", url.pathname + url.search);
      }
    }, 0);
    return () => clearTimeout(t);
  }, [load, toast]);

  async function disconnect() {
    setBusy(true);
    try { await api("/api/swiggy/disconnect", {}); clearPicks(); toast("Swiggy disconnected"); await load(); onChange?.(); } catch (e) { toast((e as Error).message, "err"); }
    setBusy(false);
  }

  if (!st) return null;
  const href = `/api/swiggy/connect?next=${encodeURIComponent(next)}`;

  if (!st.available) {
    return compact ? null : (
      <div className="card grid gap-1 p-4">
        <div className="font-display text-base font-bold">Live Swiggy search</div>
        <p className="text-[13px] text-muted">Picks here come from WellFed&apos;s demo menu. Real dishes from your Swiggy account turn on once Swiggy approves this web address for sign-in.</p>
      </div>
    );
  }

  if (st.connected) {
    return (
      <div className={`flex min-w-0 items-center gap-2.5 rounded-2xl border-2 border-ink bg-sun-soft ${compact ? "px-3 py-2" : "p-4"}`}>
        <span className="grid size-8 shrink-0 place-items-center rounded-full border-2 border-ink bg-sun"><Zap className="size-4" strokeWidth={2.6} aria-hidden /></span>
        <div className="min-w-0 flex-1">
          <div className="text-sm font-bold">Live from your Swiggy</div>
          <div className="flex min-w-0 items-center gap-1 text-xs text-muted"><MapPin className="size-3 shrink-0" aria-hidden /><span className="truncate">{st.address ? `Delivering to ${st.address}` : "Your default Swiggy address"}</span></div>
        </div>
        <button className="btn-ghost btn-sm shrink-0" onClick={disconnect} disabled={busy} aria-label="Disconnect Swiggy">
          {busy ? <Spinner /> : <><Unplug className="size-3.5" aria-hidden />{!compact && <span className="hidden sm:inline">Disconnect</span>}</>}
        </button>
      </div>
    );
  }

  return (
    <div className={`card flex min-w-0 items-center gap-3 ${compact ? "p-3" : "p-4"}`}>
      <span className="grid size-10 shrink-0 place-items-center rounded-full border-2 border-ink bg-sun"><Zap className="size-5" strokeWidth={2.6} aria-hidden /></span>
      <div className="min-w-0 flex-1">
        <div className="text-sm font-bold">See real dishes near you</div>
        <p className="text-xs text-muted">Sign in to Swiggy on Swiggy&apos;s page. Orders stay in test mode.</p>
      </div>
      {/* A full page load: the server redirects to Swiggy's sign-in. */}
      <a href={href} className="btn btn-sm shrink-0">Connect Swiggy</a>
    </div>
  );
}
