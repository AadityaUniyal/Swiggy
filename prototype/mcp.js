// MCP adapter for the Campus Drops prototype.
//
// The AI assistant calls these tools in the same way an agent calls MCP
// server tools (name + JSON arguments -> JSON result). In this prototype they
// are MOCKED over data.js. To connect the real Swiggy MCP server, replace
// callTool() with a real MCP client call and map the tool names to the ones
// Swiggy's server actually exposes (check the participant docs; the names
// below are our own placeholders, not Swiggy's).

const MCP = (() => {
  const listeners = [];
  const onCall = (fn) => listeners.push(fn);

  const tools = {
    // Find dishes that match the student's ask and can make the chosen slot.
    search_dishes({ query = "", max_price = 9999, veg_only = false, tags = [], deliver_by_minute }) {
      const q = query.toLowerCase();
      const out = [];
      for (const r of RESTAURANTS) {
        const readyBy = DEMO_NOW_MIN + r.prepMin + 10; // prep + batched pickup run
        if (deliver_by_minute && readyBy > deliver_by_minute) continue;
        for (const it of r.items) {
          if (it.price > max_price) continue;
          if (veg_only && !it.veg) continue;
          const tagHit = tags.length === 0 || tags.some((t) => it.tags.includes(t));
          const textHit = !q || it.name.toLowerCase().includes(q) || r.cuisine.toLowerCase().includes(q);
          if (tagHit || (q && textHit)) {
            out.push({ restaurant_id: r.id, restaurant: r.name, rating: r.rating, item_id: it.id, item: it.name, price: it.price, veg: it.veg, tags: it.tags });
          }
        }
      }
      return out;
    },

    // Join a scheduled campus drop slot (batched delivery).
    get_slot_quote({ slot_id }) {
      const s = SLOTS.find((x) => x.id === slot_id);
      return { slot_id, label: s.label, joined: s.joined, shared_fee: feeFor(s.joined), regular_fee: REGULAR_FEE };
    },

    place_order({ items, slot_id, drop_point_id }) {
      const code = String(1000 + Math.floor(Math.random() * 9000));
      return { order_id: "CD" + Date.now().toString().slice(-6), status: "CONFIRMED", slot_id, drop_point_id, items, pickup_code: code };
    },
  };

  async function callTool(name, args) {
    const t0 = performance.now();
    await new Promise((r) => setTimeout(r, 250 + Math.random() * 300)); // simulate network
    const result = tools[name](args);
    const ms = Math.round(performance.now() - t0);
    listeners.forEach((fn) => fn({ name, args, result, ms }));
    return result;
  }

  return { callTool, onCall };
})();

function feeFor(joined) {
  return FEE_TIERS.find((t) => joined >= t.min).fee;
}
