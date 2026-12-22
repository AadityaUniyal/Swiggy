// Everything a student actually pays on top of the menu price, in one place.
// The planner, the live picks, the order API and the mess add-on all price
// through here, so the number on the card is the number charged.
//
// These are estimates shaped like Swiggy's checkout (delivery, platform fee,
// small-order fee, late-night surcharge). Real fees vary by city, distance,
// restaurant and Swiggy One, so the app labels them "est.".

export type Server = "food" | "instamart";

export const DELIVERY_FEE = { food: 25, instamart: 15 } as const;
const PLATFORM_FEE = { food: 10, instamart: 0 } as const;
// Below this item total Swiggy adds a small-order fee.
export const SMALL_ORDER = { food: { under: 149, fee: 20 }, instamart: { under: 99, fee: 15 } } as const;
const LATE_NIGHT = { food: 15, instamart: 0 } as const; // 11 pm to 6 am IST
// Joining a hostel run: one rider trip to the gate is shared, so the joiner pays a smaller
// delivery share and no small-order fee (their items ride in the run's combined drop).
export const POOL_DELIVERY = 10;

export type FeeLine = { key: "delivery" | "platform" | "small" | "night"; label: string; amount: number };
export type Fees = {
  lines: FeeLine[];
  fee: number;   // all fees together
  total: number; // price + fee
  // Set when the small-order fee applies: how much more food would skip it.
  nudge?: { more: number; saves: number };
};

function istHour(d: Date) {
  return Number(d.toLocaleString("en-US", { hour: "numeric", hour12: false, timeZone: "Asia/Kolkata" })) % 24;
}

export function priceFees(server: Server, price: number, now = new Date(), opts: { pooled?: boolean } = {}): Fees {
  const lines: FeeLine[] = [{ key: "delivery", label: opts.pooled ? "Delivery, shared run" : "Delivery", amount: opts.pooled ? POOL_DELIVERY : DELIVERY_FEE[server] }];
  if (PLATFORM_FEE[server]) lines.push({ key: "platform", label: "Platform fee", amount: PLATFORM_FEE[server] });
  const small = SMALL_ORDER[server];
  const smallFee = !opts.pooled && price < small.under;
  if (smallFee) lines.push({ key: "small", label: "Small-order fee", amount: small.fee });
  const h = istHour(now);
  if (LATE_NIGHT[server] && (h >= 23 || h < 6)) lines.push({ key: "night", label: "Late-night fee", amount: LATE_NIGHT[server] });
  const fee = lines.reduce((s, l) => s + l.amount, 0);
  return {
    lines, fee, total: price + fee,
    nudge: smallFee ? { more: small.under - price, saves: small.fee } : undefined,
  };
}
