import "server-only";
import { cacheLife } from "next/cache";
import { generateText } from "ai";
import { withAI } from "./ai";
import type { MoneyStatus } from "./types";

// The parent's weekly note. Built ONLY from what the student shares about the last full week, plus
// the money status, so the model never sees what, where or when anyone ate.
export type DigestInput = {
  student: string; parent: string; week: string; meals: number | null; mess: number | null; healthy: number | null;
  money: MoneyStatus; balance: number | null; daysLeft: number; funded: number;
};

function rules(d: DigestInput) {
  const parts: string[] = [];
  if (d.meals != null) parts.push(`${d.student} logged ${d.meals} meals last week${d.mess ? `, ${d.mess} of them at the mess` : ""}.`);
  if (d.healthy != null) {
    parts.push(d.healthy === 0 ? `A healthy-streak bonus is a gentle way to cheer on better picks.`
      : d.meals != null ? `${d.healthy} were healthy picks. Nice going.`
      : `${d.student} picked ${d.healthy} healthy meal${d.healthy === 1 ? "" : "s"} last week. Nice going.`);
  }
  if (d.money === "waiting") parts.push(`No allowance has gone out yet this month. Once you send it, ${d.student} can start ordering.`);
  else if (d.money === "on_track") parts.push(`The allowance looks set to last the month.`);
  else parts.push(`Money is getting tight with ${d.daysLeft} days to go. A small top-up would help.`);
  return parts.join(" ");
}

export async function weeklyNote(d: DigestInput) {
  "use cache";
  // Same week, same numbers, same note: written once rather than on every visit.
  cacheLife("days");
  const ai = await withAI(async (e) => {
    const { text } = await generateText({
      model: e.model,
      abortSignal: AbortSignal.timeout(15_000),
      system:
        "Write a warm, reassuring 2-sentence weekly note to an Indian parent about their college child, in simple English. " +
        "Use ONLY the facts given. meals, mess and healthy are counts for last week; null means the student keeps it private, so never mention, hint at or guess it, and never mention privacy or sharing. " +
        "money is 'on_track', 'tight', 'low' or 'waiting' (nothing sent yet this month). balance is rupees left, or null if private. " +
        "Never shame the student, never suggest monitoring or asking for more detail. Max 55 words. No greeting line, no sign-off.",
      prompt: JSON.stringify(d),
    });
    if (!text.trim()) throw new Error("empty");
    return text.trim();
  });
  return ai ? { note: ai.value, engine: ai.engine } : { note: rules(d), engine: "WellFed rules" };
}
