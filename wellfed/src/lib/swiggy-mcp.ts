import "server-only";

// Swiggy MCP adapter.
//
// Tool names follow Swiggy's published MCP reference
// (https://mcp.swiggy.com/builders/docs/reference/): the Food server's
// search_restaurants / search_menu / update_food_cart / place_food_order and
// Instamart's search_products / checkout. This module serves a local stub with
// the same shape. The real servers (mcp.swiggy.com/food and /im) are self-serve
// on http://localhost: each user signs in to Swiggy with OAuth 2.1 + PKCE
// (phone + OTP), and production redirect URIs need Swiggy's approval. To go
// live: replace `run` with an MCP client using that user's token.
//
// Restaurant names, prices and nutrition numbers are fictional demo data.

export type ServerName = "food" | "instamart";

export type Meal = {
  id: string;
  server: ServerName;
  vendor: string;
  name: string;
  price: number; // INR incl. packaging
  veg: boolean;
  kcal: number;
  protein: number; // grams
  tags: string[];
  eta: number; // minutes
};

// "Healthy" = a balanced meal: enough protein, not a calorie bomb, not fried junk.
export const isHealthy = (m: Meal) => m.protein >= 15 && m.kcal <= 750 && !m.tags.includes("fried");

const FOOD: Meal[] = [
  { id: "f-dal", server: "food", vendor: "Ghar Ka Khana", name: "Dal tadka, jeera rice, roti & salad", price: 149, veg: true, kcal: 610, protein: 19, tags: ["home-style", "dinner", "filling"], eta: 28 },
  { id: "f-rajma", server: "food", vendor: "Ghar Ka Khana", name: "Rajma chawal bowl with curd", price: 139, veg: true, kcal: 640, protein: 21, tags: ["home-style", "filling", "comfort"], eta: 28 },
  { id: "f-paneer", server: "food", vendor: "Pahadi Rasoi", name: "Paneer bhurji, 3 roti & salad", price: 179, veg: true, kcal: 690, protein: 27, tags: ["protein", "dinner", "filling"], eta: 32 },
  { id: "f-khichdi", server: "food", vendor: "Pahadi Rasoi", name: "Moong dal khichdi with ghee & papad", price: 119, veg: true, kcal: 480, protein: 16, tags: ["light", "home-style", "sick", "comfort"], eta: 30 },
  { id: "f-chole", server: "food", vendor: "Doon Dhaba", name: "Chole with 2 kulche", price: 129, veg: true, kcal: 720, protein: 18, tags: ["filling", "spicy"], eta: 25 },
  { id: "f-thali", server: "food", vendor: "Doon Dhaba", name: "Mini veg thali (2 sabzi, dal, rice, roti)", price: 169, veg: true, kcal: 700, protein: 20, tags: ["home-style", "filling", "dinner"], eta: 30 },
  { id: "f-egg", server: "food", vendor: "Anda Junction", name: "Egg curry with 3 roti", price: 139, veg: false, kcal: 620, protein: 24, tags: ["protein", "dinner", "spicy"], eta: 24 },
  { id: "f-chk-bowl", server: "food", vendor: "Fit Tiffin", name: "Grilled chicken rice bowl", price: 219, veg: false, kcal: 590, protein: 36, tags: ["protein", "gym", "light"], eta: 35 },
  { id: "f-chk-curry", server: "food", vendor: "Doon Dhaba", name: "Home-style chicken curry, rice & roti", price: 229, veg: false, kcal: 740, protein: 34, tags: ["protein", "filling", "dinner"], eta: 33 },
  { id: "f-soya", server: "food", vendor: "Fit Tiffin", name: "Soya chunk & veggie protein bowl", price: 169, veg: true, kcal: 520, protein: 30, tags: ["protein", "gym", "light"], eta: 35 },
  { id: "f-idli", server: "food", vendor: "Udupi Corner", name: "Idli sambar (4) with chutney", price: 99, veg: true, kcal: 390, protein: 12, tags: ["light", "breakfast", "sick"], eta: 22 },
  { id: "f-poha", server: "food", vendor: "Udupi Corner", name: "Poha with sprouts & chai", price: 79, veg: true, kcal: 360, protein: 11, tags: ["light", "breakfast", "cheap"], eta: 20 },
  { id: "f-momos", server: "food", vendor: "Momo Mountain", name: "Veg steamed momos (10)", price: 119, veg: true, kcal: 420, protein: 10, tags: ["snack", "cheap"], eta: 22 },
  { id: "f-maggi", server: "food", vendor: "Midnight Maggi Point", name: "Masala Maggi & cold coffee", price: 109, veg: true, kcal: 640, protein: 11, tags: ["late-night", "snack", "cheap"], eta: 18 },
  { id: "f-burger", server: "food", vendor: "Burger Barn", name: "Crispy veg burger & fries", price: 159, veg: true, kcal: 890, protein: 14, tags: ["fried", "craving", "snack"], eta: 25 },
  { id: "f-chk-burger", server: "food", vendor: "Burger Barn", name: "Fried chicken burger & fries", price: 199, veg: false, kcal: 980, protein: 28, tags: ["fried", "craving"], eta: 25 },
  { id: "f-pizza", server: "food", vendor: "Slice Republic", name: "Personal farmhouse pizza", price: 199, veg: true, kcal: 820, protein: 22, tags: ["craving", "cheese"], eta: 30 },
  { id: "f-biryani", server: "food", vendor: "Biryani Bros", name: "Chicken dum biryani (single) with raita", price: 249, veg: false, kcal: 860, protein: 32, tags: ["craving", "filling", "spicy"], eta: 34 },
  { id: "f-veg-biryani", server: "food", vendor: "Biryani Bros", name: "Veg biryani (single) with raita", price: 189, veg: true, kcal: 760, protein: 15, tags: ["filling", "spicy"], eta: 34 },
  { id: "f-salad", server: "food", vendor: "Fit Tiffin", name: "Chana & paneer salad bowl", price: 159, veg: true, kcal: 430, protein: 22, tags: ["light", "gym", "protein"], eta: 30 },
];

const INSTAMART: Meal[] = [
  { id: "im-fruit", server: "instamart", vendor: "Instamart", name: "Banana (6) & apples (4) pack", price: 129, veg: true, kcal: 900, protein: 6, tags: ["fruit", "stock-up", "snack"], eta: 12 },
  { id: "im-curd", server: "instamart", vendor: "Instamart", name: "Curd 400 g & paneer 200 g", price: 135, veg: true, kcal: 620, protein: 44, tags: ["protein", "stock-up"], eta: 12 },
  { id: "im-oats", server: "instamart", vendor: "Instamart", name: "Oats 500 g & milk 1 L", price: 149, veg: true, kcal: 2400, protein: 90, tags: ["breakfast", "stock-up", "protein"], eta: 12 },
  { id: "im-eggs", server: "instamart", vendor: "Instamart", name: "Eggs (12) & bread", price: 125, veg: false, kcal: 1300, protein: 84, tags: ["protein", "breakfast", "stock-up"], eta: 12 },
  { id: "im-makhana", server: "instamart", vendor: "Instamart", name: "Roasted makhana & peanuts (exam snacks)", price: 149, veg: true, kcal: 900, protein: 30, tags: ["snack", "late-night", "exam"], eta: 12 },
];

// Stock-up packs last several days, so judge them per serving, not per pack.
export const healthyItem = (m: Meal) => (m.tags.includes("stock-up") || m.tags.includes("exam") ? m.protein >= 6 : isHealthy(m));

export const DELIVERY_FEE = { food: 25, instamart: 15 } as const;

export type TraceEntry = { server: ServerName; tool: string; args: unknown; resultSummary: string; ms: number };

function search(items: Meal[], query: string, vegOnly: boolean, maxPrice?: number) {
  const words = query.toLowerCase().split(/[\s,]+/).filter((w) => w.length > 2);
  const pool = items.filter((m) => (!vegOnly || m.veg) && (maxPrice == null || m.price <= maxPrice));
  if (!words.length) return pool;
  const hits = pool.filter((m) => words.some((w) => m.name.toLowerCase().includes(w) || m.tags.some((t) => t.includes(w)) || m.vendor.toLowerCase().includes(w)));
  return hits.length ? hits : pool;
}

// What the tools return to the model: everything it needs to judge a meal.
const view = (m: Meal) => ({ id: m.id, vendor: m.vendor, name: m.name, price: m.price, veg: m.veg, kcal: m.kcal, protein_g: m.protein, tags: m.tags, eta_min: m.eta, healthy: healthyItem(m) });

export function createMcpSession() {
  const trace: TraceEntry[] = [];
  function run<R>(server: ServerName, tool: string, args: Record<string, unknown>, fn: () => R): R {
    const t0 = Date.now();
    const result = fn();
    trace.push({ server, tool, args, resultSummary: Array.isArray(result) ? `${result.length} results` : "ok", ms: Date.now() - t0 });
    return result;
  }
  return {
    trace,
    searchMenu: (a: { query?: string; veg_only?: boolean; max_price?: number }) =>
      run("food", "search_menu", a, () => search(FOOD, a.query ?? "", !!a.veg_only, a.max_price).map(view)),
    searchProducts: (a: { query?: string; max_price?: number }) =>
      run("instamart", "search_products", a, () => search(INSTAMART, a.query ?? "", false, a.max_price).map(view)),
  };
}
export type McpSession = ReturnType<typeof createMcpSession>;

export const findItem = (id: string) => FOOD.find((m) => m.id === id) ?? INSTAMART.find((m) => m.id === id) ?? null;
export const allItems = () => [...FOOD, ...INSTAMART];

// Simulated checkout, recorded with the real tool names.
export function placeOrder(item: Meal) {
  const trace: TraceEntry[] = [];
  const orderTool = item.server === "food" ? "place_food_order" : "checkout";
  if (item.server === "food") trace.push({ server: "food", tool: "update_food_cart", args: { item_id: item.id, quantity: 1 }, resultSummary: "cart updated", ms: 1 });
  const ref = `${item.server === "food" ? "SW" : "IM"}-${Math.random().toString(36).slice(2, 8).toUpperCase()}`;
  trace.push({ server: item.server, tool: orderTool, args: { payment: "wellfed_allowance" }, resultSummary: `order ${ref}`, ms: 2 });
  return { ref, eta: item.eta, trace };
}
