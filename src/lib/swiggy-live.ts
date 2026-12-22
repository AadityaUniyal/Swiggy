import "server-only";
import { createCipheriv, createDecipheriv, createHash, randomBytes } from "node:crypto";
import { cookies } from "next/headers";
import type { TraceEntry } from "./swiggy-mcp";

// Live Swiggy MCP (https://mcp.swiggy.com/builders/docs/).
// The student signs in to their own Swiggy account (OAuth 2.1 + PKCE, phone + OTP on
// Swiggy's page). WellFed keeps the token encrypted in an httpOnly cookie bound to the
// WellFed user: never in the database, never readable by the browser.
// WellFed only calls read-only tools (get_addresses, search_menu, search_products).
// Ordering stays in WellFed test mode: no Swiggy cart or order tool is ever called.

const BASE = "https://mcp.swiggy.com";
const TOKEN_COOKIE = "wf_sw";
const FLOW_COOKIE = "wf_sw_flow";

/* ---------- small crypto helpers ---------- */

const key = () => {
  const s = process.env.WELLFED_SIGNING_SECRET;
  if (!s) throw new Error("WELLFED_SIGNING_SECRET is missing");
  return createHash("sha256").update(`wellfed:swiggy:${s}`).digest();
};
function seal(data: unknown) {
  const iv = randomBytes(12);
  const c = createCipheriv("aes-256-gcm", key(), iv);
  const body = Buffer.concat([c.update(JSON.stringify(data), "utf8"), c.final()]);
  return Buffer.concat([iv, c.getAuthTag(), body]).toString("base64url");
}
function open<T>(sealed?: string): T | null {
  if (!sealed) return null;
  try {
    const raw = Buffer.from(sealed, "base64url");
    const d = createDecipheriv("aes-256-gcm", key(), raw.subarray(0, 12));
    d.setAuthTag(raw.subarray(12, 28));
    return JSON.parse(Buffer.concat([d.update(raw.subarray(28)), d.final()]).toString("utf8")) as T;
  } catch { return null; }
}
const cookieOpts = (path: string, maxAge: number) => ({ httpOnly: true, secure: process.env.NODE_ENV === "production", sameSite: "lax" as const, path, maxAge });

/* ---------- connection state ---------- */

export type SwiggyLink = { uid: string; access: string; refresh?: string; exp: number; addressId?: string; address?: string };

// Live Swiggy works on localhost now; a production URL needs Swiggy to allowlist its redirect URI.
export function swiggyAvailable(host: string | null) {
  return /^(localhost|127\.0\.0\.1)(:\d+)?$/.test(host ?? "") || process.env.SWIGGY_REDIRECT_APPROVED === "1";
}

export async function readLink(uid: string) {
  const link = open<SwiggyLink>((await cookies()).get(TOKEN_COOKIE)?.value);
  // Only the tag ("Home") is shown, never the address line with name and house number.
  return link && link.uid === uid ? { ...link, address: link.address?.split(" · ")[0] } : null;
}
export async function saveLink(link: SwiggyLink) {
  (await cookies()).set(TOKEN_COOKIE, seal(link), cookieOpts("/api", 30 * 86_400));
}
export async function clearLink() {
  (await cookies()).set(TOKEN_COOKIE, "", cookieOpts("/api", 0));
}

/* ---------- OAuth 2.1 + PKCE ---------- */

type Flow = { uid: string; verifier: string; state: string; clientId: string; redirect: string; next: string };
const clients = new Map<string, string>(); // redirect URI -> client_id from dynamic registration

async function clientIdFor(redirect: string) {
  const known = clients.get(redirect);
  if (known) return known;
  const res = await fetch(`${BASE}/auth/register`, {
    method: "POST", headers: { "Content-Type": "application/json" }, signal: AbortSignal.timeout(10_000),
    body: JSON.stringify({ client_name: "WellFed", redirect_uris: [redirect], grant_types: ["authorization_code", "refresh_token"], response_types: ["code"], token_endpoint_auth_method: "none", scope: "mcp:tools" }),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok || !data.client_id) throw new Error(`Swiggy registration failed (${res.status})`);
  clients.set(redirect, data.client_id);
  return data.client_id as string;
}

export async function startAuth(uid: string, origin: string, next = "/app/order") {
  const redirect = `${origin}/api/swiggy/callback`;
  const clientId = await clientIdFor(redirect);
  const verifier = randomBytes(32).toString("base64url");
  const challenge = createHash("sha256").update(verifier).digest("base64url");
  const state = randomBytes(16).toString("base64url");
  (await cookies()).set(FLOW_COOKIE, seal({ uid, verifier, state, clientId, redirect, next } satisfies Flow), cookieOpts("/api/swiggy", 600));
  const url = new URL(`${BASE}/auth/authorize`);
  Object.entries({ response_type: "code", client_id: clientId, redirect_uri: redirect, code_challenge: challenge, code_challenge_method: "S256", state, scope: "mcp:tools" })
    .forEach(([k, v]) => url.searchParams.set(k, v));
  return url.toString();
}

type TokenResponse = { access_token: string; refresh_token?: string; expires_in?: number };
const toLink = (uid: string, t: TokenResponse, prev?: SwiggyLink): SwiggyLink => ({
  uid, access: t.access_token, refresh: t.refresh_token && t.refresh_token !== t.access_token ? t.refresh_token : undefined,
  exp: Math.floor(Date.now() / 1000) + (t.expires_in ?? 432_000), addressId: prev?.addressId, address: prev?.address,
});

export async function finishAuth(uid: string, code: string, state: string) {
  const store = await cookies();
  const flow = open<Flow>(store.get(FLOW_COOKIE)?.value);
  store.set(FLOW_COOKIE, "", cookieOpts("/api/swiggy", 0));
  if (!flow || flow.uid !== uid || flow.state !== state) throw new Error("This Swiggy sign-in expired. Try connecting again.");
  const res = await fetch(`${BASE}/auth/token`, {
    method: "POST", headers: { "Content-Type": "application/json" }, signal: AbortSignal.timeout(10_000),
    body: JSON.stringify({ grant_type: "authorization_code", code, code_verifier: flow.verifier, redirect_uri: flow.redirect, client_id: flow.clientId }),
  });
  const t = await res.json().catch(() => ({}));
  if (!res.ok || !t.access_token) throw new Error("Swiggy didn't accept the sign-in. Try again.");
  const link = toLink(uid, t);
  await saveLink(await withAddress(link));
  return flow.next;
}

// Swiggy's refresh token rotates; with no separate refresh token the access token itself is used.
async function refreshLink(link: SwiggyLink) {
  const res = await fetch(`${BASE}/auth/token`, {
    method: "POST", headers: { "Content-Type": "application/json" }, signal: AbortSignal.timeout(10_000),
    body: JSON.stringify({ grant_type: "refresh_token", refresh_token: link.refresh ?? link.access }),
  });
  const t = await res.json().catch(() => ({}));
  if (!res.ok || !t.access_token) throw new SwiggyAuthError();
  const next = toLink(link.uid, t, link);
  await saveLink(next);
  return next;
}

/* ---------- minimal MCP client (Streamable HTTP, JSON-RPC) ---------- */

export class SwiggyAuthError extends Error { constructor() { super("Swiggy sign-in expired"); } }

type Rpc = { jsonrpc: "2.0"; id?: number; method: string; params?: unknown };
async function post(server: "food" | "im", token: string, msg: Rpc, sid?: string) {
  const res = await fetch(`${BASE}/${server}`, {
    method: "POST", signal: AbortSignal.timeout(20_000),
    headers: {
      "Content-Type": "application/json", Accept: "application/json, text/event-stream", Authorization: `Bearer ${token}`,
      "MCP-Protocol-Version": "2025-06-18", ...(sid ? { "Mcp-Session-Id": sid } : {}),
    },
    body: JSON.stringify(msg),
  });
  if (res.status === 401 || res.status === 419) throw new SwiggyAuthError();
  const session = res.headers.get("mcp-session-id") ?? sid;
  if (msg.id === undefined) return { session, result: undefined };
  const text = await res.text();
  if (!res.ok) throw new Error(`Swiggy ${server} ${res.status}`);
  // The reply is plain JSON or a short SSE stream: find the message with our id.
  const candidates = (res.headers.get("content-type") ?? "").includes("event-stream")
    ? text.split("\n").filter((l) => l.startsWith("data:")).map((l) => l.slice(5).trim())
    : [text];
  for (const c of candidates) {
    try {
      const m = JSON.parse(c);
      if (m.id === msg.id) {
        if (m.error) throw new Error(m.error.message ?? "Swiggy error");
        return { session, result: m.result };
      }
    } catch (e) { if (!(e instanceof SyntaxError)) throw e; }
  }
  throw new Error("Swiggy sent no reply");
}

type ToolResult = { structuredContent?: unknown; content?: { type: string; text?: string }[]; isError?: boolean };
// Per Swiggy's "Read tool results": prefer structuredContent, fall back to the JSON envelope.
function readToolData<T>(r: ToolResult): T {
  const s = r.structuredContent as { success?: boolean; error?: { message?: string }; data?: unknown } | undefined;
  const text = r.content?.find((b) => b.type === "text")?.text;
  let env: { success?: boolean; error?: { message?: string }; data?: unknown } | undefined;
  try { env = text ? JSON.parse(text) : undefined; } catch { /* prose summary */ }
  const failed = (p?: { success?: boolean; error?: unknown }) => p?.success === false && p?.error != null;
  if (r.isError || failed(s) || failed(env)) throw new Error(s?.error?.message ?? env?.error?.message ?? "Swiggy tool failed");
  const payload = s && Object.keys(s).length ? s : env;
  if (!payload) throw new Error("Swiggy returned no data");
  return ((payload as { data?: unknown }).data ?? payload) as T;
}

// One MCP session per server per request.
export function swiggySession(start: SwiggyLink) {
  let link = start;
  // Parallel calls share one handshake per server.
  const sessions: Partial<Record<"food" | "im", Promise<string>>> = {};
  const trace: TraceEntry[] = [];
  let id = 1;
  let refreshing: Promise<SwiggyLink> | null = null;

  function open(server: "food" | "im") {
    sessions[server] ??= (async () => {
      const init = await post(server, link.access, { jsonrpc: "2.0", id: id++, method: "initialize", params: { protocolVersion: "2025-06-18", capabilities: {}, clientInfo: { name: "WellFed", version: "1.0" } } });
      await post(server, link.access, { jsonrpc: "2.0", method: "notifications/initialized" }, init.session);
      return init.session ?? "";
    })();
    sessions[server].catch(() => delete sessions[server]);
    return sessions[server];
  }

  async function call<T>(server: "food" | "im", tool: string, args: Record<string, unknown>, retried = false): Promise<T> {
    const t0 = Date.now();
    const used = link.access;
    try {
      const sid = await open(server);
      const { result } = await post(server, link.access, { jsonrpc: "2.0", id: id++, method: "tools/call", params: { name: tool, arguments: args } }, sid || undefined);
      const data = readToolData<T>(result as ToolResult);
      const n = (data as { items?: unknown[]; products?: unknown[]; addresses?: unknown[] });
      const count = n.items?.length ?? n.products?.length ?? n.addresses?.length;
      trace.push({ server: server === "im" ? "instamart" : "food", tool, args: redact(args), resultSummary: count != null ? `${count} results` : "ok", ms: Date.now() - t0 });
      return data;
    } catch (e) {
      if (e instanceof SwiggyAuthError && !retried) {
        // Refresh once even when parallel calls fail together (the refresh token rotates).
        if (link.access === used) {
          refreshing ??= refreshLink(link).finally(() => { refreshing = null; });
          link = await refreshing;
        }
        delete sessions[server];
        return call(server, tool, args, true);
      }
      trace.push({ server: server === "im" ? "instamart" : "food", tool, args: redact(args), resultSummary: `failed: ${(e as Error).message}`, ms: Date.now() - t0 });
      throw e;
    }
  }
  return { call, trace, get link() { return link; } };
}
const redact = (a: Record<string, unknown>) => ("addressId" in a ? { ...a, addressId: "saved address" } : a);

type Addresses = { addresses: { id: string; addressLine: string; addressCategory?: string; addressTag?: string }[]; resolution?: { defaultAddressId?: string } };

// Pick the student's default saved Swiggy address (shown as a short label, never stored in our database).
async function withAddress(link: SwiggyLink): Promise<SwiggyLink> {
  try {
    const data = await swiggySession(link).call<Addresses>("food", "get_addresses", {});
    const a = data.addresses.find((x) => x.id === data.resolution?.defaultAddressId) ?? data.addresses[0];
    if (!a) return { ...link, addressId: undefined, address: undefined };
    return { ...link, addressId: a.id, address: (a.addressTag || a.addressCategory || "Saved address").slice(0, 24) };
  } catch { return link; }
}
