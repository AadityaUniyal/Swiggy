import "server-only";
import { createGroq } from "@ai-sdk/groq";
import { createGoogleGenerativeAI } from "@ai-sdk/google";
import type { LanguageModel } from "ai";

// AI providers, tried in order. Each is used only if its key is configured:
//   1. Groq     (GROQ_API_KEY)                       fast, free tier, text + tools
//   2. Gemini   (GOOGLE_GENERATIVE_AI_API_KEY)        free tier, text + images
//   3. Vercel AI Gateway (AI_GATEWAY_API_KEY, or VERCEL_OIDC_TOKEN with AI_GATEWAY=on)
// If none works, callers fall back to deterministic rules, so the app never breaks.
export type Engine = { name: string; model: LanguageModel; vision: boolean };

export function engines({ vision = false } = {}): Engine[] {
  const list: Engine[] = [];
  if (process.env.GROQ_API_KEY) {
    const groq = createGroq({ apiKey: process.env.GROQ_API_KEY });
    list.push({ name: "Groq", model: groq(process.env.GROQ_MODEL || "llama-3.3-70b-versatile"), vision: false });
  }
  if (process.env.GOOGLE_GENERATIVE_AI_API_KEY) {
    const google = createGoogleGenerativeAI({ apiKey: process.env.GOOGLE_GENERATIVE_AI_API_KEY });
    list.push({ name: "Gemini", model: google(process.env.GEMINI_MODEL || "gemini-2.5-flash"), vision: true });
  }
  // The gateway needs credit on the Vercel account; OIDC alone isn't enough, so opt in explicitly.
  if (process.env.AI_GATEWAY_API_KEY || (process.env.VERCEL_OIDC_TOKEN && process.env.AI_GATEWAY === "on")) {
    list.push({ name: "Claude (AI Gateway)", model: process.env.AI_MODEL || "anthropic/claude-sonnet-5.5", vision: true });
  }
  return vision ? list.filter((e) => e.vision) : list;
}

// Run `fn` with the first engine that succeeds. Returns null if none is configured or all fail.
export async function withAI<T>(fn: (e: Engine) => Promise<T>, opts: { vision?: boolean } = {}): Promise<{ value: T; engine: string } | null> {
  for (const e of engines(opts)) {
    try {
      return { value: await fn(e), engine: e.name };
    } catch (err) {
      console.warn(`[ai] ${e.name} failed: ${(err as Error).message.slice(0, 200)}`);
    }
  }
  return null;
}
