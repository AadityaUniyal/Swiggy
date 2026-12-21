import "server-only";
import { generateText } from "ai";
import { withAI } from "./ai";

// The parent's Sunday note. Built ONLY from the aggregates the student shares,
// so the model never sees what was eaten.
export type DigestInput = {
  student: string; parent: string; meals: number | null; mess: number | null; healthyPct: number | null;
  streak: number | null; balance: number | null; daysLeft: number; allowance: number | null; funded: number;
};

function rules(d: DigestInput) {
  const parts: string[] = [];
  if (d.meals != null) parts.push(`${d.student} logged ${d.meals} meals this week${d.mess ? `, ${d.mess} of them at the mess` : ""}.`);
  if (d.healthyPct != null) parts.push(d.healthyPct >= 60 ? `${d.healthyPct}% were healthy picks. Nice going.` : `${d.healthyPct}% were healthy; a healthy-streak bonus could nudge that up.`);
  if (!d.funded) {
    parts.push(`No allowance has gone out yet this month. Once you send it, ${d.student} can start ordering and you'll see how it's going here.`);
  } else if (d.balance != null) {
    const perDay = Math.floor(d.balance / Math.max(1, d.daysLeft));
    parts.push(perDay >= 120 ? `The allowance is on track: about ₹${perDay} a day for the next ${d.daysLeft} days.` : `Money is getting tight: about ₹${perDay} a day left. A small top-up would help.`);
  }
  return parts.join(" ") || `${d.student} keeps their meal details private this week, and that's okay. Everything is running normally.`;
}

export async function weeklyNote(d: DigestInput) {
  const ai = await withAI(async (e) => {
    const { text } = await generateText({
      model: e.model,
      abortSignal: AbortSignal.timeout(15_000),
      system:
        "Write a warm, reassuring 2-sentence weekly note to an Indian parent about their college child's eating, in simple English. " +
        "Use ONLY the numbers given; funded is rupees sent this month (0 means nothing sent yet, so do not talk about money running low); null means the student chose not to share it, so don't mention or guess it. " +
        "Never shame the student, never suggest monitoring more. Max 55 words. No greeting line, no sign-off.",
      prompt: JSON.stringify(d),
    });
    if (!text.trim()) throw new Error("empty");
    return text.trim();
  });
  return ai ? { note: ai.value, engine: ai.engine } : { note: rules(d), engine: "WellFed rules" };
}
