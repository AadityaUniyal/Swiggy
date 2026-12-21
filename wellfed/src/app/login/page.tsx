import { Suspense } from "react";
import Link from "next/link";
import { CircleCheck, Flame, Lock } from "lucide-react";
import { Wordmark } from "@/components/brand";
import AuthForm from "./auth-form";

export const metadata = { title: "Sign in" };

// Static preview of two app cards, shown beside the form on large screens.
function Preview() {
  return (
    <div className="relative mx-auto w-full max-w-sm" aria-hidden>
      <div className="card animate-float relative z-10 p-5">
        <div className="text-[13px] text-muted">Safe to spend today</div>
        <div className="num mt-1 font-display text-5xl font-semibold tracking-tight">₹386</div>
        <div className="mt-1 text-[13px] text-muted">₹4,250 left · 11 days to go</div>
        <div className="mt-4 h-1.5 overflow-hidden rounded-full bg-sunken"><div className="h-full w-[58%] rounded-full bg-accent" /></div>
        <div className="mt-3 flex items-center gap-1.5 text-[13px] font-medium text-ok"><CircleCheck className="size-4" />On track to last the month</div>
      </div>
      <div className="card relative -mt-3 ml-10 p-4 [animation-delay:1.2s] animate-float">
        <div className="eyebrow">Weekly check-in</div>
        <div className="mt-3 grid grid-cols-3 divide-x divide-line text-center">
          <div><div className="num font-display text-xl font-semibold">12</div><div className="text-xs text-muted">meals</div></div>
          <div><div className="num font-display text-xl font-semibold text-ok">75%</div><div className="text-xs text-muted">healthy</div></div>
          <div><div className="flex justify-center pt-1 text-subtle"><Lock className="size-4" /></div><div className="mt-0.5 text-xs text-muted">private</div></div>
        </div>
        <div className="mt-3 flex items-center gap-1.5 rounded-lg bg-sunken px-3 py-2 text-xs text-ink-2"><Flame className="size-3.5 text-warn" />4 healthy meals in a row</div>
      </div>
    </div>
  );
}

export default function LoginPage() {
  return (
    <div className="grid min-h-dvh bg-surface lg:grid-cols-[1.05fr_1fr]">
      <aside className="relative hidden flex-col justify-between overflow-hidden bg-canvas p-12 lg:flex">
        <Link href="/" className="w-fit" aria-label="WellFed home"><Wordmark size={30} /></Link>
        <div className="grid gap-12">
          <div>
            <h1 className="max-w-md font-display text-5xl font-semibold leading-[1.05] tracking-tight">Food money that lasts the month.</h1>
            <p className="mt-4 max-w-md text-[17px] text-muted">Parents fund a monthly allowance. You eat well on Swiggy. They get a calm weekly check-in instead of nightly calls.</p>
          </div>
          <Preview />
        </div>
        <p className="text-[13px] text-subtle">Made in Dehradun for hostel students</p>
      </aside>
      <main className="flex flex-col items-center justify-center px-5 py-10 sm:px-8">
        <Link href="/" className="mb-10 lg:hidden" aria-label="WellFed home"><Wordmark size={30} /></Link>
        <Suspense fallback={<div className="skeleton h-96 w-full max-w-sm" />}>
          <AuthForm />
        </Suspense>
      </main>
    </div>
  );
}
