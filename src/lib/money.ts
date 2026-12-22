export const inr = (n: number) => "₹" + Math.round(n).toLocaleString("en-IN");

const ist = (d = new Date()) => new Date(d.toLocaleString("en-US", { timeZone: "Asia/Kolkata" }));

// Days left in the current month in India, counting today.
export function daysLeftInMonth(now = new Date()) {
  const t = ist(now);
  const last = new Date(t.getFullYear(), t.getMonth() + 1, 0).getDate();
  return last - t.getDate() + 1;
}

// How much the student can spend per day and still last till month end.
export const safePerDay = (balance: number, days = daysLeftInMonth()) => Math.max(0, Math.floor(balance / Math.max(1, days)));

// The calendar day in India, as YYYY-MM-DD.
export const istDay = (d: Date | string | number) => new Date(d).toLocaleDateString("en-CA", { timeZone: "Asia/Kolkata" });

// Today's budget. It's fixed at the start of the day: the balance before today's orders, spread over the
// days left. Spending lowers what's left today once, not twice. Every screen uses this one number.
export function todayBudget(balance: number, ledger: { kind: string; amount: number; created_at: string }[], now = new Date()) {
  const days = daysLeftInMonth(now);
  const today = istDay(now);
  const spent = ledger.filter((e) => e.kind === "meal" && istDay(e.created_at) === today).reduce((s, e) => s - e.amount, 0);
  const budget = safePerDay(balance + spent, days);
  return { days, spent, budget, left: Math.max(0, budget - spent), tomorrow: safePerDay(balance, Math.max(1, days - 1)) };
}

type Spend = { kind: string; amount: number; created_at: string };

// Average daily food spend over the last `days` days (ordered meals only).
export function avgDailySpend(ledger: Spend[], days = 7, now = Date.now()) {
  const since = now - days * 86_400_000;
  const spent = ledger.filter((e) => e.kind === "meal" && Date.parse(e.created_at) >= since).reduce((s, e) => s - e.amount, 0);
  return spent / days;
}

// When does the money run out at the current pace? null = it lasts the month (or no spending yet).
export function forecast(balance: number, ledger: Spend[], now = new Date()) {
  const pace = avgDailySpend(ledger, 7, now.getTime());
  const daysLeft = daysLeftInMonth(now);
  if (pace <= 0) return { pace: 0, lasts: true, runOut: null as Date | null, daysLeft };
  const days = Math.floor(balance / pace);
  const runOut = new Date(now.getTime() + days * 86_400_000);
  // Short by less than half a day's spend at month end still counts as on track.
  return { pace, lasts: balance >= pace * (daysLeft - 0.5), runOut, daysLeft };
}

// Spend per day for the last n days, oldest first (for the wallet chart).
export function dailySeries(ledger: Spend[], n = 14, now = new Date()) {
  const today = ist(now);
  today.setHours(0, 0, 0, 0);
  return Array.from({ length: n }, (_, i) => {
    const start = new Date(today.getTime() - (n - 1 - i) * 86_400_000);
    const end = start.getTime() + 86_400_000;
    const spent = ledger.filter((e) => {
      if (e.kind !== "meal") return false;
      const t = ist(new Date(e.created_at)).getTime();
      return t >= start.getTime() && t < end;
    }).reduce((s, e) => s - e.amount, 0);
    return { date: start, spent };
  });
}

export function timeAgo(iso: string, now = Date.now()) {
  const s = Math.max(0, (now - Date.parse(iso)) / 1000);
  if (s < 60) return "just now";
  if (s < 3600) return `${Math.floor(s / 60)} min ago`;
  if (s < 86400) return `${Math.floor(s / 3600)} h ago`;
  if (s < 172800) return "yesterday";
  return new Date(iso).toLocaleDateString("en-IN", { day: "numeric", month: "short" });
}

export const shortDate = (d: Date) => d.toLocaleDateString("en-IN", { day: "numeric", month: "short" });

export function greeting(now = new Date(), role: "student" | "parent" = "student") {
  const h = ist(now).getHours();
  if (role === "parent") return h < 5 ? "Hello" : h < 12 ? "Good morning" : h < 17 ? "Good afternoon" : "Good evening";
  return h < 5 ? "Up late" : h < 12 ? "Good morning" : h < 17 ? "Good afternoon" : h < 22 ? "Good evening" : "Late-night hunger";
}

// Money as a parent sees it by default: will the allowance last the month? Same test as the student's home
// screen (public._money_status in SQL), so both sides always agree.
export const MONEY_STATUS = {
  on_track: { label: "On track", tone: "bg-lime", line: (n: string) => `${n}'s allowance should last the month.` },
  tight: { label: "Getting tight", tone: "bg-sun", line: (n: string) => `At this pace, ${n} may run short before the month ends.` },
  low: { label: "Needs a top-up", tone: "bg-pink", line: (n: string) => `${n} is almost out for this month.` },
  waiting: { label: "Waiting for allowance", tone: "bg-sunken", line: () => "Nothing has been sent yet this month." },
} as const;

// "14–20 Dec", or "28 Dec – 3 Jan" across months. Dates are YYYY-MM-DD in India.
export function weekRange(start: string, end: string) {
  const d = (s: string) => new Date(`${s}T12:00:00+05:30`);
  const [a, b] = [d(start), d(end)];
  const day = (x: Date) => x.toLocaleDateString("en-IN", { day: "numeric", timeZone: "Asia/Kolkata" });
  const dm = (x: Date) => x.toLocaleDateString("en-IN", { day: "numeric", month: "short", timeZone: "Asia/Kolkata" });
  return a.getMonth() === b.getMonth() ? `${day(a)}–${dm(b)}` : `${dm(a)} – ${dm(b)}`;
}
