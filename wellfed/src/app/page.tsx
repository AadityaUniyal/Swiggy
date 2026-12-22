import Image from "next/image";
import Link from "next/link";
import type { ComponentType, ReactNode } from "react";
import {
  ArrowRight, BellRing, CalendarDays, Check, ChevronLeft, Clock, EyeOff, Gift, House, Inbox, Lock,
  MapPinOff, Plus, ReceiptText, ScanLine, Send, ShieldCheck, Sparkles, Store, Sun, Trophy, UserPlus, Users,
  UtensilsCrossed, Wallet, PhoneMissed, type LucideProps,
} from "lucide-react";
import { EmojiAvatar, LogoMark, Wordmark } from "@/components/brand";
import { Phone, Reveal, Story } from "@/components/landing";
import { DemoButtons } from "@/components/demo";
import { ART, dishArt } from "@/lib/food-art";

type Icon = ComponentType<LucideProps>;
type Tone = "lime" | "grape" | "pink" | "sun" | "sky" | "plain";
const TONES: Record<Tone, string> = {
  lime: "bg-lime-soft",
  grape: "bg-grape-soft",
  pink: "bg-pink-soft",
  sun: "bg-sun-soft",
  sky: "bg-sky-soft",
  plain: "bg-sunken",
};
const SOLID: Record<Tone, string> = { lime: "bg-lime", grape: "bg-grape-soft", pink: "bg-pink", sun: "bg-sun", sky: "bg-sky", plain: "bg-surface" };

function Tile({ icon: I, tone = "lime", size = 40 }: { icon: Icon; tone?: Tone; size?: number }) {
  return (
    <span className={`grid shrink-0 place-items-center rounded-xl border-[1.5px] border-ink text-ink ${TONES[tone]}`} style={{ width: size, height: size }}>
      <I size={Math.round(size * 0.5)} strokeWidth={2.1} aria-hidden />
    </span>
  );
}

// 3D food illustration (Fluent Emoji, MIT).
function Art({ src, size, className = "", delay }: { src: string; size: number; className?: string; delay?: number }) {
  return <Image src={src} alt="" width={size} height={size} className={`pointer-events-none select-none ${className}`} style={delay ? { animationDelay: `${delay}s` } : undefined} aria-hidden />;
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
    <div className="absolute inset-x-2.5 bottom-3 flex items-center justify-around rounded-[20px] bg-ink px-1 py-1 text-[8.5px] font-bold text-white/70" aria-hidden>
      {items.map(([I, label], i) =>
        label === "Scan" ? (
          <span key={label} className="grid size-9 -translate-y-2 place-items-center rounded-full border-2 border-ink bg-lime text-ink"><I size={17} strokeWidth={2.4} /></span>
        ) : (
          <span key={label} className={`flex flex-1 flex-col items-center gap-0.5 rounded-2xl py-1.5 ${i === 0 ? "bg-lime text-ink" : ""}`}><I size={15} strokeWidth={2.2} />{label}</span>
        ),
      )}
    </div>
  );
}

const MCard = ({ children, className = "" }: { children: ReactNode; className?: string }) => (
  <div className={`rounded-2xl border-[1.5px] border-ink bg-white p-3 ${className}`}>{children}</div>
);

const MBar = ({ value, tone = "bg-lime" }: { value: number; tone?: string }) => (
  <div className="mt-2.5 h-2 overflow-hidden rounded-full border-[1.5px] border-ink bg-white"><div className={`h-full border-r-[1.5px] border-ink ${tone}`} style={{ width: `${value * 100}%` }} /></div>
);

function MRow({ icon, art, tone, title, sub, right }: { icon?: Icon; art?: string; tone: Tone; title: string; sub: string; right: ReactNode }) {
  return (
    <div className="flex items-center gap-2.5 px-3 py-2">
      {art ? <span className={`grid size-[30px] shrink-0 place-items-center rounded-lg border-[1.5px] border-ink ${TONES[tone]}`}><Art src={art} size={22} /></span>
        : icon && <Tile icon={icon} tone={tone} size={30} />}
      <span className="min-w-0 flex-1">
        <span className="block truncate text-[11px] font-bold">{title}</span>
        <span className="block truncate text-[10px] text-muted">{sub}</span>
      </span>
      <span className="num text-[11px] font-bold">{right}</span>
    </div>
  );
}

function MiniRing({ value, label, color }: { value: number; label: string; color: string }) {
  const r = 24, c = 2 * Math.PI * r;
  return (
    <div className="relative grid size-16 shrink-0 place-items-center">
      <svg width="64" height="64" className="-rotate-90" aria-hidden>
        <circle cx="32" cy="32" r={r} fill="none" stroke="var(--color-sunken)" strokeWidth="8" />
        <circle cx="32" cy="32" r={r} fill="none" stroke={color} strokeWidth="8" strokeDasharray={c} strokeDashoffset={c * (1 - value)} />
        <circle cx="32" cy="32" r={29} fill="none" stroke="var(--color-ink)" strokeWidth="1.5" />
        <circle cx="32" cy="32" r={19} fill="none" stroke="var(--color-ink)" strokeWidth="1.5" />
      </svg>
      <span className="num absolute font-display text-lg font-extrabold">{label}</span>
    </div>
  );
}

function Greeting({ name, emoji, role = "student" }: { name: string; emoji: string; role?: "student" | "parent" }) {
  return (
    <div className="flex items-center justify-between">
      <div>
        <div className="text-[10px] font-semibold text-muted">Good evening</div>
        <div className="font-display text-[19px] font-extrabold tracking-tight">{name}</div>
      </div>
      <EmojiAvatar emoji={emoji} role={role} size={32} />
    </div>
  );
}

const screens = {
  mess: (
    <Screen>
      <div className="text-[10px] font-bold uppercase tracking-[0.08em] text-muted">Hostel mess · Dinner</div>
      <div className="rounded-2xl border-[1.5px] border-ink bg-ink p-4 font-mono text-[12px] leading-relaxed text-white/90">
        <div className="text-white/50">TUESDAY</div>dal (thin)<br />aloo sabzi<br />rice · roti<br /><span className="text-white/35">salad: finished</span>
      </div>
      <MCard className="p-0!"><MRow art={ART.mess} tone="pink" title="Skipped the mess" sub="Already paid for this month" right="₹0" /></MCard>
      <MCard className="p-0!"><MRow art={ART.delivery} tone="sun" title="Ordered dinner instead" sub="Second dinner bill tonight" right="₹240" /></MCard>
      <p className="mt-auto pb-2 text-center text-[12px] font-semibold text-muted">Paying for dinner twice.</p>
    </Screen>
  ),
  cart: (
    <Screen>
      <div className="text-[10px] font-bold uppercase tracking-[0.08em] text-muted">Cart · 11:48 PM</div>
      <div className="divide-y divide-line overflow-hidden rounded-2xl border-[1.5px] border-ink bg-white">
        {([["Loaded fries", 179], ["Chicken burger combo", 189], ["Cold coffee", 89]] as const).map(([n, p]) => (
          <div key={n} className="flex items-center gap-2 px-3 py-2 text-[11px]"><Art src={dishArt(n)} size={20} /><span className="flex-1 font-semibold">{n}</span><span className="num font-bold">₹{p}</span></div>
        ))}
      </div>
      <MCard className="bg-pink!">
        <div className="text-[10px] font-bold">To pay</div>
        <div className="num font-display text-[36px] font-extrabold leading-none tracking-tight">₹457</div>
      </MCard>
      <MCard className="p-0!"><MRow icon={Clock} tone="sun" title="4th late-night order" sub="This week" right="" /></MCard>
      <p className="mt-auto pb-2 text-center text-[12px] font-semibold text-muted">No single order feels expensive.</p>
    </Screen>
  ),
  broke: (
    <Screen>
      <MCard>
        <div className="text-[10px] font-bold text-muted">UPI balance</div>
        <div className="num mt-1 font-display text-[46px] font-extrabold leading-none tracking-tight text-bad">₹62</div>
        <div className="mt-1.5 text-[10px] font-semibold text-muted">20 Dec · 11 days to go</div>
        <MBar value={0.05} tone="bg-pink" />
      </MCard>
      <div className="px-1 pt-1 text-[11px] font-bold">Next few dinners</div>
      <div className="divide-y divide-line overflow-hidden rounded-2xl border-[1.5px] border-ink bg-white">
        {["Maggi", "Maggi", "Maggi again?"].map((m, i) => <MRow key={i} art={dishArt("maggi")} tone="plain" title={m} sub="Room, 1:10 AM" right="₹30" />)}
      </div>
    </Screen>
  ),
  mom: (
    <Screen>
      <div className="flex items-center gap-2 border-b-[1.5px] border-ink pb-2.5">
        <ChevronLeft size={16} aria-hidden />
        <EmojiAvatar emoji="👩" role="parent" size={28} />
        <div><div className="text-[12px] font-bold">Mom</div><div className="text-[9px] font-semibold text-ok">online</div></div>
      </div>
      {["Khana khaya?", "Beta??", "Call me when free"].map((t) => (
        <div key={t} className="max-w-[78%] self-start rounded-2xl rounded-bl-md border-[1.5px] border-ink bg-white px-3 py-2 text-[12px] font-medium">{t}</div>
      ))}
      <div className="max-w-[78%] self-end rounded-2xl rounded-br-md border-[1.5px] border-ink bg-grape px-3 py-2 text-[12px] font-medium text-white">haan kha liya</div>
      <div className="mt-auto flex items-center justify-center gap-1.5 pb-2 text-[11px] font-bold text-bad"><PhoneMissed size={13} aria-hidden />3 missed calls</div>
    </Screen>
  ),
  check: (
    <Screen tabs="student">
      <div>
        <div className="text-[10px] font-semibold text-muted">Tonight&apos;s mess</div>
        <div className="font-display text-[19px] font-extrabold tracking-tight">Mess check</div>
      </div>
      <MCard>
        <div className="flex items-center gap-3">
          <MiniRing value={0.5} label="5" color="var(--color-sun)" />
          <div className="min-w-0">
            <div className="text-[12px] font-bold">Mess + a small add-on</div>
            <div className="text-[10px] leading-snug text-muted">Fine base, light on protein. Add something small.</div>
          </div>
        </div>
        <div className="mt-2.5 flex flex-wrap gap-1">
          {["dal (thin)", "aloo sabzi", "rice", "roti"].map((i) => <span key={i} className="rounded-full border border-ink bg-sun-soft px-2 py-0.5 text-[10px] font-semibold">{i}</span>)}
        </div>
        <div className="mt-2.5 flex items-center justify-between text-[10px]"><span className="font-semibold text-muted">Protein</span><span className="font-bold text-warn">Low</span></div>
        <MBar value={0.25} tone="bg-sun" />
      </MCard>
      <MCard className="p-0!"><MRow art={dishArt("idli")} tone="lime" title="Add: Idli sambar" sub="Swiggy · 22 min" right="₹124" /></MCard>
      <div className="grid h-9 place-items-center rounded-xl border-[1.5px] border-ink bg-lime text-[11px] font-bold shadow-[2px_2px_0_var(--color-ink)]">Eat mess + add-on · ₹124</div>
      <div className="grid h-9 place-items-center rounded-xl border-[1.5px] border-ink bg-white text-[11px] font-bold">Just the mess · log it (₹0)</div>
    </Screen>
  ),
  home: (
    <Screen tabs="student">
      <Greeting name="Aarav" emoji="🦊" />
      <MCard className="relative overflow-hidden bg-lime! shadow-[3px_3px_0_var(--color-ink)]">
        <Art src={ART.money} size={44} className="absolute -right-1 -top-1 rotate-12" />
        <div className="text-[10px] font-bold">Safe to spend today</div>
        <div className="num mt-1 font-display text-[42px] font-extrabold leading-none tracking-tight">₹386</div>
        <div className="mt-1.5 text-[10px] font-semibold">₹4,250 left · 11 days to go</div>
        <div className="mt-2 inline-flex items-center gap-1 rounded-full border border-ink bg-white px-2 py-0.5 text-[9.5px] font-bold">On track till 31 Dec</div>
      </MCard>
      <div className="grid grid-cols-3 gap-2">
        {([[ART.camera, "Scan mess", "lime"], [ART.delivery, "Order", "sun"], [ART.money, "Top-up", "pink"]] as const).map(([src, l, t]) => (
          <div key={l} className={`grid justify-items-center gap-1 rounded-2xl border-[1.5px] border-ink px-1 py-2 ${TONES[t]}`}><Art src={src} size={26} /><span className="text-[9.5px] font-bold">{l}</span></div>
        ))}
      </div>
      <MCard>
        <div className="flex items-center justify-between text-[11px]"><span className="flex items-center gap-1 font-bold"><Art src={ART.fire} size={14} />Healthy streak</span><span className="num font-bold text-muted">4 of 5</span></div>
        <div className="mt-2 flex gap-1">{[0, 1, 2, 3, 4].map((i) => <span key={i} className={`h-2 flex-1 rounded-full border border-ink ${i < 4 ? "bg-sun" : "bg-white"}`} />)}</div>
        <div className="mt-1.5 text-[10px] text-muted">1 more for a ₹100 bonus from Mom</div>
      </MCard>
      <MCard className="p-0!"><MRow art={ART.mess} tone="lime" title="Mess dinner" sub="Healthy · 2 h ago" right="₹0" /></MCard>
    </Screen>
  ),
  streak: (
    <Screen tabs="student">
      <div className="rounded-2xl border-[1.5px] border-ink bg-white p-3 shadow-[3px_3px_0_var(--color-ink)]">
        <div className="flex items-center gap-1.5 text-[9px] font-bold text-muted"><LogoMark size={14} />WELLFED · now</div>
        <div className="mt-1 text-[12px] font-bold">Mom sent you ₹100</div>
        <div className="text-[10px] text-muted">Streak bonus · “Proud of you beta”</div>
      </div>
      <MCard className="grid justify-items-center gap-2 bg-sun-soft! py-5 text-center">
        <Art src={ART.party} size={52} className="animate-wiggle" />
        <div className="font-display text-[18px] font-extrabold tracking-tight">5 healthy meals in a row</div>
        <div className="flex w-full gap-1 px-2">{[0, 1, 2, 3, 4].map((i) => <span key={i} className="h-2 flex-1 rounded-full border border-ink bg-sun" />)}</div>
        <div className="sticker bg-lime text-[10px]">Bonus unlocked</div>
      </MCard>
      <div className="divide-y divide-line overflow-hidden rounded-2xl border-[1.5px] border-ink bg-white">
        <MRow icon={Trophy} tone="lime" title="Healthy streak bonus" sub="just now" right={<span className="text-ok">+₹100</span>} />
        <MRow art={dishArt("dal rice")} tone="sun" title="Dal rice bowl" sub="Healthy · today" right="−₹164" />
      </div>
    </Screen>
  ),
  parent: (
    <Screen tabs="parent">
      <Greeting name="Sunita" emoji="👩" role="parent" />
      <div className="overflow-hidden rounded-2xl border-[1.5px] border-ink bg-white shadow-[3px_3px_0_var(--color-ink)]">
        <div className="flex items-center gap-2.5 border-b-[1.5px] border-ink bg-pink-soft p-3">
          <EmojiAvatar emoji="🦊" size={32} />
          <div><div className="text-[12px] font-bold">Aarav&apos;s week</div><div className="text-[9px] font-semibold text-muted">14–20 Dec · weekly check-in</div></div>
        </div>
        <div className="grid grid-cols-2 gap-1.5 p-2">
          <div className="col-span-2 rounded-xl border border-ink bg-lime p-2">
            <div className="text-[8.5px] font-bold uppercase text-ink/70">Money for December</div>
            <div className="font-display text-[17px] font-extrabold">On track</div>
          </div>
          <div className="col-span-2 rounded-xl border border-ink bg-lime-soft p-2">
            <div className="text-[8.5px] font-bold uppercase text-ink/70">Healthy meals</div>
            <div className="num font-display text-[17px] font-extrabold">9</div>
          </div>
        </div>
        <p className="mx-2.5 mb-2.5 text-[10.5px] leading-relaxed text-ink-2">Aarav picked 9 healthy meals last week, and the allowance looks set to last the month. Nothing to worry about.</p>
        <div className="flex items-center gap-1.5 border-t-[1.5px] border-ink bg-sunken px-3 py-2 text-[9px] font-semibold text-muted"><Lock size={10} aria-hidden />Only what Aarav shares. Never what, where or when.</div>
      </div>
      <div className="grid grid-cols-2 gap-2">
        {([[Plus, "Top up", "sky"], [Gift, "Send a treat", "pink"]] as const).map(([I, l, t]) => (
          <MCard key={l} className="flex items-center gap-2 p-2.5"><Tile icon={I} tone={t} size={28} /><span className="text-[10.5px] font-bold">{l}</span></MCard>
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

const features: [string, string, string, Tone][] = [
  [ART.camera, "Mess check", "Photo or text. WellFed scores tonight's mess and tells you if it's worth eating.", "lime"],
  [ART.delivery, "Mood-based ordering", "“Gym day”, “feeling unwell”, “exam night”. Picks from Swiggy that fit your budget.", "sun"],
  [ART.money, "Safe to spend", "Your allowance as one daily number, with a forecast so you never hit zero on the 20th.", "sky"],
  [ART.fire, "Healthy streaks", "Healthy mess meals and orders build a streak. Parents can reward it automatically.", "pink"],
  [ART.party, "Top-up requests", "Exam week or mess closed? Ask with a reason. Parents approve in one tap.", "grape"],
  [ART.salad, "You control sharing", "Parents get a weekly check-in: whether money will last, plus anything you choose to add. Never what you ate.", "lime"],
];

const steps: [Icon, string, string, Tone][] = [
  [UserPlus, "Sign up and invite a parent", "Tell WellFed what you usually spend on food outside the mess, then send a link on WhatsApp.", "lime"],
  [CalendarDays, "Your parent sets the allowance", "They open the link, create an account and add a monthly food allowance by UPI.", "pink"],
  [UtensilsCrossed, "Eat well, every day", "Check the mess, order within today's safe amount, and build a healthy streak.", "sky"],
];

const MARQUEE: [string, string][] = [
  [ART.mess, "Mess check"], [dishArt("momos"), "Momos at 1 AM"], [ART.money, "Safe to spend"], [dishArt("paneer"), "Gym-day protein"],
  [ART.fire, "Healthy streaks"], [dishArt("maggi"), "Exam-night fuel"], [ART.thali, "Miss home food"], [ART.party, "Treats from home"],
];

// Floating sticker around the hero phone.
function Float({ art, tone, title, sub, className, delay }: { art: string; tone: Tone; title: string; sub: string; className: string; delay?: number }) {
  return (
    <div style={delay ? { animationDelay: `${delay}s` } : undefined} className={`absolute hidden items-center gap-2.5 rounded-2xl border-2 border-ink py-2 pl-2 pr-4 shadow-[3px_3px_0_var(--color-ink)] sm:flex ${SOLID[tone]} ${className}`}>
      <span className="grid size-10 place-items-center rounded-xl border-[1.5px] border-ink bg-white"><Art src={art} size={28} /></span>
      <div><div className="text-[13px] font-extrabold">{title}</div><div className="text-xs font-semibold text-ink/70">{sub}</div></div>
    </div>
  );
}

function Eyebrow({ children, tone = "lime" }: { children: ReactNode; tone?: Tone }) {
  return <span className={`sticker px-3 py-1 text-[13px] ${SOLID[tone]}`}>{children}</span>;
}

const H2 = ({ children, className = "" }: { children: ReactNode; className?: string }) => (
  <h2 className={`mt-4 max-w-3xl font-display text-[2.1rem] font-extrabold leading-[1.03] tracking-tight sm:text-[3.4rem] ${className}`}>{children}</h2>
);

export default function Landing() {
  return (
    <div className="overflow-x-clip bg-canvas">
      <header className="sticky top-0 z-40 border-b-2 border-ink bg-canvas/90 backdrop-blur-xl">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-5">
          <Link href="/" aria-label="WellFed home"><Wordmark size={30} /></Link>
          <nav className="hidden items-center gap-7 text-sm font-bold text-ink-2 md:flex" aria-label="Sections">
            <a href="#story" className="decoration-grape decoration-2 underline-offset-4 hover:underline">How it works</a>
            <a href="#features" className="decoration-grape decoration-2 underline-offset-4 hover:underline">Features</a>
            <a href="#privacy" className="decoration-grape decoration-2 underline-offset-4 hover:underline">Privacy</a>
            <a href="#parents" className="decoration-grape decoration-2 underline-offset-4 hover:underline">For parents</a>
          </nav>
          <div className="flex items-center gap-2">
            <Link href="/login?mode=signin" className="inline-flex h-10 items-center rounded-xl px-2.5 text-sm font-bold text-ink transition hover:bg-sunken sm:px-3.5">Sign in</Link>
            <Link href="/login?mode=signup" className="btn btn-sm">Get started</Link>
          </div>
        </div>
      </header>

      {/* Hero */}
      <section className="relative mx-auto grid max-w-6xl grid-cols-1 items-center gap-14 px-5 pb-16 pt-12 lg:grid-cols-[1.1fr_1fr] lg:pb-24 lg:pt-20">
        <Art src={dishArt("momos")} size={64} className="animate-float absolute right-4 top-6 hidden md:block lg:right-[46%] lg:top-10" delay={.4} />
        <div className="min-w-0 animate-rise">
          <span className="sticker bg-sun px-3 py-1 text-[13px]">For hostel students and their parents</span>
          <h1 className="mt-6 font-display text-[3rem] font-extrabold leading-[0.95] tracking-[-0.035em] min-[400px]:text-[3.5rem] sm:text-[5.25rem]">
            Eat well.<br />Make it to<br />
            <span className="relative inline-block">
              <span className="absolute inset-x-[-0.15em] bottom-[0.06em] top-[0.42em] -z-10 -rotate-1 rounded-lg bg-lime" aria-hidden />
              month end.
            </span>
          </h1>
          <p className="mt-6 max-w-xl text-lg leading-relaxed text-ink-2">
            WellFed is a food allowance your parents fund and you spend on Swiggy. It checks tonight&apos;s mess menu, tells you what&apos;s safe to
            spend today, and sends home a weekly check-in that never shows what you ate.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link href="/login?mode=signup" className="btn h-14 px-7 text-base">Get started <ArrowRight className="size-5" aria-hidden /></Link>
            <Link href="/login?mode=signup" className="btn-ghost h-14 px-6 text-base">I&apos;m a parent</Link>
          </div>
          <DemoButtons className="mt-6" />
          <p className="mt-5 flex items-center gap-2 text-[13px] font-semibold text-muted"><Store className="size-4" aria-hidden />Orders from Swiggy Food &amp; Instamart</p>
        </div>

        <div className="relative min-w-0 animate-rise" style={{ animationDelay: ".15s" }}>
          <div aria-hidden className="absolute left-1/2 top-1/2 -z-10 size-[24rem] -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-ink bg-sun-soft" />
          <Art src={ART.thali} size={84} className="animate-float absolute -right-2 -top-4 z-10 rotate-12 lg:right-2" />
          <Art src={dishArt("pizza")} size={64} className="animate-float absolute -bottom-2 left-2 z-10 lg:left-6" delay={2} />
          <Phone>{screens.home}</Phone>
          <Float art={ART.fire} tone="sun" title="Healthy streak" sub="5 in a row" className="-left-2 top-24 animate-float lg:-left-8" />
          <Float art={ART.party} tone="pink" title="Mom sent ₹100" sub="Streak bonus" className="-right-2 top-[48%] animate-float lg:-right-8" delay={1.5} />
          <Float art={ART.camera} tone="lime" title="Mess scored 8/10" sub="Eat at the mess" className="-left-4 bottom-20 animate-float lg:-left-12" delay={.8} />
        </div>
      </section>

      {/* Marquee */}
      <div className="-rotate-1 border-y-2 border-ink bg-ink py-3" aria-hidden>
        <div className="flex w-max animate-marquee gap-8">
          {[0, 1].map((k) => (
            <div key={k} className="flex shrink-0 items-center gap-8">
              {MARQUEE.map(([src, t]) => (
                <span key={t} className="flex items-center gap-3 font-display text-2xl font-extrabold tracking-tight text-white">
                  <Art src={src} size={36} />{t}<span className="text-lime">✦</span>
                </span>
              ))}
            </div>
          ))}
        </div>
      </div>

      {/* Story */}
      <section id="story" className="scroll-mt-16">
        <div className="mx-auto max-w-6xl px-5 pt-24">
          <Reveal>
            <Eyebrow tone="pink">How it works</Eyebrow>
            <H2>Hostel food isn&apos;t one problem. It&apos;s four, every single night.</H2>
          </Reveal>
          <Story beats={beats} />
        </div>
      </section>

      {/* Features */}
      <section id="features" className="scroll-mt-16 border-t-2 border-ink bg-surface py-24 lg:py-32">
        <div className="mx-auto max-w-6xl px-5">
          <Reveal>
            <Eyebrow tone="sky">Features</Eyebrow>
            <H2>Everything a hostel stomach needs. Nothing it doesn&apos;t.</H2>
          </Reveal>
          <div className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {features.map(([src, t, d, tone], i) => (
              <Reveal key={t} delay={(i % 3) as 0 | 1 | 2}>
                <div className={`h-full rounded-[24px] border-2 border-ink p-6 shadow-[4px_4px_0_var(--color-ink)] transition duration-200 hover:-translate-y-1 hover:shadow-[6px_6px_0_var(--color-ink)] ${TONES[tone]}`}>
                  <span className="grid size-16 place-items-center rounded-2xl border-2 border-ink bg-white"><Art src={src} size={44} /></span>
                  <h3 className="mt-5 font-display text-xl font-extrabold tracking-tight">{t}</h3>
                  <p className="mt-1.5 leading-relaxed text-ink-2">{d}</p>
                </div>
              </Reveal>
            ))}
          </div>

          <Reveal className="mt-20">
            <h3 className="font-display text-3xl font-extrabold tracking-tight">Set up in three steps</h3>
            <div className="mt-6 grid gap-5 md:grid-cols-3">
              {steps.map(([I, t, d, tone], i) => (
                <div key={t} className={`relative rounded-[24px] border-2 border-ink bg-surface p-6 ${i % 2 ? "md:translate-y-4" : ""}`}>
                  <span className={`num absolute -top-4 left-5 grid size-9 place-items-center rounded-full border-2 border-ink font-display text-lg font-extrabold ${SOLID[tone]}`}>{i + 1}</span>
                  <Tile icon={I} tone={tone} size={44} />
                  <h4 className="mt-4 text-[17px] font-extrabold">{t}</h4>
                  <p className="mt-1 text-sm leading-relaxed text-ink-2">{d}</p>
                </div>
              ))}
            </div>
          </Reveal>
        </div>
      </section>

      {/* Privacy */}
      <section id="privacy" className="scroll-mt-16 border-y-2 border-ink py-24 lg:py-32">
        <div className="mx-auto max-w-6xl px-5">
          <Reveal>
            <Eyebrow tone="grape">Privacy</Eyebrow>
            <H2>Parents get reassurance. Students keep their privacy.</H2>
          </Reveal>
          <div className="mt-12 grid gap-5 md:grid-cols-2">
            <Reveal>
              <div className="h-full rounded-[28px] border-2 border-ink bg-lime-soft p-8 shadow-[5px_5px_0_var(--color-ink)]">
                <div className="sticker bg-lime">Parents see, once a week</div>
                <ul className="mt-6 grid gap-4">
                  {["Whether your money will last", "Your top-up requests", "Meals last week, if you turn it on", "Healthy meals, if you turn it on"].map((t) => (
                    <li key={t} className="flex items-center gap-3 text-lg font-bold">
                      <span className="grid size-8 place-items-center rounded-full border-2 border-ink bg-lime"><Check className="size-4" strokeWidth={3} aria-hidden /></span>{t}
                    </li>
                  ))}
                </ul>
              </div>
            </Reveal>
            <Reveal delay={1}>
              <div className="h-full rounded-[28px] border-2 border-ink bg-ink p-8 text-white shadow-[5px_5px_0_var(--color-grape)]">
                <div className="sticker border-white bg-transparent text-white">Parents never see</div>
                <ul className="mt-6 grid gap-4">
                  {([[ReceiptText, "What you ordered"], [Store, "Which restaurant"], [MapPinOff, "Where you are"], [EyeOff, "When exactly you ate"]] as const).map(([I, t]) => (
                    <li key={t} className="flex items-center gap-3 text-lg font-bold">
                      <span className="grid size-8 place-items-center rounded-full border-2 border-white/80 bg-white/10"><I className="size-4" aria-hidden /></span>{t}
                    </li>
                  ))}
                </ul>
              </div>
            </Reveal>
          </div>
          <Reveal>
            <p className="mt-8 flex items-start gap-2 text-sm font-semibold text-ink-2">
              <ShieldCheck className="mt-0.5 size-4 shrink-0" aria-hidden />
              Enforced in the database, not just hidden in the app: the parent&apos;s view is built from last week&apos;s totals only, and your orders never ping their phone.
            </p>
          </Reveal>
        </div>
      </section>

      {/* Parents */}
      <section id="parents" className="scroll-mt-16 bg-pink-soft py-24 lg:py-32">
        <div className="mx-auto grid max-w-6xl items-center gap-14 px-5 lg:grid-cols-2">
          <Reveal>
            <Eyebrow tone="pink">For parents</Eyebrow>
            <H2>Send food money that stays food money.</H2>
            <ul className="mt-8 grid gap-4">
              {([
                [CalendarDays, "One monthly allowance by UPI", "Join from your child's invite link in a minute.", "sky"],
                [Gift, "Treats with a note", "For exam week, a birthday, or just because.", "pink"],
                [Trophy, "An optional healthy-streak bonus", "Paid automatically after every 5 healthy meals.", "lime"],
                [BellRing, "Top-up requests with a reason", "Approve or decline in one tap.", "sun"],
                [Sun, "A calm weekly note", "Instead of guessing on the phone every night.", "grape"],
              ] as const).map(([I, t, d, tone]) => (
                <li key={t} className="flex gap-4 rounded-2xl border-2 border-ink bg-surface p-3.5">
                  <Tile icon={I} tone={tone} size={42} />
                  <div><div className="font-extrabold">{t}</div><div className="text-[15px] text-ink-2">{d}</div></div>
                </li>
              ))}
            </ul>
          </Reveal>
          <Reveal delay={1} className="min-w-0">
            <div className="relative">
              <div aria-hidden className="absolute left-1/2 top-1/2 -z-10 size-96 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-ink bg-pink" />
              <Art src={ART.party} size={72} className="animate-float absolute -top-4 right-4 z-10 lg:right-16" />
              <Phone>{screens.parent}</Phone>
            </div>
          </Reveal>
        </div>
      </section>

      {/* FAQ */}
      <section className="mx-auto max-w-3xl px-5 py-24">
        <Reveal>
          <Eyebrow tone="sun">FAQ</Eyebrow>
          <h2 className="mt-4 font-display text-4xl font-extrabold tracking-tight">Questions</h2>
        </Reveal>
        <div className="mt-8 grid gap-3">
          {[
            ["How does the money work?", "Your parent adds a monthly food allowance, and you spend it on Swiggy Food and Instamart from inside WellFed. Payments are in test mode while we launch, so no real money moves yet."],
            ["Can my parent see what I eat?", "No. They get one check-in a week: whether your money will last the month, plus a meal count or healthy-meal count only if you switch those on. Dish names, restaurants, times and your exact balance stay with you unless you choose otherwise."],
            ["What counts as healthy?", "A balanced meal: enough protein and not a deep-fried calorie bomb. Mess meals are judged from the menu you snap or type."],
            ["Does my parent need to download anything?", "No. They open your invite link, create an account in a minute and pay by UPI."],
            ["Is it free?", "There's no charge to use WellFed right now. Payments run in test mode, so no real money moves yet."],
          ].map(([q, a]) => (
            <details key={q} className="group rounded-2xl border-2 border-ink bg-surface px-5 py-4 open:shadow-[4px_4px_0_var(--color-ink)]">
              <summary className="flex cursor-pointer list-none items-center justify-between gap-4 text-[17px] font-bold [&::-webkit-details-marker]:hidden">
                {q}
                <span className="grid size-8 shrink-0 place-items-center rounded-full border-2 border-ink bg-lime transition duration-200 group-open:rotate-45"><Plus className="size-4" strokeWidth={3} aria-hidden /></span>
              </summary>
              <p className="mt-3 leading-relaxed text-ink-2">{a}</p>
            </details>
          ))}
        </div>
      </section>

      {/* CTA */}
      <section className="px-5 pb-16">
        <Reveal>
          <div className="relative mx-auto max-w-6xl overflow-hidden rounded-[2.25rem] border-2 border-ink bg-grape px-6 py-16 text-center text-white shadow-[8px_8px_0_var(--color-ink)] sm:px-8 sm:py-20">
            <Art src={ART.thali} size={96} className="animate-float absolute -left-3 top-6 hidden -rotate-12 sm:block" />
            <Art src={dishArt("pizza")} size={80} className="animate-float absolute -right-2 bottom-6 hidden rotate-12 sm:block" delay={1.2} />
            <Art src={dishArt("momos")} size={64} className="animate-float absolute right-16 top-4 hidden md:block" delay={2.4} />
            <div className="relative">
              <LogoMark size={56} className="mx-auto" />
              <h2 className="mx-auto mt-7 max-w-2xl font-display text-[2.2rem] font-extrabold leading-[1.02] tracking-tight sm:text-6xl">Tonight&apos;s dinner, sorted. This month&apos;s money, sorted.</h2>
              <p className="mx-auto mt-4 max-w-md font-medium text-white/80">Set up in two minutes. Invite a parent when you&apos;re ready.</p>
              <Link href="/login?mode=signup" className="btn mt-8 h-14 px-8 text-base">Get started <ArrowRight className="size-5" aria-hidden /></Link>
            </div>
          </div>
        </Reveal>
      </section>

      <footer className="border-t-2 border-ink bg-surface">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-4 px-5 py-8 text-[13px] font-semibold text-muted sm:flex-row">
          <Wordmark size={24} />
          <p className="text-center">© 2026 WellFed · Made in Dehradun for hostel students · Payments in test mode</p>
          <p className="flex items-center gap-1.5 text-xs"><Sparkles className="size-3.5" aria-hidden />Food art: Microsoft Fluent Emoji (MIT)</p>
        </div>
      </footer>
    </div>
  );
}
