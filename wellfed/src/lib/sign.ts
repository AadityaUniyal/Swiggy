import "server-only";
import { createHmac, randomUUID, timingSafeEqual } from "node:crypto";

const secret = () => {
  const s = process.env.WELLFED_SIGNING_SECRET;
  if (!s) throw new Error("WELLFED_SIGNING_SECRET is missing");
  return s;
};
const hmac = (text: string) => createHmac("sha256", secret()).update(text).digest("hex");

// Payload for public.record_signed: the database re-computes the HMAC, checks
// uid = auth.uid(), a 2-minute window and a single-use nonce.
export function signSpend(p: { uid: string; kind: "meal" | "mess"; amount: number; healthy: boolean | null; details: Record<string, unknown> }) {
  const payload = JSON.stringify({ ...p, nonce: randomUUID(), ts: Math.floor(Date.now() / 1000) });
  return { p_payload: payload, p_sig: hmac(payload) };
}

// Short-lived ticket handed to the browser (e.g. a mess-menu verdict), so the
// verdict can't be edited before it is logged.
export function makeTicket(data: Record<string, unknown>, ttlSec = 1800) {
  const body = Buffer.from(JSON.stringify({ ...data, exp: Math.floor(Date.now() / 1000) + ttlSec })).toString("base64url");
  return `${body}.${hmac(body)}`;
}

export function readTicket<T>(ticket: string): T | null {
  const [body, sig] = ticket.split(".");
  if (!body || !sig) return null;
  const want = Buffer.from(hmac(body));
  const got = Buffer.from(sig);
  if (want.length !== got.length || !timingSafeEqual(want, got)) return null;
  const data = JSON.parse(Buffer.from(body, "base64url").toString());
  return data.exp > Date.now() / 1000 ? (data as T) : null;
}
