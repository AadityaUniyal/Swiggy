"use client";

import { Suspense } from "react";
import { useSearchParams } from "next/navigation";
import { GraduationCap } from "lucide-react";
import { Empty, PageHeader } from "@/components/ui";
import { useApp } from "../app-context";
import OrderFood, { MOODS } from "./order-food";

export default function OrderPage() {
  return <Suspense><Order /></Suspense>;
}

function Order() {
  const { me } = useApp();
  const moodKey = useSearchParams().get("mood");
  const mood = MOODS.find((m) => m.key === moodKey);
  if (me?.profile?.role !== "student") return <Empty icon={GraduationCap} title="For students" body="Ordering lives in the student app." />;
  if (!me.family) return null;
  return (
    <div className="grid grid-cols-1 gap-5">
      <PageHeader title="Hungry?" sub="Picks from Swiggy Food and Instamart that fit your budget and your body." />
      <OrderFood key={mood?.key} profile={me.profile} family={me.family} initialMood={mood} />
    </div>
  );
}
