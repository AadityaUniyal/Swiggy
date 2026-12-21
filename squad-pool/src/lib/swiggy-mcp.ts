import "server-only";

// Swiggy MCP adapter.
//
// Tool names and the split into four servers (Food, Instamart, Dineout,
// Scenes) mirror Swiggy's published MCP reference
// (https://mcp.swiggy.com/builders/docs/reference/). Access to the real
// servers is invite-only, so this module serves a local stub catalogue with
// the same shape. To go live: replace `callTool` with an MCP client pointed at
// mcp-staging.swiggy.com/{server} after allowlisting. Nothing else changes.
//
// Restaurant and product names below are fictional demo data.

export type ServerName = "food" | "instamart" | "dineout" | "scenes";

export type CatalogItem = {
  id: string;
  name: string;
  price: number; // INR, per unit
  serves?: number; // people one unit serves
  tags: string[];
  vendor: string;
  veg?: boolean;
};

const FOOD: CatalogItem[] = [
  { id: "f-pz-1", vendor: "Slice Republic", name: "Large Farmhouse Pizza", price: 449, serves: 3, tags: ["pizza", "party", "veg"], veg: true },
  { id: "f-pz-2", vendor: "Slice Republic", name: "Large Chicken Tikka Pizza", price: 529, serves: 3, tags: ["pizza", "party", "nonveg"], veg: false },
  { id: "f-mm-1", vendor: "Momo Mountain", name: "Veg Steamed Momos (10 pcs)", price: 129, serves: 1, tags: ["momos", "snack", "veg"], veg: true },
  { id: "f-mm-2", vendor: "Momo Mountain", name: "Chicken Fried Momos (10 pcs)", price: 169, serves: 1, tags: ["momos", "snack", "nonveg"], veg: false },
  { id: "f-br-1", vendor: "Biryani Bros", name: "Chicken Dum Biryani Bucket (serves 4)", price: 699, serves: 4, tags: ["biryani", "filling", "nonveg"], veg: false },
  { id: "f-br-2", vendor: "Biryani Bros", name: "Veg Biryani Bucket (serves 4)", price: 549, serves: 4, tags: ["biryani", "filling", "veg"], veg: true },
  { id: "f-sn-1", vendor: "Midnight Maggi Point", name: "Masala Maggi + Cold Coffee", price: 109, serves: 1, tags: ["snack", "late-night", "veg"], veg: true },
  { id: "f-sn-2", vendor: "Fry Day", name: "Loaded Fries Party Box", price: 249, serves: 3, tags: ["snack", "party", "veg"], veg: true },
  { id: "f-bg-1", vendor: "Burger Barn", name: "Veg Burger Combo", price: 159, serves: 1, tags: ["burger", "veg"], veg: true },
  { id: "f-bg-2", vendor: "Burger Barn", name: "Crispy Chicken Burger Combo", price: 189, serves: 1, tags: ["burger", "nonveg"], veg: false },
];

const INSTAMART: CatalogItem[] = [
  { id: "im-ck-1", vendor: "Instamart · Bakery", name: "Chocolate Truffle Cake 0.5 kg", price: 449, serves: 6, tags: ["cake", "chocolate"] },
  { id: "im-ck-2", vendor: "Instamart · Bakery", name: "Chocolate Truffle Cake 1 kg", price: 849, serves: 12, tags: ["cake", "chocolate"] },
  { id: "im-ck-3", vendor: "Instamart · Bakery", name: "Red Velvet Cake 0.5 kg", price: 499, serves: 6, tags: ["cake", "red velvet"] },
  { id: "im-ck-4", vendor: "Instamart · Bakery", name: "Red Velvet Cake 1 kg", price: 949, serves: 12, tags: ["cake", "red velvet"] },
  { id: "im-ck-5", vendor: "Instamart · Bakery", name: "Butterscotch Cake 0.5 kg", price: 379, serves: 6, tags: ["cake", "butterscotch"] },
  { id: "im-ck-6", vendor: "Instamart · Bakery", name: "Butterscotch Cake 1 kg", price: 699, serves: 12, tags: ["cake", "butterscotch"] },
  { id: "im-dc-1", vendor: "Instamart · Party", name: "Birthday Decor Kit (balloons, banner)", price: 299, tags: ["decor", "birthday"] },
  { id: "im-dc-2", vendor: "Instamart · Party", name: "Number Candles + Sparklers", price: 99, tags: ["candles", "birthday"] },
  { id: "im-dc-3", vendor: "Instamart · Party", name: "Party Poppers (4 pack)", price: 149, tags: ["poppers", "party"] },
  { id: "im-dr-1", vendor: "Instamart · Beverages", name: "Soft Drinks 2.25 L", price: 99, serves: 6, tags: ["drinks"] },
  { id: "im-dr-2", vendor: "Instamart · Snacks", name: "Chips & Namkeen Party Pack", price: 199, serves: 6, tags: ["snack"] },
];

const DINEOUT = [
  { id: "do-1", vendor: "The Rooftop Dehradun", name: "The Rooftop Dehradun", costForTwo: 1000, tags: ["rooftop", "party"], deal: "15% off with Dineout" },
  { id: "do-2", vendor: "Café Mountain Brew", name: "Café Mountain Brew", costForTwo: 600, tags: ["cafe", "chill"], deal: "Student 20% off on bills over ₹799" },
  { id: "do-3", vendor: "Desi Dhaba Co.", name: "Desi Dhaba Co.", costForTwo: 500, tags: ["north indian", "budget"], deal: "Free dessert for groups of 6+" },
];

const SCENES = [
  { id: "sc-1", vendor: "Scenes", name: "Open Mic Comedy Night", price: 299, tags: ["comedy"], when: "Sat 7:00 PM" },
  { id: "sc-2", vendor: "Scenes", name: "Indie Music Live at Café Mountain Brew", price: 399, tags: ["music", "concert"], when: "Sun 6:30 PM" },
];

export type TraceEntry = { server: ServerName; tool: string; args: unknown; resultSummary: string; ms: number };

function match(items: CatalogItem[], query: string) {
  const q = query.toLowerCase().split(/[\s,]+/).filter(Boolean);
  if (!q.length) return items;
  const hits = items.filter((it) => q.some((w) => it.name.toLowerCase().includes(w) || it.tags.some((t) => t.includes(w))));
  return hits.length ? hits : items;
}

const TOOLS = {
  food: {
    search_menu: ({ query = "", veg_only = false }: { query?: string; veg_only?: boolean }) =>
      match(FOOD, query).filter((i) => !veg_only || i.veg),
  },
  instamart: {
    search_products: ({ query = "" }: { query?: string }) => match(INSTAMART, query),
  },
  dineout: {
    search_restaurants_dineout: ({ max_cost_for_two = 99999 }: { max_cost_for_two?: number }) =>
      DINEOUT.filter((r) => r.costForTwo <= max_cost_for_two),
    get_available_slots: ({ restaurant_id, party_size }: { restaurant_id: string; party_size: number }) => ({
      restaurant_id,
      party_size,
      slots: ["7:30 PM", "8:00 PM", "8:30 PM", "9:00 PM"],
    }),
  },
  scenes: {
    discover_events: ({ query = "" }: { query?: string }) =>
      SCENES.filter((e) => !query || e.tags.some((t) => query.toLowerCase().includes(t)) || e.name.toLowerCase().includes(query.toLowerCase())),
  },
} as const;

export function createMcpSession() {
  const trace: TraceEntry[] = [];
  function call<R>(server: ServerName, tool: string, args: Record<string, unknown>, fn: () => R): R {
    const t0 = Date.now();
    const result = fn();
    const summary = Array.isArray(result) ? `${result.length} results` : "ok";
    trace.push({ server, tool, args, resultSummary: summary, ms: Date.now() - t0 });
    return result;
  }
  return {
    trace,
    searchMenu: (a: { query?: string; veg_only?: boolean }) => call("food", "search_menu", a, () => TOOLS.food.search_menu(a)),
    searchProducts: (a: { query?: string }) => call("instamart", "search_products", a, () => TOOLS.instamart.search_products(a)),
    searchDineout: (a: { max_cost_for_two?: number }) =>
      call("dineout", "search_restaurants_dineout", a, () => TOOLS.dineout.search_restaurants_dineout(a)),
    getSlots: (a: { restaurant_id: string; party_size: number }) =>
      call("dineout", "get_available_slots", a, () => TOOLS.dineout.get_available_slots(a)),
    discoverEvents: (a: { query?: string }) => call("scenes", "discover_events", a, () => TOOLS.scenes.discover_events(a)),
  };
}
export type McpSession = ReturnType<typeof createMcpSession>;

// Price lookup used to re-price any plan, so the model can never invent prices.
export function priceOf(id: string): { item: CatalogItem | null; dineout?: (typeof DINEOUT)[number]; event?: (typeof SCENES)[number] } {
  return {
    item: FOOD.find((i) => i.id === id) ?? INSTAMART.find((i) => i.id === id) ?? null,
    dineout: DINEOUT.find((d) => d.id === id),
    event: SCENES.find((e) => e.id === id),
  };
}

// Simulated order placement, named after the real tools.
export function placeOrderRef(server: ServerName) {
  const tool = { food: "place_food_order", instamart: "checkout", dineout: "book_table", scenes: "place_event_order" }[server];
  return { tool, ref: `${server.toUpperCase().slice(0, 2)}-${Math.random().toString(36).slice(2, 8).toUpperCase()}` };
}
