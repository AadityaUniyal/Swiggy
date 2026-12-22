// Hostel gate times. Everything is in IST and in minutes after midnight.
// A gate is treated as closed from its closing time until 6 am.

const REOPEN = 6 * 60;
// Typical delivery time when Swiggy doesn't give one (live search has none).
export const DEFAULT_ETA = 35;

export type GateCheck = { state: "ok" | "tight" | "late"; arrive: string; gate: string; closedNow: boolean };

function istMinutes(d: Date) {
  const [h, m] = d.toLocaleString("en-GB", { hour: "2-digit", minute: "2-digit", hour12: false, timeZone: "Asia/Kolkata" }).split(":").map(Number);
  return (h % 24) * 60 + m;
}

function closed(min: number, gate: number) {
  return gate >= REOPEN ? min >= gate || min < REOPEN : min >= gate && min < REOPEN;
}

export function clock(min: number) {
  const m = ((min % 1440) + 1440) % 1440;
  const h = Math.floor(m / 60), mm = m % 60;
  return `${h % 12 || 12}:${String(mm).padStart(2, "0")} ${h < 12 ? "am" : "pm"}`;
}

// curfew is the profile's "HH:MM" or "HH:MM:SS". Null when no gate time is set.
export function gateCheck(eta: number | undefined, curfew: string | null | undefined, now = new Date()): GateCheck | null {
  if (!curfew) return null;
  const [h, m] = curfew.split(":").map(Number);
  if (!Number.isFinite(h) || !Number.isFinite(m)) return null;
  const gate = h * 60 + m;
  const start = istMinutes(now);
  const arrive = (start + (eta || DEFAULT_ETA)) % 1440;
  const late = closed(arrive, gate);
  const closedNow = late && closed(start, gate);
  // Within 15 minutes of the gate closing counts as cutting it close.
  const tight = !late && closed((arrive + 15) % 1440, gate);
  return { state: late ? "late" : tight ? "tight" : "ok", arrive: clock(arrive), gate: clock(gate), closedNow };
}

// Picks that would reach the gate after it closes go to the end, order otherwise kept.
export function byGate<T extends { eta?: number }>(list: T[], curfew: string | null | undefined, now = new Date()): T[] {
  if (!curfew) return list;
  const rank = (s: T) => ({ ok: 0, tight: 1, late: 2 })[gateCheck(s.eta, curfew, now)?.state ?? "ok"];
  return list.map((s, i) => ({ s, i, r: rank(s) })).sort((a, b) => a.r - b.r || a.i - b.i).map((x) => x.s);
}
