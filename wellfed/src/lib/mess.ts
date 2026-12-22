import "server-only";
import { generateText, Output } from "ai";
import { z } from "zod";
import { withAI } from "./ai";
import { allItems } from "./swiggy-mcp";
import { priceFees } from "./fees";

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
export type MessResult = z.infer<typeof MessVerdict> & { engine: string; addon_item?: { id: string; name: string; total: number }; needs_ocr?: boolean };

// Rough protein weight per dish. A thin dal barely counts; paneer, eggs or chicken do.
const STRONG_PROTEIN = /\b(rajma|chole|chana|paneer|egg|eggs|anda|chicken|fish|mutton|soya|soyabean|tofu|sprouts|lobia)\b/i;
const LIGHT_PROTEIN = /\b(dal|daal|moong|kadhi|curd|dahi|raita|milk)\b/i;
const VEG = /\b(sabzi|sabji|aloo|gobi|gobhi|bhindi|palak|mix veg|salad|beans|lauki|tori|cabbage|matar|baingan|karela|methi)\b/i;
const CARB = /\b(rice|roti|chapati|paratha|puri|naan|pulao|bread)\b/i;
const FRESH = /\b(salad|fruit|banana|curd|dahi|raita|sprouts)\b/i;
const JUNK = /\b(fried|pakora|pakoda|samosa|puri|bhature|maggi|noodles|fryums|papad|halwa|jalebi|gulab jamun)\b/i;
const POOR = /\b(watery|thin|patla|patli|cold|stale|burnt|bland|oily|undercooked|again)\b/i;

function rules(text: string): MessResult {
  const items = text.split(/[\n,+;]|\band\b/i).map((s) => s.trim()).filter(Boolean).slice(0, 12);
  // "dal (watery)" shows as "Dal": drop the quality words, then any brackets they leave empty.
  const display = items.map((i) => i.replace(new RegExp(POOR.source, "gi"), "").replace(/\(\s*\)|\[\s*\]/g, "").replace(/\s+/g, " ").trim() || i);
  let proteinPts = 0;
  for (const i of items) {
    const w = STRONG_PROTEIN.test(i) ? 2 : LIGHT_PROTEIN.test(i) ? 1 : 0;
    proteinPts += POOR.test(i) ? w / 2 : w; // a watery dal is half a dal
  }
  proteinPts = Math.floor(Math.min(proteinPts, 4));
  const veg = items.some((i) => VEG.test(i));
  const carbs = items.filter((i) => CARB.test(i)).length;
  const fresh = items.some((i) => FRESH.test(i));
  const junk = items.filter((i) => JUNK.test(i)).length;
  const poor = items.filter((i) => POOR.test(i)).length;
  let score = 3 + proteinPts + (veg ? 1 : 0) + (carbs ? 1 : 0) + (fresh ? 1 : 0) - junk - poor;
  score = Math.max(1, Math.min(10, score));
  const protein = proteinPts >= 3 ? "good" : proteinPts >= 1 ? "ok" : "low";
  const verdict = score >= 6 && protein !== "low" ? "eat" : score >= 4 ? "eat_plus" : "skip";
  const carbHeavy = carbs >= 2 && protein !== "good";
  const reason =
    verdict === "eat" ? (protein === "good" ? "Good protein and a full plate. Eat mess and save your allowance." : "Decent, balanced plate. Eat mess and save your allowance.")
    : verdict === "eat_plus" ? (carbHeavy || protein === "low" ? "Mostly carbs and not much protein. Eat mess, add a cheap protein side." : "Okay base, a bit thin. Eat mess and add something small.")
    : junk ? "Heavy, low-nutrition menu tonight. Worth ordering a proper meal." : "Not much nutrition here. Order a proper meal tonight.";
  return {
    items: display, score, protein, healthy: score >= 6 && protein !== "low", verdict, reason,
    addon: verdict === "eat_plus" ? "curd, eggs or sprouts" : undefined,
    engine: "WellFed rules",
  };
}

// Words that mark a line of OCR text as a dish (anything else on a menu board is noise).
const FOOD_WORDS = /\b(poha|idli|dosa|upma|khichdi|biryani|pulao|kheer|sambar|chutney|pickle|achar|rasam|dalia|paneer|kadai|korma|veg|thali|bhaji|pav|chana|kofta|manchurian|chowmein|soup|sevai)\b/i;

// Keep only the dish names from text read off a menu photo.
export function cleanOcr(raw: string) {
  return raw
    .split(/[\n,;|]+/)
    .map((l) => l.toLowerCase().replace(/[^a-z\s]/g, " ").replace(/\s+/g, " ").trim())
    .filter((l) => l.length >= 3 && l.length <= 40)
    .filter((l) => [STRONG_PROTEIN, LIGHT_PROTEIN, VEG, CARB, FRESH, JUNK, FOOD_WORDS].some((re) => re.test(l)))
    .slice(0, 10)
    .join(", ");
}

// Cheapest healthy-ish add-on to pair with an average mess meal.
function pickAddon(veg: boolean) {
  const m = allItems()
    .filter((i) => (!veg || i.veg) && i.price <= 150 && (i.protein >= 10 || i.tags.includes("protein")))
    .sort((a, b) => a.price - b.price)[0];
  return m ? { id: m.id, name: m.name, total: priceFees(m.server, m.price).total } : undefined;
}

export async function analyseMess(input: { text?: string; ocr?: string; image?: { data: string; mediaType: string }; veg: boolean }): Promise<MessResult> {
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
            : [{ type: "text", text: `Today's mess menu: ${[input.text, input.ocr && `(text read off a photo of the menu board, may contain OCR errors) ${input.ocr.slice(0, 1500)}`].filter(Boolean).join(" ")}` }],
        }],
        output: Output.object({ schema: MessVerdict }),
      });
      return output;
    },
    { vision: !!input.image },
  );
  // No vision AI and nothing read off the photo yet: ask the phone to read it (on-device OCR) and send the text.
  if (!ai && input.image && input.ocr === undefined && !input.text) {
    return { items: [], score: 1, protein: "low", healthy: false, verdict: "skip", reason: "", engine: "WellFed", needs_ocr: true };
  }
  // No AI available: score the typed menu plus whatever the phone read off the photo.
  const fallbackText = [input.text, input.ocr && cleanOcr(input.ocr)].filter(Boolean).join(", ");
  const base: MessResult = ai
    ? { ...ai.value, reason: ai.value.reason.slice(0, 160), engine: ai.engine }
    : fallbackText
      ? rules(fallbackText)
      : { items: [], score: 1, protein: "low", healthy: false, verdict: "skip", reason: "Couldn't make out the dishes in that photo. Try a closer, straight-on shot or type the menu.", engine: "WellFed rules" };
  return { ...base, addon_item: base.verdict === "eat_plus" ? pickAddon(input.veg) : undefined };
}
