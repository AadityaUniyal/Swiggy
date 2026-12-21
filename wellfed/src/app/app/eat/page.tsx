"use client";

import { useState } from "react";
import { Empty } from "@/components/ui";
import { useApp } from "../app-context";
import MessCheck from "./mess-check";
import OrderFood, { MOODS } from "./order-food";

export default function EatPage() {
  const { me } = useApp();
  const [tab, setTab] = useState<"mess" | "order">("mess");
  const [mood, setMood] = useState<string | undefined>();
  if (me?.profile?.role !== "student") return <Empty emoji="🍛" title="For students" body="Meal planning lives in the student app." />;
  if (!me.family) return null;

  return (
    <div className="grid gap-5 pt-2">
      <div>
        <h1 className="font-display text-3xl font-extrabold tracking-tight">Eat well tonight</h1>
        <p className="text-sm text-muted">Mess first (it&apos;s already paid for), Swiggy when it isn&apos;t worth it.</p>
      </div>
      <div className="grid grid-cols-2 rounded-2xl bg-white p-1 ring-1 ring-line" role="tablist">
        {([["mess", "🍛 Check the mess"], ["order", "🛵 Order food"]] as const).map(([k, label]) => (
          <button key={k} role="tab" aria-selected={tab === k} onClick={() => setTab(k)}
            className={`rounded-xl py-2.5 text-sm font-semibold transition ${tab === k ? "bg-ink text-white" : "text-muted"}`}>{label}</button>
        ))}
      </div>
      {tab === "mess"
        ? <MessCheck onSkip={() => { setMood(MOODS[0].text); setTab("order"); }} />
        : <OrderFood key={mood} profile={me.profile} family={me.family} initialMood={mood} />}
    </div>
  );
}
