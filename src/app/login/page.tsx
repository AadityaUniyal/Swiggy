import { Suspense } from "react";
import Image from "next/image";
import Link from "next/link";
import { Lock } from "lucide-react";
import { Wordmark } from "@/components/brand";
import { ART, dishArt } from "@/lib/food-art";
import AuthForm from "./auth-form";
import { DemoButtons } from "@/components/demo";

export const metadata = { title: "Sign in" };

const art = (src: string, size: number, className: string, delay = 0) => (
  <Image src={src} alt="" width={size} height={size} aria-hidden className={`pointer-events-none absolute select-none animate-float ${className}`} style={{ animationDelay: `${delay}s` }} />
);

// Static preview of two app cards, shown beside the form on large screens.
function Preview() {
  return (
    <div className="relative mx-auto w-full max-w-sm" aria-hidden>
      <div className="relative z-10 -rotate-2 rounded-[22px] border-2 border-ink bg-lime p-5 shadow-[5px_5px_0_var(--color-ink)]">
        <Image src={ART.money} alt="" width={56} height={56} className="absolute -right-3 -top-4 rotate-12" />
        <div className="text-[13px] font-bold">Safe to spend today</div>
        <div className="num mt-1 font-display text-6xl font-extrabold tracking-tight">₹386</div>
        <div className="mt-1 text-[13px] font-semibold">₹4,250 left · 11 days to go</div>
        <div className="sticker mt-3 bg-white">On track to last the month</div>
      </div>
      <div className="relative -mt-2 ml-10 rotate-1 rounded-[22px] border-2 border-ink bg-pink-soft p-4 shadow-[5px_5px_0_var(--color-ink)]">
        <div className="eyebrow text-ink">Weekly check-in</div>
        <div className="mt-3 rounded-xl border-[1.5px] border-ink bg-lime px-3 py-2">
          <div className="font-display text-xl font-extrabold">On track</div>
          <div className="text-[11px] font-semibold text-ink/70">Money should last the month</div>
        </div>
        <div className="mt-2 flex items-center gap-1.5 rounded-xl border-[1.5px] border-ink bg-white px-3 py-1.5 text-xs font-bold">
          <Image src={ART.fire} alt="" width={16} height={16} />9 healthy meals last week
        </div>
        <div className="mt-2 flex items-center gap-1.5 text-[11px] font-semibold text-muted"><Lock className="size-3.5" aria-hidden />Only what you choose to share</div>
      </div>
    </div>
  );
}

export default function LoginPage() {
  return (
    <div className="grid min-h-dvh bg-canvas lg:grid-cols-[1.05fr_1fr]">
      <aside className="relative hidden flex-col justify-between overflow-hidden border-r-2 border-ink bg-sun-soft p-12 lg:flex">
        {art(ART.thali, 88, "right-10 top-10 rotate-12")}
        {art(dishArt("momos"), 64, "bottom-24 right-16", 1.4)}
        {art(dishArt("pizza"), 56, "bottom-10 left-1/2", 2.4)}
        <Link href="/" className="relative z-10 w-fit" aria-label="WellFed home"><Wordmark size={32} /></Link>
        <div className="grid gap-12">
          <div>
            <h1 className="max-w-md font-display text-[3.5rem] font-extrabold leading-[0.98] tracking-tight">Food money that lasts the month.</h1>
            <p className="mt-4 max-w-md text-[17px] text-ink-2">Parents fund a monthly allowance. You eat well on Swiggy. They get a calm weekly check-in instead of nightly calls.</p>
          </div>
          <Preview />
        </div>
        <p className="text-[13px] font-semibold text-muted">Made in Dehradun for hostel students</p>
      </aside>
      <main className="relative flex flex-col items-center justify-center overflow-hidden px-5 py-10 sm:px-8">
        {art(ART.mess, 56, "-right-2 top-24 lg:hidden", 0.6)}
        {art(dishArt("momos"), 44, "-left-1 bottom-16 lg:hidden", 1.8)}
        <Link href="/" className="mb-8 lg:hidden" aria-label="WellFed home"><Wordmark size={32} /></Link>
        <Suspense fallback={<div className="skeleton h-96 w-full max-w-sm" />}>
          <AuthForm />
        </Suspense>
        <DemoButtons compact className="relative z-10 mt-6 w-full max-w-sm" />
      </main>
    </div>
  );
}
