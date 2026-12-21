import { Suspense } from "react";
import Link from "next/link";
import { Wordmark } from "@/components/brand";
import AuthForm from "./auth-form";

export const metadata = { title: "Sign in" };

export default function LoginPage() {
  return (
    <div className="grid min-h-dvh lg:grid-cols-2">
      <aside className="relative hidden overflow-hidden bg-leaf p-12 text-white lg:flex lg:flex-col lg:justify-between">
        <Link href="/" className="w-fit rounded-2xl bg-white/95 px-3 py-2"><Wordmark size={30} /></Link>
        <div>
          <p className="font-display text-5xl font-extrabold leading-[1.05]">Mess bad?<br />Money low?<br /><span className="text-turmeric">Mom worried?</span></p>
          <p className="mt-5 max-w-md text-white/80">WellFed handles all three. Your parents fund a food allowance, you eat well on Swiggy, and they get a weekly check-in instead of ten calls a day.</p>
        </div>
        <div className="flex gap-3 text-3xl" aria-hidden><span className="animate-float">🍛</span><span className="animate-float [animation-delay:.6s]">🥗</span><span className="animate-float [animation-delay:1.2s]">💚</span></div>
        <div aria-hidden className="absolute -right-24 -top-24 size-80 rounded-full bg-mint/20" />
      </aside>
      <main className="flex flex-col items-center justify-center px-5 py-10">
        <Link href="/" className="mb-8 lg:hidden"><Wordmark size={32} /></Link>
        <Suspense fallback={<div className="skeleton h-96 w-full max-w-sm" />}>
          <AuthForm />
        </Suspense>
      </main>
    </div>
  );
}
