import Link from "next/link";
import type { ReactNode } from "react";
import { EmojiAvatar, LogoMark, Wordmark } from "@/components/brand";
import { Phone, Reveal, Story } from "@/components/landing";

/* ---------- mini phone screens used in the story ---------- */

function Screen({ children, dark }: { children: ReactNode; dark?: boolean }) {
  return <div className={`flex h-full flex-col gap-3 px-4 pb-4 pt-12 ${dark ? "bg-ink text-white" : ""}`}>{children}</div>;
}
const Bubble = ({ children, me }: { children: ReactNode; me?: boolean }) => (
  <div className={`max-w-[80%] rounded-2xl px-3 py-2 text-sm ${me ? "self-end bg-leaf text-white" : "self-start bg-white ring-1 ring-line"}`}>{children}</div>
);

const screens = {
  mess: (
    <Screen>
      <div className="text-xs font-semibold text-muted">Hostel mess · Dinner</div>
      <div className="rounded-2xl bg-ink p-4 font-mono text-sm text-white/90">
        <div className="text-turmeric">TUESDAY</div>dal (thin)<br />aloo sabzi<br />rice · roti<br /><span className="text-white/40">salad: finished</span>
      </div>
      <div className="mt-auto text-center text-6xl">😩</div>
      <p className="text-center text-sm text-muted">Already paid for. Skipped anyway.</p>
    </Screen>
  ),
  cart: (
    <Screen>
      <div className="text-xs font-semibold text-muted">Late night cart</div>
      {[["Loaded fries", 179], ["Chicken burger combo", 189], ["Cold coffee", 89]].map(([n, p]) => (
        <div key={n} className="flex justify-between rounded-2xl bg-white p-3 text-sm ring-1 ring-line"><span>{n}</span><b>₹{p}</b></div>
      ))}
      <div className="mt-auto rounded-2xl bg-berry p-4 text-white"><div className="text-xs opacity-80">Total</div><div className="font-display text-3xl font-extrabold">₹457</div></div>
    </Screen>
  ),
  broke: (
    <Screen dark>
      <div className="text-xs text-white/60">UPI balance</div>
      <div className="font-display text-6xl font-extrabold text-berry">₹62</div>
      <div className="text-sm text-white/70">20th of the month · 10 days to go</div>
      <div className="mt-auto grid gap-2">
        {["Maggi", "Maggi", "Maggi?"].map((m, i) => <div key={i} className="rounded-2xl bg-white/10 p-3 text-sm">🍜 {m}</div>)}
      </div>
    </Screen>
  ),
  mom: (
    <Screen>
      <div className="flex items-center gap-2"><EmojiAvatar emoji="👩" role="parent" size={32} /><b className="text-sm">Mom</b></div>
      <Bubble>Khana khaya? 🍛</Bubble>
      <Bubble>Beta??</Bubble>
      <Bubble>Call me when free</Bubble>
      <Bubble me>haan kha liya 👍</Bubble>
      <p className="mt-auto text-center text-xs text-muted">Missed calls: 3</p>
    </Screen>
  ),
  check: (
    <Screen>
      <div className="text-xs font-semibold text-muted">WellFed · Mess check</div>
      <div className="flex items-center gap-3 rounded-3xl bg-white p-4 ring-1 ring-line">
        <div className="grid size-16 shrink-0 place-items-center rounded-full border-[6px] border-turmeric font-display text-xl font-extrabold">5</div>
        <p className="text-sm">Okay base, light on protein. Eat mess and add something small.</p>
      </div>
      <div className="rounded-2xl bg-turmeric p-4"><b>Mess + add-on 👍</b><div className="text-sm">+ Idli sambar · ₹124</div></div>
      <div className="mt-auto rounded-2xl bg-leaf p-3 text-center text-sm font-semibold text-white">I&apos;m eating mess · log it (₹0)</div>
    </Screen>
  ),
  safe: (
    <Screen>
      <div className="rounded-[1.6rem] bg-ink p-4 text-white">
        <div className="text-xs text-white/60">Safe to spend today</div>
        <div className="font-display text-5xl font-extrabold text-turmeric">₹386</div>
        <div className="text-xs text-white/70">₹4,250 left · 11 days to go</div>
        <div className="mt-3 rounded-xl bg-white/10 px-3 py-2 text-xs">✅ At ₹210/day you&apos;ll make it to month end.</div>
      </div>
      <div className="grid grid-cols-2 gap-2 text-center text-xs">
        <div className="rounded-2xl bg-leaf-soft p-3"><b className="font-display text-xl">9</b><br />meals</div>
        <div className="rounded-2xl bg-turmeric-soft p-3"><b className="font-display text-xl">78%</b><br />healthy</div>
      </div>
      <div className="rounded-2xl bg-leaf p-4 text-white"><div className="text-[11px] uppercase tracking-wider text-white/70">Tonight&apos;s call</div><b>Mess or Swiggy? Snap the menu.</b></div>
    </Screen>
  ),
  streak: (
    <Screen>
      <div className="grid place-items-center gap-2 pt-6 text-center">
        <div className="text-6xl">🔥</div>
        <div className="font-display text-2xl font-extrabold">5 healthy in a row</div>
        <div className="flex w-full gap-1">{[0, 1, 2, 3, 4].map((i) => <span key={i} className="h-2 flex-1 rounded-full bg-leaf" />)}</div>
      </div>
      <div className="mt-4 rounded-2xl bg-turmeric p-4 text-center"><b>+₹100 bonus from Mom 🏆</b><div className="text-sm">“Proud of you beta”</div></div>
    </Screen>
  ),
  parent: (
    <Screen>
      <div className="overflow-hidden rounded-3xl bg-white ring-1 ring-line">
        <div className="flex items-center gap-2 bg-leaf p-3 text-white"><EmojiAvatar emoji="🦊" role="student" size={34} /><b>Aarav&apos;s week</b></div>
        <div className="grid grid-cols-3 gap-1.5 p-2 text-center text-[11px]">
          <div className="rounded-xl bg-leaf-soft p-2"><b className="font-display text-lg">12</b><br />meals</div>
          <div className="rounded-xl bg-turmeric-soft p-2"><b className="font-display text-lg">75%</b><br />healthy</div>
          <div className="rounded-xl bg-sky-soft p-2"><b className="font-display text-lg">🔒</b><br />private</div>
        </div>
        <p className="px-3 pb-3 text-xs leading-relaxed">Aarav ate regularly this week, mostly at the mess, and kept a healthy streak going. Nothing to worry about.</p>
      </div>
      <p className="mt-auto text-center text-xs text-muted">No dishes. No restaurants. No location.</p>
    </Screen>
  ),
};

const beats = [
  { time: "8:40 PM · Tuesday", title: "Watery dal. Again.", body: "The mess is prepaid, but tonight it isn't worth eating. So you skip it, and pay for dinner twice.", screen: screens.mess, tone: "problem" as const },
  { time: "9:15 PM", title: "One late-night cart at a time.", body: "No single order feels expensive. Together they quietly eat the whole month's money.", screen: screens.cart, tone: "problem" as const },
  { time: "The 20th", title: "₹62 and ten days to go.", body: "Food is the first budget to overshoot, and the first meal to get skipped when it does.", screen: screens.broke, tone: "problem" as const },
  { time: "Every evening", title: "“Khana khaya?”", body: "Parents pay for the food but can't see if you're eating. So they call. And call. You say yes either way.", screen: screens.mom, tone: "problem" as const },
  { time: "With WellFed", title: "Snap the mess menu. Get a straight answer.", body: "AI reads the board and tells you: eat it, eat it with a cheap protein add-on, or skip and order something decent.", screen: screens.check, tone: "fix" as const },
  { time: "Every day", title: "Know exactly what you can spend today.", body: "Your parent funds a monthly food allowance. WellFed turns it into a daily safe-to-spend and warns you before the 20th hits.", screen: screens.safe, tone: "fix" as const },
  { time: "5 in a row", title: "Healthy streaks that actually pay.", body: "Parents can set a small bonus for every 5 healthy meals. Good mess meals count too. Encouragement, not lectures.", screen: screens.streak, tone: "fix" as const },
  { time: "Sundays", title: "Parents get peace of mind, not your order history.", body: "A weekly check-in with the numbers you choose to share. They stop worrying; you stop getting calls.", screen: screens.parent, tone: "fix" as const },
];

const features = [
  { e: "📸", t: "Mess check", d: "Photo or text. AI scores tonight's mess and tells you if it's worth it." },
  { e: "🧠", t: "Mood-based ordering", d: "“Gym day”, “feeling sick”, “exam night”. Suggestions from Swiggy, inside your budget." },
  { e: "👛", t: "Safe to spend", d: "Your allowance as a daily number, with a forecast so you never hit zero on the 20th." },
  { e: "🔥", t: "Healthy streaks", d: "Healthy mess meals and orders build a streak. Parents can reward it automatically." },
  { e: "📨", t: "Ask for a top-up", d: "Exam week? Send a request with a reason. Parents approve in one tap." },
  { e: "🔒", t: "You control sharing", d: "Parents see meals, healthy % and money left, only if you allow. Never what you ate." },
];

export default function Landing() {
  return (
    <div className="overflow-x-clip">
      <header className="sticky top-0 z-40 border-b border-line/60 bg-cream/80 backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-5 py-3">
          <Link href="/" aria-label="WellFed home"><Wordmark size={32} /></Link>
          <nav className="hidden items-center gap-7 text-sm font-semibold text-muted md:flex">
            <a href="#story" className="hover:text-ink">How it works</a>
            <a href="#features" className="hover:text-ink">Features</a>
            <a href="#privacy" className="hover:text-ink">Privacy</a>
            <a href="#parents" className="hover:text-ink">For parents</a>
          </nav>
          <div className="flex items-center gap-2">
            <Link href="/login?mode=signin" className="hidden rounded-2xl px-4 py-2 text-sm font-semibold sm:block">Sign in</Link>
            <Link href="/login?mode=signup" className="btn px-4 py-2 text-sm">Get started</Link>
          </div>
        </div>
      </header>

      {/* Hero */}
      <section className="relative mx-auto grid max-w-6xl items-center gap-12 px-5 pb-16 pt-12 grid-cols-1 lg:grid-cols-[1.1fr_1fr] lg:pt-20">
        <div aria-hidden className="absolute -left-40 top-10 -z-10 size-[28rem] rounded-full bg-turmeric-soft blur-3xl" />
        <div className="min-w-0 animate-rise">
          <span className="chip max-w-full whitespace-normal bg-white text-leaf-dark ring-1 ring-line">🎒 For hostel students · 🏡 and the parents who feed them</span>
          <h1 className="mt-6 font-display text-[2.6rem] min-[400px]:text-[3.2rem] font-extrabold leading-[0.98] tracking-tight sm:text-7xl">
            Eat well.<br />Spend smart.<br /><span className="text-leaf">Skip the</span>{" "}
            <span className="relative whitespace-nowrap text-leaf">“khana khaya?”<svg aria-hidden viewBox="0 0 300 20" preserveAspectRatio="none" className="absolute -bottom-2 left-0 h-3 w-full"><path d="M3 14 C 80 4, 200 4, 297 12" stroke="var(--color-turmeric)" strokeWidth="6" fill="none" strokeLinecap="round" /></svg></span> calls.
          </h1>
          <p className="mt-7 max-w-xl text-lg text-muted">
            WellFed is a food allowance your parents fund and you spend on Swiggy. It checks tonight&apos;s mess menu, keeps your money lasting till month end,
            and sends home a weekly check-in that never shows what you ate.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link href="/login?mode=signup" className="btn px-6 py-3.5 text-base">I&apos;m a student · start free</Link>
            <Link href="/login?mode=signup" className="btn-ghost px-6 py-3.5 text-base">I&apos;m a parent</Link>
          </div>
          <p className="mt-4 text-xs text-muted">Built on Swiggy MCP tools · Concept for Swiggy Food for Thought 2.0 · payments simulated</p>
        </div>

        <div className="relative animate-rise [animation-delay:.15s]">
          <Phone className="animate-float">{screens.safe}</Phone>
          <div className="absolute -left-2 top-16 hidden rounded-2xl bg-white px-4 py-3 text-sm font-semibold shadow-xl ring-1 ring-line sm:block animate-float [animation-delay:1s]">🔥 5 healthy in a row</div>
          <div className="absolute -right-2 top-1/2 hidden rounded-2xl bg-turmeric px-4 py-3 text-sm font-bold shadow-xl sm:block animate-float [animation-delay:2s]">+₹100 from Mom 🏆</div>
          <div className="absolute bottom-10 -left-4 hidden rounded-2xl bg-ink px-4 py-3 text-sm font-semibold text-white shadow-xl sm:block animate-float [animation-delay:.5s]">Mess 8/10 → eat it ✅</div>
        </div>
      </section>

      {/* Marquee */}
      <div className="overflow-hidden border-y border-line bg-white py-4" aria-hidden>
        <div className="flex w-max animate-marquee gap-10 whitespace-nowrap font-display text-xl font-bold text-muted">
          {[0, 1].flatMap((k) =>
            ["📸 Mess check", "👛 Safe to spend", "🔥 Healthy streaks", "📨 Top-up requests", "🗓️ Sunday check-ins", "🛵 Swiggy Food + Instamart", "🔒 Privacy first"]
              .map((t) => <span key={`${k}-${t}`}>{t}</span>))}
        </div>
      </div>

      {/* Story */}
      <section id="story" className="mx-auto max-w-6xl px-5 pt-20">
        <Reveal>
          <p className="font-semibold text-leaf">The problem nobody solved</p>
          <h2 className="mt-2 max-w-3xl font-display text-4xl font-extrabold tracking-tight sm:text-5xl">Hostel food isn&apos;t one problem. It&apos;s four, every single night.</h2>
        </Reveal>
        <Story beats={beats} />
      </section>

      {/* Features */}
      <section id="features" className="bg-white py-24">
        <div className="mx-auto max-w-6xl px-5">
          <Reveal><h2 className="max-w-2xl font-display text-4xl font-extrabold tracking-tight sm:text-5xl">Everything a hostel stomach needs. Nothing it doesn&apos;t.</h2></Reveal>
          <div className="mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {features.map((f, i) => (
              <Reveal key={f.t} delay={(i % 3) as 0 | 1 | 2}>
                <div className="h-full rounded-3xl border border-line bg-cream p-6 transition hover:-translate-y-1 hover:shadow-lg">
                  <div className="text-4xl">{f.e}</div>
                  <h3 className="mt-4 font-display text-xl font-bold">{f.t}</h3>
                  <p className="mt-2 text-muted">{f.d}</p>
                </div>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* Privacy */}
      <section id="privacy" className="mx-auto max-w-6xl px-5 py-24">
        <Reveal>
          <p className="font-semibold text-leaf">The deal that makes it work</p>
          <h2 className="mt-2 max-w-3xl font-display text-4xl font-extrabold tracking-tight sm:text-5xl">Parents get reassurance. Students keep their privacy.</h2>
        </Reveal>
        <div className="mt-12 grid gap-4 md:grid-cols-2">
          <Reveal>
            <div className="h-full rounded-3xl bg-leaf p-8 text-white">
              <div className="text-sm font-semibold text-white/70">Parents can see (if you allow)</div>
              <ul className="mt-5 grid gap-4 font-display text-2xl font-bold">
                <li>✓ How many meals you ate</li><li>✓ What % were healthy</li><li>✓ How much money is left</li><li>✓ Your top-up requests</li>
              </ul>
            </div>
          </Reveal>
          <Reveal delay={1}>
            <div className="h-full rounded-3xl bg-ink p-8 text-white">
              <div className="text-sm font-semibold text-white/70">Parents never see</div>
              <ul className="mt-5 grid gap-4 font-display text-2xl font-bold text-white/90">
                <li>✕ What you ordered</li><li>✕ Which restaurant</li><li>✕ Your location</li><li>✕ When exactly you ate</li>
              </ul>
            </div>
          </Reveal>
        </div>
        <Reveal><p className="mt-6 text-sm text-muted">Enforced in the database, not just hidden in the app: the parent&apos;s view is built from totals only.</p></Reveal>
      </section>

      {/* Parents */}
      <section id="parents" className="bg-turmeric-soft py-24">
        <div className="mx-auto grid max-w-6xl items-center gap-12 px-5 lg:grid-cols-2">
          <Reveal>
            <p className="font-semibold text-turmeric-ink">For parents</p>
            <h2 className="mt-2 font-display text-4xl font-extrabold tracking-tight sm:text-5xl">Send food money that stays food money.</h2>
            <ul className="mt-6 grid gap-3 text-lg">
              <li>🗓️ One monthly allowance by UPI, no app download needed to join</li>
              <li>💌 Treats with a note for exam week or birthdays</li>
              <li>🏆 Optional bonus for healthy streaks</li>
              <li>📨 Top-up requests with a reason, approved in one tap</li>
              <li>☀️ A warm Sunday note instead of nightly worry</li>
            </ul>
          </Reveal>
          <Reveal delay={1}><Phone>{screens.parent}</Phone></Reveal>
        </div>
      </section>

      {/* Why Swiggy */}
      <section className="mx-auto max-w-6xl px-5 py-24">
        <Reveal>
          <p className="font-semibold text-leaf">Why this belongs inside Swiggy</p>
          <h2 className="mt-2 max-w-3xl font-display text-4xl font-extrabold tracking-tight sm:text-5xl">A new payer, a monthly wallet, and healthier repeat orders.</h2>
        </Reveal>
        <div className="mt-10 grid gap-4 md:grid-cols-3">
          {([
            ["👨‍👩‍👦", "Parents become customers", "The person who actually pays for a student's food finally has a reason to use Swiggy."],
            ["🔁", "Prepaid monthly wallet", "Allowance is loaded up front and spent on Swiggy Food and Instamart across the month."],
            ["🥗", "Healthier, steadier orders", "Budget-aware, mood-based suggestions nudge students toward meals they reorder, not binge carts."],
          ] as const).map(([e, t, d], i) => (
            <Reveal key={t} delay={i as 0 | 1 | 2}>
              <div className="h-full rounded-3xl border border-line bg-white p-6"><div className="text-3xl">{e}</div><h3 className="mt-3 font-display text-xl font-bold">{t}</h3><p className="mt-2 text-muted">{d}</p></div>
            </Reveal>
          ))}
        </div>
      </section>

      {/* FAQ */}
      <section className="mx-auto max-w-3xl px-5 pb-24">
        <Reveal><h2 className="font-display text-3xl font-extrabold">Questions</h2></Reveal>
        <div className="mt-6 grid gap-3">
          {[
            ["Is the money real?", "Not in this prototype. Payments are simulated and orders go through a stand-in for Swiggy's MCP tools. The live version would use UPI and Swiggy's real servers."],
            ["Can my parent see what I eat?", "No. They see only the numbers you choose to share: meals count, healthy % and money left. Dish names and restaurants are never sent to them."],
            ["What counts as healthy?", "A balanced meal: enough protein and not a deep-fried calorie bomb. Mess meals are judged from the menu you snap or type."],
            ["Does my parent need the app?", "They open your invite link, create an account in a minute and pay by UPI. That's it."],
          ].map(([q, a]) => (
            <details key={q} className="group rounded-2xl border border-line bg-white p-5 open:shadow-sm">
              <summary className="flex cursor-pointer list-none items-center justify-between font-semibold">{q}<span className="text-xl transition group-open:rotate-45">+</span></summary>
              <p className="mt-3 text-muted">{a}</p>
            </details>
          ))}
        </div>
      </section>

      {/* CTA */}
      <section className="px-5 pb-16">
        <div className="relative mx-auto max-w-6xl overflow-hidden rounded-[2.5rem] bg-ink px-8 py-16 text-center text-white">
          <div aria-hidden className="absolute -left-10 -top-10 size-60 rounded-full bg-leaf/50 blur-3xl" />
          <div aria-hidden className="absolute -bottom-10 -right-10 size-60 rounded-full bg-turmeric/40 blur-3xl" />
          <div className="relative">
            <LogoMark size={56} className="mx-auto" />
            <h2 className="mx-auto mt-6 max-w-2xl font-display text-4xl font-extrabold tracking-tight sm:text-5xl">Tonight&apos;s dinner sorted. This month&apos;s money sorted.</h2>
            <Link href="/login?mode=signup" className="btn-warm mt-8 px-8 py-4 text-base">Get started · it&apos;s free</Link>
          </div>
        </div>
      </section>

      <footer className="border-t border-line py-8 text-center text-xs text-muted">
        WellFed · a student concept for Swiggy&apos;s Food for Thought 2.0. Restaurant data is fictional; no real money moves.
      </footer>
    </div>
  );
}
