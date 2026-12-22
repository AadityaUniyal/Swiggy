import "server-only";
import { makeTicket } from "./sign";
import { priceFees } from "./fees";
import { swiggySession, type SwiggyLink } from "./swiggy-live";
import type { PlanInput, PlanResult, Suggestion } from "./planner";

// Meal picks from the student's real Swiggy results (read-only tools only).
// Swiggy's search doesn't return nutrition, so kcal/protein are WellFed estimates
// from the dish name, and the cards say so.

type MenuItem = {
  name: string; price?: number; isVeg?: boolean; menu_item_id?: string | number; inStock?: boolean;
  restaurant_id?: string | number; restaurant_name?: string; imageUrl?: string; rating?: number | string; isBestseller?: boolean;
};
type Product = {
  displayName: string; brand?: string; inStock?: boolean; isAvail?: boolean; productId?: string;
  variations?: { spinId?: string; quantityDescription?: string; displayName?: string; price?: { mrp?: number; offerPrice?: number }; isInStockAndAvailable?: boolean; imageUrl?: string; sla?: { value?: number; unit?: string }; vegClassifier?: string }[];
};

// Menu names often end in square-bracket pack notes ("Fried Idli [ 3 pic]"). Round
// brackets stay: "(Half)" says what the price buys.
const dishName = (n: string) => n.replace(/\s*\[[^\]]*\]\s*$/, "").replace(/\s+/g, " ").trim() || n;

// What a mood means as real Swiggy searches.
const QUERIES: { words: RegExp; food: (veg: boolean) => string[]; im?: string[]; label: string }[] = [
  { words: /\b(stock|grocer\w*|room|fruits?|instamart)\b/, food: () => [], im: ["fruits", "curd", "eggs"], label: "room stock-up" },
  { words: /\b(sick|fever|cold|stomach|light|unwell|acidity)\b/, food: () => ["khichdi", "idli"], label: "something light" },
  { words: /\b(gym|protein|workout|muscle)\b/, food: (v) => (v ? ["paneer bowl", "soya"] : ["grilled chicken bowl", "egg curry"]), label: "high protein" },
  { words: /\b(exams?|study|studying|late|midnight|late-night)\b/, food: () => ["maggi", "sandwich"], im: ["makhana"], label: "late-night study fuel" },
  { words: /\b(crav\w*|treat|pizza|burger|biryani|cheat|party)\b/, food: () => ["biryani", "pizza"], label: "a treat" },
  { words: /\b(breakfast|morning)\b/, food: () => ["poha", "idli"], label: "breakfast" },
  { words: /\b(home|ghar|mom|maa|homesick)\b/, food: () => ["rajma chawal", "dal chawal"], label: "home-style food" },
  { words: /\b(mess|hungry|starv\w*|filling|full|dinner|lunch)\b/, food: () => ["thali", "dal rice"], label: "a proper filling meal" },
];

// Rough per-dish estimates, first match wins.
const EST: [RegExp, number, number][] = [
  [/chicken.*biryani|biryani.*chicken/, 820, 32], [/biryani|pulao/, 760, 16], [/pizza/, 800, 22], [/burger/, 750, 18],
  [/fries|pakora|samosa|chips|kachori|bhature/, 700, 9], [/maggi|noodle|chowmein/, 560, 11], [/momo/, 420, 12],
  [/khichdi/, 480, 16], [/idli|dosa|uttapam/, 420, 11], [/poha|upma/, 360, 9], [/sandwich/, 450, 14],
  [/grilled chicken|chicken bowl|tandoori chicken/, 580, 36], [/chicken/, 680, 32], [/fish/, 600, 30], [/egg|anda|omelette/, 560, 22],
  [/soya/, 520, 28], [/paneer/, 660, 24], [/thali/, 720, 20], [/rajma|chole|dal|kadhi/, 620, 18],
  [/salad|sprout/, 400, 15], [/paratha|kulcha/, 620, 13], [/roll|wrap/, 560, 17],
];
const JUNK = /fried|fries|burger|pizza|crispy|pakora|samosa|chips|cola|coke|pepsi|pastry|parcel|puff|sour cream|cake|brownie|waffle|chocolate|shake|ice cream|kachori|bhature|nachos|cheese burst/;
const GOOD_GROCERY = /fruit|banana|apple|orange|curd|dahi|paneer|egg|milk|oats|makhana|peanut|sprout|tofu|chana|dal|yogurt/;

function estimate(name: string) {
  const n = name.toLowerCase();
  const [, kcal, protein] = EST.find(([re]) => re.test(n)) ?? [null, 600, 14];
  return { kcal, protein, healthy: !JUNK.test(n) && protein >= 15 && kcal <= 750 };
}

// Some Swiggy APIs return paise; a ₹50,000 plate of rajma is not real.
const rupees = (p?: number) => (p == null ? null : Math.round(p > 5000 ? p / 100 : p));
// Swiggy's image CDN resizes on request: ask for a small thumbnail, not the 1,400 px original.
const thumb = (u?: string) => {
  if (!u || !/^https:\/\//.test(u)) return undefined;
  return u.includes("/image/upload/") && !/\/image\/upload\/[a-z]{1,2}_/.test(u) ? u.replace("/image/upload/", "/image/upload/fl_lossy,f_auto,q_auto,w_240,h_240,c_fill/") : u;
};

export async function planLive(input: PlanInput, link: SwiggyLink, uid: string): Promise<PlanResult> {
  const text = input.request.toLowerCase();
  const intents = QUERIES.filter((q) => q.words.test(text));
  const typed = input.request.replace(/[^\p{L}\p{N} ,&'-]/gu, "").trim().slice(0, 60);
  const foodQ = intents.length ? [...new Set(intents.flatMap((i) => i.food(input.veg)))].slice(0, 2) : [typed || "thali"];
  const imQ = [...new Set(intents.flatMap((i) => i.im ?? []))].slice(0, 2);
  const at = link.addressId ? { addressId: link.addressId } : {};

  const s = swiggySession(link);
  const results = await Promise.allSettled([
    ...foodQ.map((query) => s.call<{ items?: MenuItem[] }>("food", "search_menu", { query, ...at, ...(input.veg ? { vegFilter: 1 } : {}) })),
    ...imQ.map((query) => s.call<{ products?: Product[] }>("im", "search_products", { query, ...at })),
  ]);
  // Every call failed: let the caller decide (auth expired vs Swiggy down).
  const firstErr = results.find((r) => r.status === "rejected");
  if (results.every((r) => r.status === "rejected") && firstErr?.status === "rejected") throw firstErr.reason;

  // Dislikes from the profile, plus "not spicy" / "no onion" style words in the request.
  const negated = [...text.matchAll(/\b(?:not|no|without)\s+([a-z]{3,})/g)].map((m) => m[1]);
  const words = [...(input.dislikes ?? "").toLowerCase().split(/[,;/]+|\band\b/).map((w) => w.trim()).filter((w) => w.length > 2), ...negated];
  // For a treat, the craving itself matters more than nutrition.
  const craving = /\b(crav\w*|treat|cheat|party)\b/.test(text);
  const named = [...foodQ, ...imQ].flatMap((q) => q.split(/\s+/)).filter((w) => w.length > 3);
  const healthW = craving ? 0.5 : 3;
  const pool: (Suggestion & { score: number; shop: string })[] = [];
  const seen = new Set<string>();

  for (const r of results) {
    if (r.status !== "fulfilled") continue;
    for (const it of (r.value as { items?: MenuItem[] }).items ?? []) {
      const price = rupees(it.price);
      const key = `f-${it.restaurant_id}-${it.menu_item_id ?? it.name}`;
      if (price == null || it.inStock === false || seen.has(key)) continue;
      if (input.veg && it.isVeg === false) continue;
      seen.add(key);
      const e = estimate(it.name);
      const f = priceFees("food", price);
      pool.push({
        id: key, name: dishName(it.name), vendor: it.restaurant_name ?? "Swiggy restaurant", server: "food", price, fee: f.fee, total: f.total, fees: { lines: f.lines, nudge: f.nudge },
        veg: it.isVeg ?? false, kcal: e.kcal, protein: e.protein, eta: 0, healthy: e.healthy, why: "",
        image: thumb(it.imageUrl), rating: Number(it.rating) || undefined, live: true, restaurantId: it.restaurant_id != null ? String(it.restaurant_id) : undefined,
        score: (e.healthy ? healthW : 0) + (named.some((w) => it.name.toLowerCase().includes(w)) ? 2 : 0) + (it.isBestseller ? 1 : 0) + (Number(it.rating) || 3.8) - price / 250, shop: String(it.restaurant_id ?? it.restaurant_name),
      });
    }
    for (const p of (r.value as { products?: Product[] }).products ?? []) {
      const v = p.variations?.find((x) => x.isInStockAndAvailable !== false) ?? p.variations?.[0];
      const price = rupees(v?.price?.offerPrice ?? v?.price?.mrp);
      const key = `im-${v?.spinId ?? p.productId ?? p.displayName}`;
      if (!v || price == null || p.inStock === false || p.isAvail === false || seen.has(key)) continue;
      const veg = v.vegClassifier ? !/non/i.test(v.vegClassifier) : !/egg|chicken|fish/i.test(p.displayName);
      if (input.veg && !veg) continue;
      seen.add(key);
      const name = [p.displayName, v.quantityDescription].filter(Boolean).join(" · ");
      const healthy = GOOD_GROCERY.test(p.displayName.toLowerCase()) && !JUNK.test(p.displayName.toLowerCase());
      const f = priceFees("instamart", price);
      pool.push({
        id: key, name, vendor: "Instamart", server: "instamart", price, fee: f.fee, total: f.total, fees: { lines: f.lines, nudge: f.nudge },
        why: "", veg, kcal: 0, protein: 0, eta: v.sla?.unit && /min/i.test(v.sla.unit) ? Number(v.sla.value) || 0 : 0, healthy,
        image: thumb(v.imageUrl), live: true, score: (healthy ? healthW : 0) + (named.some((w) => p.displayName.toLowerCase().includes(w)) ? 2 : 0) + 3.8 - price / 250, shop: `im-${(p.brand || p.displayName.split(" ")[0]).toLowerCase()}`,
      });
    }
  }

  const label = intents[0]?.label ?? `“${typed}”`;
  const fits = pool.filter((x) => x.total <= input.budget && !words.some((w) => x.name.toLowerCase().includes(w))).sort((a, b) => b.score - a.score);
  // Three picks from three different places when possible, and at most one
  // Instamart pack when there is real food to show too.
  const hasFood = fits.some((x) => x.server === "food");
  const ok = (x: (typeof fits)[number], picked: typeof fits) =>
    !(hasFood && x.server === "instamart" && picked.some((p) => p.server === "instamart"));
  const picked: typeof fits = [];
  const n = input.count ?? 3;
  for (const x of fits) if (picked.length < n && ok(x, picked) && !picked.some((p) => p.shop === x.shop)) picked.push(x);
  for (const x of fits) if (picked.length < n && ok(x, picked) && !picked.includes(x)) picked.push(x);
  for (const x of fits) if (picked.length < n && !picked.includes(x)) picked.push(x);

  const suggestions: Suggestion[] = picked.map((p) => {
    const x: Suggestion = { ...p };
    delete (x as Partial<typeof p>).score;
    delete (x as Partial<typeof p>).shop;
    const why = [
      `Live on Swiggy for ${label}`,
      x.rating ? `${x.rating}★` : null,
      x.server === "food" ? (x.healthy ? `about ${x.protein} g protein (est.)` : "a treat, fits your budget") : x.healthy ? "good to keep in the room" : null,
    ].filter(Boolean).join(" · ");
    const ticket = makeTicket({ uid, kind: "swiggy", name: x.name, vendor: x.vendor, server: x.server, price: x.price, fee: x.fee, healthy: x.healthy, kcal: x.kcal, protein: x.protein, eta: x.eta }, 1800);
    return { ...x, why, ticket };
  });

  return {
    suggestions,
    note: suggestions.length ? `Real dishes that deliver to your ${link.address ?? "Swiggy address"}, picked for your budget.` : `Nothing on Swiggy fits under ₹${input.budget} right now. Try a higher budget.`,
    trace: s.trace, engine: "Swiggy live", source: "swiggy", address: link.address,
  };
}
