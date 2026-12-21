import Link from "next/link";
import { Avatar, LogoMark } from "@/components/brand";

const steps = [
  { t: "Student invites a parent", d: "One link on WhatsApp. No app download for the parent." },
  { t: "Parent sets a monthly food allowance", d: "Money that can only be spent on food, with an optional bonus for healthy meals." },
  { t: "Student eats well all month", d: "A daily safe-to-spend amount and an AI planner, so money doesn't run out by the 20th." },
  { t: "Parent gets a Sunday check-in", d: "Meals eaten and how healthy, never what was ordered. The student decides what's shared." },
];

export default function Home() {
  return (
    <div className="grid gap-16">
      {/* Hero */}
      <section className="grid items-center gap-10 lg:grid-cols-[1.15fr_1fr]">
        <div>
          <span className="chip bg-turmeric-soft text-turmeric-ink">For hostel students and the parents who feed them</span>
          <h1 className="mt-5 font-display text-5xl font-extrabold leading-[1.05] tracking-tight sm:text-6xl">
            Parents fund it.<br />Students eat well.<br /><span className="text-leaf">Nobody nags.</span>
          </h1>
          <p className="mt-6 max-w-xl text-lg text-muted">
            Every evening, millions of parents ask the same question: <em>“khana khaya?”</em> WellFed turns that worry into a
            monthly food allowance on Swiggy, plus a weekly check-in that respects the student&apos;s privacy.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link href="/start" className="btn">I&apos;m a student · set up WellFed</Link>
            <a href="#how" className="btn-ghost">How it works</a>
          </div>
        </div>

        {/* Product preview: the parent's Sunday check-in */}
        <div className="card relative">
          <div className="flex items-center gap-3">
            <Avatar name="Sunita Sharma" role="parent" size={44} />
            <div>
              <div className="text-sm text-muted">Sunday check-in for</div>
              <div className="font-display text-lg font-bold">Sunita · Aarav&apos;s week</div>
            </div>
          </div>
          <div className="mt-5 grid grid-cols-3 gap-3 text-center">
            <div className="rounded-2xl bg-leaf-soft p-3"><div className="font-display text-3xl font-extrabold text-leaf-dark">19</div><div className="text-xs text-muted">meals eaten</div></div>
            <div className="rounded-2xl bg-turmeric-soft p-3"><div className="font-display text-3xl font-extrabold text-turmeric-ink">63%</div><div className="text-xs text-muted">healthy picks</div></div>
            <div className="rounded-2xl bg-cream p-3"><div className="font-display text-3xl font-extrabold">₹1,840</div><div className="text-xs text-muted">left of ₹6,000</div></div>
          </div>
          <div className="mt-4 rounded-2xl border border-line p-4 text-sm">
            <div className="flex items-center gap-2 font-semibold"><Avatar name="Aarav" role="student" size={26} /> Aarav is on track</div>
            <p className="mt-1 text-muted">₹230 a day keeps him fed until the 31st. No late-night skips this week.</p>
          </div>
          <div className="mt-4 flex gap-2">
            <span className="btn-warm flex-1 text-sm">Top up ₹500</span>
            <span className="btn-ghost flex-1 text-sm">Send a treat 🍰</span>
          </div>
          <p className="mt-3 text-center text-[11px] text-muted">Parents never see what was ordered. Aarav chose to share meals and healthy %.</p>
        </div>
      </section>

      {/* Problem */}
      <section className="grid gap-4 sm:grid-cols-3">
        {[
          { k: "Mess food gets skipped", v: "Students skip the prepaid mess and order outside, paying twice." },
          { k: "Money runs out by the 20th", v: "Food is the biggest line in a student's pocket money, and it's the first to overshoot." },
          { k: "Parents pay but can't help", v: "They send cash and hope. There is no food product built for the person who actually pays." },
        ].map((x) => (
          <div key={x.k} className="card">
            <div className="font-display text-lg font-bold">{x.k}</div>
            <p className="mt-2 text-sm text-muted">{x.v}</p>
          </div>
        ))}
      </section>

      {/* How it works */}
      <section id="how" className="grid gap-6">
        <h2 className="font-display text-3xl font-extrabold">How WellFed works</h2>
        <ol className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {steps.map((s, i) => (
            <li key={s.t} className="card">
              <div className="flex h-9 w-9 items-center justify-center rounded-full bg-leaf font-display font-bold text-white">{i + 1}</div>
              <div className="mt-4 font-semibold">{s.t}</div>
              <p className="mt-1 text-sm text-muted">{s.d}</p>
            </li>
          ))}
        </ol>
      </section>

      {/* Privacy promise */}
      <section className="card flex flex-col items-start gap-6 bg-leaf text-white sm:flex-row sm:items-center">
        <LogoMark size={56} />
        <div className="flex-1">
          <h2 className="font-display text-2xl font-extrabold">The privacy promise</h2>
          <p className="mt-1 text-white/85">
            WellFed is an allowance, not a tracker. Parents see totals the student agreed to share: meals, healthy %, money left.
            Never dishes, never times, never places.
          </p>
        </div>
        <Link href="/start" className="btn-warm">Get started</Link>
      </section>
    </div>
  );
}
