import Link from "next/link";
import type { ComponentType, ReactNode } from "react";
import {
  ArrowRight, BellRing, Bike, CalendarDays, Check, ChevronLeft, Clock, EyeOff, Flame, Gift, HandCoins, House, Inbox, Lock,
  MapPinOff, Plus, ReceiptText, Salad, ScanLine, Send, ShieldCheck, Soup, Sparkles, Store, Sun, Trophy, UserPlus, Users,
  UtensilsCrossed, Wallet, PhoneMissed, type LucideProps,
} from "lucide-react";
import { EmojiAvatar, LogoMark, Wordmark } from "@/components/brand";
import { Phone, Reveal, Story } from "@/components/landing";

type Icon = ComponentType<LucideProps>;
type Tone = "accent" | "ok" | "warn" | "bad" | "neutral";
const TONES: Record<Tone, string> = {
  accent: "bg-accent-soft text-accent",
  ok: "bg-ok-soft text-ok",
  warn: "bg-warn-soft text-warn",
  bad: "bg-bad-soft text-bad",
  neutral: "bg-sunken text-ink-2",
};

function Tile({ icon: I, tone = "accent", size = 40 }: { icon: Icon; tone?: Tone; size?: number }) {
  return (
    <span className={`grid shrink-0 place-items-center rounded-xl ${TONES[tone]}`} style={{ width: size, height: size }}>
      <I size={Math.round(size * 0.48)} strokeWidth={1.9} aria-hidden />
    </span>
  );
}

/* ---------- mini product screens (mirror the in-app UI) ---------- */

function Screen({ children, tabs }: { children: ReactNode; tabs?: "student" | "parent" }) {
  return (
    <div className="relative h-full">
      <div className={`flex h-full flex-col gap-2.5 px-3.5 pt-11 ${tabs ? "pb-20" : "pb-5"}`}>{children}</div>
      {tabs && <MiniTabs kind={tabs} />}
    </div>
  );
}

function MiniTabs({ kind }: { kind: "student" | "parent" }) {
  const items: [Icon, string][] = kind === "student"
    ? [[House, "Home"], [UtensilsCrossed, "Order"], [ScanLine, "Scan"], [Wallet, "Wallet"], [Users, "Family"]]
    : [[House, "Home"], [Send, "Send"], [Inbox, "Requests"]];
  return (
    <div className="absolute inset-x-0 bottom-0 flex items-end justify-around border-t border-line bg-white/95 px-2 pb-5 pt-1.5 text-[9px] font-medium text-subtle" aria-hidden>
      {items.map(([I, label], i) =>
        label === "Scan" ? (
          <span key={label} className="-mt-5 grid size-11 place-items-center rounded-full bg-accent text-white shadow-[0_6px_16px_-4px_rgba(59,59,245,0.6)]"><I size={20} strokeWidth={2} /></span>
        ) : (
          <span key={label} className={`flex flex-col items-center gap-0.5 ${i === 0 ? "text-accent" : ""}`}><I size={18} strokeWidth={1.9} />{label}</span>
        ),
      )}
    </div>
  );
}

const MCard = ({ children, className = "" }: { children: ReactNode; className?: string }) => (
  <div className={`rounded-2xl bg-white p-3 shadow-[0_0_0_1px_var(--color-line)] ${className}`}>{children}</div>
);

const MBar = ({ value, tone = "bg-accent" }: { value: number; tone?: string }) => (
  <div className="mt-2.5 h-1 overflow-hidden rounded-full bg-sunken"><div className={`h-full rounded-full ${tone}`} style={{ width: `${value * 100}%` }} /></div>
);

function MRow({ icon, tone, title, sub, right }: { icon: Icon; tone: Tone; title: string; sub: string; right: ReactNode }) {
  return (
    <div className="flex items-center gap-2.5 px-3 py-2.5">
      <Tile icon={icon} tone={tone} size={30} />
      <span className="min-w-0 flex-1">
        <span className="block truncate text-[11px] font-medium">{title}</span>
        <span className="block truncate text-[10px] text-muted">{sub}</span>
      </span>
      <span className="num text-[11px] font-semibold">{right}</span>
    </div>
  );
}

function MiniRing({ value, label, color }: { value: number; label: string; color: string }) {
  const r = 26, c = 2 * Math.PI * r;
  return (
    <div className="relative grid size-16 shrink-0 place-items-center">
      <svg width="64" height="64" className="-rotate-90" aria-hidden>
        <circle cx="32" cy="32" r={r} fill="none" stroke="var(--color-sunken)" strokeWidth="6" />
        <circle cx="32" cy="32" r={r} fill="none" stroke={color} strokeWidth="6" strokeLinecap="round" strokeDasharray={c} strokeDashoffset={c * (1 - value)} />
      </svg>
      <span className="num absolute font-display text-lg font-semibold">{label}</span>
    </div>
  );
}

function Greeting({ name, emoji }: { name: string; emoji: string }) {
  return (
    <div className="flex items-center justify-between">
      <div>
        <div className="text-[10px] text-muted">Good evening</div>
        <div className="font-display text-[17px] font-semibold tracking-tight">{name}</div>
      </div>
      <EmojiAvatar emoji={emoji} size={30} />
    </div>
  );
}

const screens = {
  mess: (
    <Screen>
      <div className="text-[10px] font-semibold uppercase tracking-[0.08em] text-muted">Hostel mess · Dinner</div>
      <div className="rounded-2xl bg-ink p-4 font-mono text-[12px] leading-relaxed text-white/90">
        <div className="text-white/50">TUESDAY</div>dal (thin)<br />aloo sabzi<br />rice · roti<br /><span className="text-white/35">salad: finished</span>
      </div>
      <MCard className="p-0!"><MRow icon={UtensilsCrossed} tone="bad" title="Skipped the mess" sub="Already paid for this month" right="₹0" /></MCard>
      <MCard className="p-0!"><MRow icon={Bike} tone="neutral" title="Ordered dinner instead" sub="Second dinner bill tonight" right="₹240" /></MCard>
      <p className="mt-auto pb-2 text-center text-[12px] text-muted">Paying for dinner twice.</p>
    </Screen>
  ),
  cart: (
    <Screen>
      <div className="text-[10px] font-semibold uppercase tracking-[0.08em] text-muted">Cart · 11:48 PM</div>
      <div className="divide-y divide-line overflow-hidden rounded-2xl bg-white shadow-[0_0_0_1px_var(--color-line)]">
        {([["Loaded fries", 179], ["Chicken burger combo", 189], ["Cold coffee", 89]] as const).map(([n, p]) => (
          <div key={n} className="flex justify-between px-3 py-2.5 text-[11px]"><span>{n}</span><span className="num font-semibold">₹{p}</span></div>
        ))}
      </div>
      <MCard className="bg-bad-soft! shadow-none!">
        <div className="text-[10px] text-bad">To pay</div>
        <div className="num font-display text-[34px] font-semibold leading-none tracking-tight text-bad">₹457</div>
      </MCard>
      <MCard className="p-0!"><MRow icon={Clock} tone="warn" title="4th late-night order" sub="This week" right="" /></MCard>
      <p className="mt-auto pb-2 text-center text-[12px] text-muted">No single order feels expensive.</p>
    </Screen>
  ),
  broke: (
    <Screen>
      <MCard>
        <div className="text-[10px] text-muted">UPI balance</div>
        <div className="num mt-1 font-display text-[44px] font-semibold leading-none tracking-tight text-bad">₹62</div>
        <div className="mt-1.5 text-[10px] text-muted">20 Dec · 11 days to go</div>
        <MBar value={0.04} tone="bg-bad" />
      </MCard>
      <div className="px-1 pt-1 text-[11px] font-semibold">Next few dinners</div>
      <div className="divide-y divide-line overflow-hidden rounded-2xl bg-white shadow-[0_0_0_1px_var(--color-line)]">
        {["Maggi", "Maggi", "Maggi again?"].map((m, i) => <MRow key={i} icon={Soup} tone="neutral" title={m} sub="Room, 1:10 AM" right="₹30" />)}
      </div>
    </Screen>
  ),
  mom: (
    <Screen>
      <div className="flex items-center gap-2 border-b border-line pb-2.5">
        <ChevronLeft size={16} className="text-accent" aria-hidden />
        <EmojiAvatar emoji="👩" size={28} />
        <div><div className="text-[12px] font-semibold">Mom</div><div className="text-[9px] text-ok">online</div></div>
      </div>
      {["Khana khaya?", "Beta??", "Call me when free"].map((t) => (
        <div key={t} className="max-w-[78%] self-start rounded-2xl rounded-bl-md bg-white px-3 py-2 text-[12px] shadow-[0_0_0_1px_var(--color-line)]">{t}</div>
      ))}
      <div className="max-w-[78%] self-end rounded-2xl rounded-br-md bg-accent px-3 py-2 text-[12px] text-white">haan kha liya</div>
      <div className="mt-auto flex items-center justify-center gap-1.5 pb-2 text-[11px] font-medium text-bad"><PhoneMissed size={13} aria-hidden />3 missed calls</div>
    </Screen>
  ),
  check: (
    <Screen tabs="student">
      <div>
        <div className="text-[10px] text-muted">Tonight&apos;s mess</div>
        <div className="font-display text-[17px] font-semibold tracking-tight">Mess check</div>
      </div>
      <MCard>
        <div className="flex items-center gap-3">
          <MiniRing value={0.5} label="5" color="var(--color-warn)" />
          <div className="min-w-0">
            <div className="text-[12px] font-semibold">Mess + a small add-on</div>
            <div className="text-[10px] leading-snug text-muted">Fine base, light on protein. Add something small.</div>
          </div>
        </div>
        <div className="mt-2.5 flex flex-wrap gap-1">
          {["dal (thin)", "aloo sabzi", "rice", "roti"].map((i) => <span key={i} className="rounded-full bg-sunken px-2 py-0.5 text-[10px] text-ink-2">{i}</span>)}
        </div>
        <div className="mt-2.5 flex items-center justify-between text-[10px]"><span className="text-muted">Protein</span><span className="font-semibold text-warn">Low</span></div>
        <MBar value={0.25} tone="bg-warn" />
      </MCard>
      <MCard className="p-0!"><MRow icon={Salad} tone="ok" title="Add: Idli sambar" sub="Swiggy · 22 min" right="₹124" /></MCard>
      <div className="grid h-9 place-items-center rounded-xl bg-accent text-[11px] font-semibold text-white">Eat mess + add-on · ₹124</div>
      <div className="grid h-9 place-items-center rounded-xl bg-white text-[11px] font-semibold shadow-[0_0_0_1px_var(--color-line-strong)]">Just the mess · log it (₹0)</div>
    </Screen>
  ),
  home: (
    <Screen tabs="student">
      <Greeting name="Aarav" emoji="🦊" />
      <MCard>
        <div className="text-[10px] text-muted">Safe to spend today</div>
        <div className="num mt-1 font-display text-[40px] font-semibold leading-none tracking-tight">₹386</div>
        <div className="mt-1.5 text-[10px] text-muted">₹4,250 left · 11 days to go</div>
        <MBar value={0.62} />
        <div className="mt-2 flex items-center gap-1.5 text-[10px] font-medium text-ok"><span className="size-1.5 rounded-full bg-ok" />On track to last till 31 Dec</div>
      </MCard>
      <div className="grid grid-cols-3 gap-2">
        {([[ScanLine, "Scan mess"], [UtensilsCrossed, "Order food"], [HandCoins, "Ask top-up"]] as const).map(([I, l]) => (
          <MCard key={l} className="grid justify-items-center gap-1.5 px-1 py-2.5"><Tile icon={I} tone="accent" size={30} /><span className="text-[9.5px] font-medium">{l}</span></MCard>
        ))}
      </div>
      <MCard>
        <div className="flex items-center justify-between text-[11px]"><span className="font-semibold">Healthy streak</span><span className="num text-muted">4 of 5</span></div>
        <div className="mt-2 flex gap-1">{[0, 1, 2, 3, 4].map((i) => <span key={i} className={`h-1.5 flex-1 rounded-full ${i < 4 ? "bg-ok" : "bg-sunken"}`} />)}</div>
        <div className="mt-1.5 text-[10px] text-muted">1 more for a ₹100 bonus from Mom</div>
      </MCard>
      <div className="divide-y divide-line overflow-hidden rounded-2xl bg-white shadow-[0_0_0_1px_var(--color-line)]">
        <MRow icon={UtensilsCrossed} tone="ok" title="Mess dinner" sub="Healthy · 2 h ago" right="₹0" />
      </div>
    </Screen>
  ),
  streak: (
    <Screen tabs="student">
      <div className="rounded-2xl bg-white/90 p-3 shadow-[0_8px_24px_-8px_rgba(17,17,24,0.2),0_0_0_1px_var(--color-line)]">
        <div className="flex items-center gap-1.5 text-[9px] text-muted"><LogoMark size={14} />WELLFED · now</div>
        <div className="mt-1 text-[12px] font-semibold">Mom sent you ₹100</div>
        <div className="text-[10px] text-muted">Streak bonus · “Proud of you beta”</div>
      </div>
      <MCard className="grid justify-items-center gap-2 py-5 text-center">
        <Tile icon={Flame} tone="warn" size={48} />
        <div className="font-display text-[17px] font-semibold tracking-tight">5 healthy meals in a row</div>
        <div className="flex w-full gap-1 px-2">{[0, 1, 2, 3, 4].map((i) => <span key={i} className="h-1.5 flex-1 rounded-full bg-ok" />)}</div>
        <div className="text-[10px] font-medium text-ok">Bonus unlocked</div>
      </MCard>
      <div className="divide-y divide-line overflow-hidden rounded-2xl bg-white shadow-[0_0_0_1px_var(--color-line)]">
        <MRow icon={Trophy} tone="ok" title="Healthy streak bonus" sub="just now" right={<span className="text-ok">+₹100</span>} />
        <MRow icon={Salad} tone="neutral" title="Dal rice bowl" sub="Healthy · today" right="−₹164" />
      </div>
    </Screen>
  ),
  parent: (
    <Screen tabs="parent">
      <Greeting name="Sunita" emoji="👩" />
      <div className="overflow-hidden rounded-2xl bg-white shadow-[0_0_0_1px_var(--color-line)]">
        <div className="flex items-center gap-2.5 p-3">
          <EmojiAvatar emoji="🦊" size={32} />
          <div><div className="text-[12px] font-semibold">Aarav&apos;s week</div><div className="text-[9px] text-muted">Last 7 days</div></div>
        </div>
        <div className="grid grid-cols-3 divide-x divide-line border-y border-line">
          {([["Meals", "12", ""], ["Healthy", "75%", "text-ok"], ["Money left", "", ""]] as const).map(([l, v, c]) => (
            <div key={l} className="p-2.5">
              <div className="text-[9px] text-muted">{l}</div>
              <div className={`num mt-0.5 font-display text-[17px] font-semibold ${c}`}>{v || <span className="flex items-center gap-1 text-[11px] font-medium text-subtle"><Lock size={11} aria-hidden />Private</span>}</div>
            </div>
          ))}
        </div>
        <p className="m-3 rounded-xl bg-sunken p-2.5 text-[10.5px] leading-relaxed text-ink-2">Aarav ate regularly this week, mostly at the mess, and kept a healthy streak going. Nothing to worry about.</p>
        <div className="flex items-center gap-1.5 border-t border-line px-3 py-2 text-[9px] text-muted"><Lock size={10} aria-hidden />You never see what Aarav ordered or where from.</div>
      </div>
      <div className="grid grid-cols-2 gap-2">
        {([[Plus, "Top up"], [Gift, "Send a treat"]] as const).map(([I, l]) => (
          <MCard key={l} className="flex items-center gap-2 p-2.5"><Tile icon={I} tone="accent" size={28} /><span className="text-[10.5px] font-medium">{l}</span></MCard>
        ))}
      </div>
    </Screen>
  ),
};

const beats = [
  { time: "8:40 PM · Tuesday", title: "Watery dal. Again.", body: "The mess is prepaid, but tonight it isn't worth eating. So you skip it, and pay for dinner twice.", screen: screens.mess, tone: "problem" as const },
  { time: "11:48 PM", title: "One late-night cart at a time.", body: "No single order feels expensive. Together they quietly eat the whole month's money.", screen: screens.cart, tone: "problem" as const },
  { time: "The 20th", title: "₹62 and eleven days to go.", body: "Food is the first budget to overshoot, and the first meal to get skipped when it does.", screen: screens.broke, tone: "problem" as const },
  { time: "Every evening", title: "“Khana khaya?”", body: "Parents pay for the food but can't see if you're eating. So they call. And call. You say yes either way.", screen: screens.mom, tone: "problem" as const },
  { time: "Mess check", title: "Snap the mess menu. Get a straight answer.", body: "WellFed reads the board and tells you: eat it, eat it with a cheap protein add-on, or skip it and order something decent.", screen: screens.check, tone: "fix" as const },
  { time: "Safe to spend", title: "Know exactly what you can spend today.", body: "Your parent funds a monthly food allowance. WellFed turns it into one daily number and warns you long before the 20th.", screen: screens.home, tone: "fix" as const },
  { time: "Healthy streaks", title: "Eating well that actually pays.", body: "Parents can set a small bonus for every 5 healthy meals in a row. Good mess meals count too. Encouragement, not lectures.", screen: screens.streak, tone: "fix" as const },
  { time: "Weekly check-in", title: "Parents get peace of mind, not your order history.", body: "A calm weekly summary built only from the numbers you choose to share. They stop worrying; you stop getting calls.", screen: screens.parent, tone: "fix" as const },
];

const features: [Icon, string, string][] = [
  [ScanLine, "Mess check", "Photo or text. WellFed scores tonight's mess and tells you if it's worth eating."],
  [Sparkles, "Mood-based ordering", "“Gym day”, “feeling unwell”, “exam night”. Picks from Swiggy that fit your budget."],
  [Wallet, "Safe to spend", "Your allowance as one daily number, with a forecast so you never hit zero on the 20th."],
  [Flame, "Healthy streaks", "Healthy mess meals and orders build a streak. Parents can reward it automatically."],
  [HandCoins, "Top-up requests", "Exam week or mess closed? Ask with a reason. Parents approve in one tap."],
  [ShieldCheck, "You control sharing", "Parents see meals, healthy % and money left, only if you allow. Never what you ate."],
];

const steps: [Icon, string, string][] = [
  [UserPlus, "Sign up and invite a parent", "Tell WellFed what you usually spend on food outside the mess, then send a link on WhatsApp."],
  [CalendarDays, "Your parent sets the allowance", "They open the link, create an account and add a monthly food allowance by UPI."],
  [UtensilsCrossed, "Eat well, every day", "Check the mess, order within today's safe amount, and build a healthy streak."],
];

function Float({ icon, tone, title, sub, className }: { icon: Icon; tone: Tone; title: string; sub: string; className: string }) {
  return (
    <div className={`absolute hidden items-center gap-2.5 rounded-2xl bg-white/95 py-2.5 pl-2.5 pr-4 shadow-[0_16px_40px_-12px_rgba(17,17,24,0.25),0_0_0_1px_var(--color-line)] backdrop-blur sm:flex ${className}`}>
      <Tile icon={icon} tone={tone} size={34} />
      <div><div className="text-[13px] font-semibold">{title}</div><div className="text-xs text-muted">{sub}</div></div>
    </div>
  );
}

function Eyebrow({ children }: { children: ReactNode }) {
  return <p className="text-sm font-semibold text-accent">{children}</p>;
}

const H2 = ({ children, className = "" }: { children: ReactNode; className?: string }) => (
  <h2 className={`mt-3 max-w-3xl font-display text-[2rem] font-semibold leading-[1.08] tracking-tight sm:text-5xl ${className}`}>{children}</h2>
);

export default function Landing() {
  return (
    <div className="overflow-x-clip bg-canvas">
      <header className="sticky top-0 z-40 border-b border-line/70 bg-canvas/80 backdrop-blur-xl">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-5">
          <Link href="/" aria-label="WellFed home"><Wordmark size={28} /></Link>
          <nav className="hidden items-center gap-8 text-sm font-medium text-muted md:flex" aria-label="Sections">
            <a href="#story" className="transition hover:text-ink">How it works</a>
            <a href="#features" className="transition hover:text-ink">Features</a>
            <a href="#privacy" className="transition hover:text-ink">Privacy</a>
            <a href="#parents" className="transition hover:text-ink">For parents</a>
          </nav>
          <div className="flex items-center gap-1.5">
            <Link href="/login?mode=signin" className="hidden h-9 items-center rounded-lg px-3.5 text-sm font-semibold text-ink transition hover:bg-sunken sm:inline-flex">Sign in</Link>
            <Link href="/login?mode=signup" className="btn btn-sm">Get started</Link>
          </div>
        </div>
      </header>

      {/* Hero */}
      <section className="relative mx-auto grid max-w-6xl grid-cols-1 items-center gap-14 px-5 pb-20 pt-14 lg:grid-cols-[1.1fr_1fr] lg:pb-28 lg:pt-24">
        <div className="min-w-0 animate-rise">
          <span className="chip bg-surface py-1.5 pl-1.5 pr-3 text-[13px] text-ink-2 shadow-[0_0_0_1px_var(--color-line)]">
            <span className="rounded-full bg-accent-soft px-2 py-0.5 text-xs font-semibold text-accent-ink">New</span>
            For hostel students and their parents
          </span>
          <h1 className="mt-6 font-display text-[2.75rem] font-semibold leading-[1.02] tracking-[-0.03em] min-[400px]:text-[3.25rem] sm:text-7xl">
            Eat well.<br />Make it to<br /><span className="text-accent">month end.</span>
          </h1>
          <p className="mt-6 max-w-xl text-lg leading-relaxed text-muted">
            WellFed is a food allowance your parents fund and you spend on Swiggy. It checks tonight&apos;s mess menu, tells you what&apos;s safe to
            spend today, and sends home a weekly check-in that never shows what you ate.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link href="/login?mode=signup" className="btn px-6">Get started <ArrowRight className="size-4" aria-hidden /></Link>
            <Link href="/login?mode=signup" className="btn-ghost px-6">I&apos;m a parent</Link>
          </div>
          <p className="mt-5 flex items-center gap-2 text-[13px] text-muted"><Store className="size-4" aria-hidden />Orders from Swiggy Food &amp; Instamart</p>
        </div>

        <div className="relative min-w-0 animate-rise [animation-delay:.15s]">
          <div aria-hidden className="absolute left-1/2 top-1/2 -z-10 size-[26rem] -translate-x-1/2 -translate-y-1/2 rounded-full bg-accent/10 blur-3xl" />
          <Phone>{screens.home}</Phone>
          <Float icon={Flame} tone="ok" title="Healthy streak" sub="5 in a row" className="-left-2 top-20 animate-float lg:-left-6" />
          <Float icon={Gift} tone="accent" title="Mom sent ₹100" sub="Streak bonus" className="-right-2 top-[46%] animate-float [animation-delay:1.5s] lg:-right-4" />
          <Float icon={ScanLine} tone="ok" title="Mess scored 8/10" sub="Eat at the mess" className="-left-4 bottom-16 animate-float [animation-delay:.8s] lg:-left-10" />
        </div>
      </section>

      {/* Story */}
      <section id="story" className="scroll-mt-16 border-t border-line bg-surface">
        <div className="mx-auto max-w-6xl px-5 pt-24">
          <Reveal>
            <Eyebrow>How it works</Eyebrow>
            <H2>Hostel food isn&apos;t one problem. It&apos;s four, every single night.</H2>
          </Reveal>
          <Story beats={beats} />
        </div>
      </section>

      {/* Features */}
      <section id="features" className="scroll-mt-16 py-24 lg:py-32">
        <div className="mx-auto max-w-6xl px-5">
          <Reveal>
            <Eyebrow>Features</Eyebrow>
            <H2>Everything a hostel stomach needs. Nothing it doesn&apos;t.</H2>
          </Reveal>
          <div className="mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {features.map(([I, t, d], i) => (
              <Reveal key={t} delay={(i % 3) as 0 | 1 | 2}>
                <div className="card h-full p-6 transition duration-300 hover:-translate-y-0.5 hover:shadow-[0_0_0_1px_var(--color-line),0_12px_32px_-12px_rgba(17,17,24,0.15)]">
                  <Tile icon={I} tone="accent" size={44} />
                  <h3 className="mt-5 text-[17px] font-semibold">{t}</h3>
                  <p className="mt-1.5 leading-relaxed text-muted">{d}</p>
                </div>
              </Reveal>
            ))}
          </div>

          <Reveal className="mt-20">
            <div className="grid gap-px overflow-hidden rounded-2xl bg-line shadow-[0_0_0_1px_var(--color-line)] md:grid-cols-3">
              {steps.map(([I, t, d], i) => (
                <div key={t} className="bg-surface p-6">
                  <div className="flex items-center gap-3">
                    <span className="num grid size-7 place-items-center rounded-full bg-ink text-xs font-semibold text-white">{i + 1}</span>
                    <I className="size-5 text-muted" aria-hidden />
                  </div>
                  <h3 className="mt-4 font-semibold">{t}</h3>
                  <p className="mt-1 text-sm leading-relaxed text-muted">{d}</p>
                </div>
              ))}
            </div>
          </Reveal>
        </div>
      </section>

      {/* Privacy */}
      <section id="privacy" className="scroll-mt-16 border-y border-line bg-surface py-24 lg:py-32">
        <div className="mx-auto max-w-6xl px-5">
          <Reveal>
            <Eyebrow>Privacy</Eyebrow>
            <H2>Parents get reassurance. Students keep their privacy.</H2>
          </Reveal>
          <div className="mt-12 grid gap-4 md:grid-cols-2">
            <Reveal>
              <div className="h-full rounded-3xl bg-canvas p-8 shadow-[0_0_0_1px_var(--color-line)]">
                <div className="text-sm font-medium text-muted">Parents can see, if you allow it</div>
                <ul className="mt-6 grid gap-4">
                  {["How many meals you ate", "What share were healthy", "How much money is left", "Your top-up requests"].map((t) => (
                    <li key={t} className="flex items-center gap-3 text-lg font-medium">
                      <span className="grid size-7 place-items-center rounded-full bg-ok-soft text-ok"><Check className="size-4" strokeWidth={2.5} aria-hidden /></span>{t}
                    </li>
                  ))}
                </ul>
              </div>
            </Reveal>
            <Reveal delay={1}>
              <div className="h-full rounded-3xl bg-ink p-8 text-white">
                <div className="text-sm font-medium text-white/60">Parents never see</div>
                <ul className="mt-6 grid gap-4">
                  {([[ReceiptText, "What you ordered"], [Store, "Which restaurant"], [MapPinOff, "Where you are"], [EyeOff, "When exactly you ate"]] as const).map(([I, t]) => (
                    <li key={t} className="flex items-center gap-3 text-lg font-medium">
                      <span className="grid size-7 place-items-center rounded-full bg-white/10 text-white/80"><I className="size-4" aria-hidden /></span>{t}
                    </li>
                  ))}
                </ul>
              </div>
            </Reveal>
          </div>
          <Reveal>
            <p className="mt-6 flex items-start gap-2 text-sm text-muted">
              <Lock className="mt-0.5 size-4 shrink-0" aria-hidden />
              Enforced in the database, not just hidden in the app: the parent&apos;s view is built from totals only.
            </p>
          </Reveal>
        </div>
      </section>

      {/* Parents */}
      <section id="parents" className="scroll-mt-16 py-24 lg:py-32">
        <div className="mx-auto grid max-w-6xl items-center gap-14 px-5 lg:grid-cols-2">
          <Reveal>
            <Eyebrow>For parents</Eyebrow>
            <H2>Send food money that stays food money.</H2>
            <ul className="mt-8 grid gap-5">
              {([
                [CalendarDays, "One monthly allowance by UPI", "Join from your child's invite link in a minute."],
                [Gift, "Treats with a note", "For exam week, a birthday, or just because."],
                [Trophy, "An optional healthy-streak bonus", "Paid automatically after every 5 healthy meals."],
                [BellRing, "Top-up requests with a reason", "Approve or decline in one tap."],
                [Sun, "A calm weekly note", "Instead of guessing on the phone every night."],
              ] as const).map(([I, t, d]) => (
                <li key={t} className="flex gap-4">
                  <Tile icon={I} tone="accent" size={40} />
                  <div><div className="font-semibold">{t}</div><div className="text-[15px] text-muted">{d}</div></div>
                </li>
              ))}
            </ul>
          </Reveal>
          <Reveal delay={1} className="min-w-0">
            <div className="relative">
              <div aria-hidden className="absolute left-1/2 top-1/2 -z-10 size-96 -translate-x-1/2 -translate-y-1/2 rounded-full bg-accent/10 blur-3xl" />
              <Phone>{screens.parent}</Phone>
            </div>
          </Reveal>
        </div>
      </section>

      {/* FAQ */}
      <section className="mx-auto max-w-3xl px-5 pb-24">
        <Reveal><h2 className="font-display text-3xl font-semibold tracking-tight">Questions</h2></Reveal>
        <div className="mt-8 divide-y divide-line overflow-hidden rounded-2xl bg-surface shadow-[0_0_0_1px_var(--color-line)]">
          {[
            ["How does the money work?", "Your parent adds a monthly food allowance, and you spend it on Swiggy Food and Instamart from inside WellFed. Payments are in test mode while we launch, so no real money moves yet."],
            ["Can my parent see what I eat?", "No. They see only the numbers you choose to share: meals count, healthy % and money left. Dish names and restaurants are never sent to them."],
            ["What counts as healthy?", "A balanced meal: enough protein and not a deep-fried calorie bomb. Mess meals are judged from the menu you snap or type."],
            ["Does my parent need to download anything?", "No. They open your invite link, create an account in a minute and pay by UPI."],
            ["Is it free?", "Yes. WellFed is free for students and parents."],
          ].map(([q, a]) => (
            <details key={q} className="group px-5 py-4">
              <summary className="flex cursor-pointer list-none items-center justify-between gap-4 font-medium [&::-webkit-details-marker]:hidden">
                {q}<Plus className="size-4 shrink-0 text-muted transition duration-200 group-open:rotate-45" aria-hidden />
              </summary>
              <p className="mt-2 leading-relaxed text-muted">{a}</p>
            </details>
          ))}
        </div>
      </section>

      {/* CTA */}
      <section className="px-5 pb-16">
        <Reveal>
          <div className="relative mx-auto max-w-6xl overflow-hidden rounded-[2rem] bg-ink px-6 py-16 text-center text-white sm:px-8 sm:py-20">
            <div aria-hidden className="absolute -top-32 left-1/2 size-[30rem] -translate-x-1/2 rounded-full bg-accent/40 blur-3xl" />
            <div className="relative">
              <LogoMark size={52} className="mx-auto" />
              <h2 className="mx-auto mt-7 max-w-2xl font-display text-[2rem] font-semibold leading-[1.1] tracking-tight sm:text-5xl">Tonight&apos;s dinner, sorted. This month&apos;s money, sorted.</h2>
              <p className="mx-auto mt-4 max-w-md text-white/60">Set up in two minutes. Invite a parent when you&apos;re ready.</p>
              <Link href="/login?mode=signup" className="btn mt-8 px-7">Get started · it&apos;s free <ArrowRight className="size-4" aria-hidden /></Link>
            </div>
          </div>
        </Reveal>
      </section>

      <footer className="border-t border-line">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-4 px-5 py-8 text-[13px] text-muted sm:flex-row">
          <Wordmark size={22} />
          <p>© 2026 WellFed · Made in Dehradun for hostel students · Payments in test mode</p>
        </div>
      </footer>
    </div>
  );
}
