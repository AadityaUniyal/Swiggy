import "server-only";
import { generateText, Output } from "ai";
import { z } from "zod";
import { withAI } from "./ai";
import { allItems, DELIVERY_FEE } from "./swiggy-mcp";

// "Mess or order?" The student snaps the mess menu board (or types it). WellFed
// reads it, scores it, and says whether eating mess is fine, fine with a cheap
// add-on, or worth skipping. Eating mess saves the allowance, so a decent mess
// meal is always the first recommendation.

export const MessVerdict = z.object({
  items: z.array(z.string()).max(12),
  score: z.number().int().min(1).max(10),
  protein: z.enum(["low", "ok", "good"]),
  healthy: z.boolean(),
  verdict: z.enum(["eat", "eat_plus", "skip"]),
  reason: z.string(),
  addon: z.string().optional(),
});
export type MessResult = z.infer<typeof MessVerdict> & { engine: string; addon_item?: { id: string; name: string; total: number } };

const PROTEIN = /\b(dal|daal|rajma|chole|chana|paneer|egg|anda|chicken|fish|soya|curd|dahi|moong|sprouts|kadhi|lobia)\b/i;
const VEG = /\b(sabzi|sabji|aloo|gobi|bhindi|palak|mix veg|salad|beans|lauki|tori|cabbage|matar)\b/i;
const CARB = /\b(rice|roti|chapati|paratha|puri|naan|pulao)\b/i;
const JUNK = /\b(fried|pakora|samosa|puri|bhature|maggi|noodles|fryums|papad)\b/i;

function rules(text: string): MessResult {
  const items = text.split(/[\n,+;]|\band\b/i).map((s) => s.trim()).filter(Boolean).slice(0, 12);
  const proteinHits = items.filter((i) => PROTEIN.test(i)).length;
  const veg = items.some((i) => VEG.test(i));
  const carb = items.some((i) => CARB.test(i));
  const junk = items.filter((i) => JUNK.test(i)).length;
  let score = 4 + Math.min(proteinHits, 2) * 2 + (veg ? 1 : 0) + (carb ? 1 : 0) - junk;
  score = Math.max(1, Math.min(10, score));
  const protein = proteinHits >= 2 ? "good" : proteinHits === 1 ? "ok" : "low";
  const verdict = score >= 7 ? "eat" : score >= 4 ? "eat_plus" : "skip";
  return {
    items, score, protein, healthy: score >= 6 && protein !== "low", verdict,
    reason: verdict === "eat" ? "Balanced plate with decent protein. Eat mess and save your allowance."
      : verdict === "eat_plus" ? "Okay base, but light on protein. Eat mess and add something small."
      : "Not much nutrition here. Order a proper meal tonight.",
    addon: verdict === "eat_plus" ? "curd, eggs or sprouts" : undefined,
    engine: "WellFed rules",
  };
}

// Cheapest healthy-ish add-on to pair with an average mess meal.
function pickAddon(veg: boolean) {
  const m = allItems()
    .filter((i) => (!veg || i.veg) && i.price <= 150 && (i.protein >= 10 || i.tags.includes("protein")))
    .sort((a, b) => a.price - b.price)[0];
  return m ? { id: m.id, name: m.name, total: m.price + DELIVERY_FEE[m.server] } : undefined;
}

export async function analyseMess(input: { text?: string; image?: { data: string; mediaType: string }; veg: boolean }): Promise<MessResult> {
  const system =
    "You judge an Indian college hostel mess meal for a student. Read the menu (from the photo or text), list the dishes, " +
    "score the meal 1-10 for nutrition and satisfaction, rate protein, and decide: 'eat' (good, eat mess and save money), " +
    "'eat_plus' (fine but add something small like curd/eggs/fruit, say what in 'addon'), or 'skip' (order instead). " +
    "Be warm and brief: 'reason' is one sentence under 110 characters. If the photo isn't a menu, return score 1, items [], verdict 'skip' and say so.";
  const ai = await withAI(
    async (e) => {
      const { output } = await generateText({
        model: e.model,
        abortSignal: AbortSignal.timeout(25_000),
        system,
        messages: [{
          role: "user",
          content: input.image
            ? [{ type: "text", text: `Today's mess menu photo. ${input.text ? `Student note: ${input.text}` : ""}` },
               { type: "image", image: input.image.data, mediaType: input.image.mediaType }]
            : [{ type: "text", text: `Today's mess menu: ${input.text}` }],
        }],
        output: Output.object({ schema: MessVerdict }),
      });
      return output;
    },
    { vision: !!input.image },
  );
  const base: MessResult = ai
    ? { ...ai.value, reason: ai.value.reason.slice(0, 160), engine: ai.engine }
    : input.text
      ? rules(input.text)
      : { items: [], score: 1, protein: "low", healthy: false, verdict: "skip", reason: "Couldn't read the photo. Type the menu instead.", engine: "WellFed rules" };
  return { ...base, addon_item: base.verdict === "eat_plus" ? pickAddon(input.veg) : undefined };
}
