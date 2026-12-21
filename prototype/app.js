// Campus Drops prototype: UI and demo logic.

const state = {
  tab: "home",
  slotId: "s2",
  dropId: "gateB",
  cart: [], // { item_id, item, restaurant, price, veg, qty }
  chat: [],
  order: null,
  trackStep: 0,
};

const $ = (s) => document.querySelector(s);
const rupee = (n) => "₹" + Math.round(n);
const fmtMin = (m) => {
  m = ((m % 1440) + 1440) % 1440;
  const h = Math.floor(m / 60), mm = String(m % 60).padStart(2, "0");
  return `${((h + 11) % 12) + 1}:${mm} ${h < 12 ? "AM" : "PM"}`;
};
const slot = (id = state.slotId) => SLOTS.find((s) => s.id === id);
const drop = () => CAMPUS.dropPoints.find((d) => d.id === state.dropId);
const isOpen = (s) => DEMO_NOW_MIN < s.minute - SLOT_CUTOFF_MIN;
const nextTier = (joined) => [...FEE_TIERS].reverse().find((t) => t.min > joined);
const cartCount = () => state.cart.reduce((a, c) => a + c.qty, 0);
const cartTotal = () => state.cart.reduce((a, c) => a + c.qty * c.price, 0);

let toastTimer;
function toast(msg) {
  const t = $("#toast");
  t.textContent = msg;
  t.classList.add("show");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => t.classList.remove("show"), 2400);
}

// ---------- Screens ----------

function renderHome() {
  const s = slot();
  const fee = feeFor(s.joined);
  const nt = nextTier(s.joined);
  const lower = FEE_TIERS.filter((t) => t.min <= s.joined);
  const progress = nt ? Math.min(100, (s.joined / nt.min) * 100) : 100;
  const closesIn = s.minute - SLOT_CUTOFF_MIN - DEMO_NOW_MIN;

  const slotsHtml = SLOTS.map((x) => {
    const open = isOpen(x);
    return `<div class="slot ${x.id === state.slotId ? "sel" : ""} ${open ? "" : "closed"}" data-slot="${x.id}">
      <div><div class="t">${x.label}</div><div class="muted">${x.joined} students joined</div></div>
      <div>${open ? `<span class="fee">${rupee(feeFor(x.joined))}</span> <span class="muted">delivery</span>` : `<span class="pill grey">Delivered</span>`}</div>
    </div>`;
  }).join("");

  const popular = MCP_CACHE.popular.map(dishRow).join("");

  return `
    <div class="row"><div><div class="muted">Hi there 👋 · ${CAMPUS.name}</div><p class="h1">Campus Drops</p></div><span class="pill">Student</span></div>
    <div style="margin-top:10px">
      <select class="inapp" id="dropSel">${CAMPUS.dropPoints.map((d) => `<option value="${d.id}" ${d.id === state.dropId ? "selected" : ""}>📍 ${d.name}</option>`).join("")}</select>
    </div>

    <div class="card hero">
      <div class="muted">Next drop at ${drop().name.split("–").pop().trim()}</div>
      <div class="row" style="margin-top:4px"><div class="big">${s.label}</div>
        <div style="text-align:right"><div class="big">${rupee(fee)}<span class="strike">${rupee(REGULAR_FEE)}</span></div><div class="muted">shared delivery</div></div></div>
      <div class="bar"><div style="width:${progress}%"></div></div>
      <div class="muted">${s.joined} students joined · ${nt ? `<b>${nt.min - s.joined} more</b> unlock ${rupee(nt.fee)} delivery` : "Lowest fee unlocked 🎉"}</div>
      <div class="muted" style="margin-top:6px">⏱ Orders close in ${closesIn} min</div>
    </div>

    <div class="row"><b>Choose your drop slot</b><span class="muted">batched = cheaper</span></div>
    ${slotsHtml}

    <button class="btn" data-go="ai">✨ Mess was bad? Ask AI what to eat</button>
    <button class="btn ghost" data-invite>👥 Invite roommates to ${s.label}</button>

    <div class="card"><b>Makes the ${s.label} drop</b><div class="muted">Restaurants that can be ready for the batch pickup</div>${popular}</div>
    ${cartBar()}
  `;
}

function dishRow(d) {
  const inCart = state.cart.find((c) => c.item_id === d.item_id);
  return `<div class="dish"><div><div class="n"><span class="veg ${d.veg ? "" : "nv"}"></span>${d.item}</div>
    <div class="muted">${d.restaurant} · ★ ${d.rating} · ${rupee(d.price)}</div></div>
    <button class="add" data-add='${JSON.stringify(d).replace(/'/g, "&#39;")}'>${inCart ? "+1 (" + inCart.qty + ")" : "ADD"}</button></div>`;
}

function cartBar() {
  if (!state.cart.length) return "";
  return `<button class="btn" data-go="cart" style="position:sticky;bottom:0">${cartCount()} item${cartCount() > 1 ? "s" : ""} · ${rupee(cartTotal())} → View cart</button>`;
}

function renderAI() {
  const chips = [
    "Mess was bad, ₹150, something spicy",
    "Healthy veg dinner under ₹150",
    "Late night snack for me + 2 roommates, ₹250",
    "Something sweet under ₹100",
  ];
  const msgs = state.chat.map((m) => `<div class="msg ${m.who}${m.typing ? " typing" : ""}">${m.html}</div>`).join("");
  return `
    <p class="h1">Ask Swiggy AI</p>
    <div class="muted">Tell me your budget and mood. I'll only suggest food that makes your ${slot().label} drop.</div>
    <div class="chips">${chips.map((c) => `<button class="chip" data-ask="${c}">${c}</button>`).join("")}</div>
    <div class="chat" id="chat">${msgs}</div>
    ${cartBar()}
    <form class="composer" id="composer"><input id="askInput" placeholder="e.g. ₹120, filling, veg" autocomplete="off" /><button>Send</button></form>
  `;
}

function renderCart() {
  if (!state.cart.length) return `<p class="h1">Cart</p><div class="card muted">Your cart is empty.</div><button class="btn" data-go="home">Browse drops</button>`;
  const s = slot();
  const fee = feeFor(s.joined + 1); // your order counts toward the slot
  const items = state.cart.map((c) => `<div class="line"><span><span class="veg ${c.veg ? "" : "nv"}"></span>${c.item} × ${c.qty}<br><span class="muted">${c.restaurant}</span></span><span>${rupee(c.qty * c.price)}</span></div>`).join("");
  const openSlots = SLOTS.filter(isOpen);
  return `
    <p class="h1">Checkout</p>
    <div class="card">${items}</div>
    <div class="card">
      <b>Delivery</b>
      <div style="margin:8px 0"><select class="inapp" id="cartSlot">${openSlots.map((x) => `<option value="${x.id}" ${x.id === state.slotId ? "selected" : ""}>🕑 ${x.label} drop · ${x.joined} joined · ${rupee(feeFor(x.joined + 1))}</option>`).join("")}</select></div>
      <select class="inapp" id="cartDrop">${CAMPUS.dropPoints.map((d) => `<option value="${d.id}" ${d.id === state.dropId ? "selected" : ""}>📍 ${d.name}</option>`).join("")}</select>
    </div>
    <div class="card">
      <div class="line"><span>Item total</span><span>${rupee(cartTotal())}</span></div>
      <div class="line"><span>Shared drop delivery</span><span><s class="muted">${rupee(REGULAR_FEE)}</s> ${rupee(fee)}</span></div>
      <div class="line total"><span>To pay</span><span>${rupee(cartTotal() + fee)}</span></div>
      <div class="save">You save ${rupee(REGULAR_FEE - fee)} by joining the ${s.label} drop</div>
    </div>
    <button class="btn" id="placeOrder">Place order for ${s.label} drop</button>
  `;
}

function renderOrders() {
  const o = state.order;
  if (!o) return `<p class="h1">Orders</p><div class="card muted">No active drop. Join a slot from the Drops tab.</div>`;
  const s = slot(o.slot_id);
  const d = CAMPUS.dropPoints.find((x) => x.id === o.drop_point_id);
  const restCount = new Set(o.items.map((i) => i.restaurant)).size;
  const batchRest = Math.min(6, Math.max(restCount + 2, Math.round(s.joined / 6)));
  const steps = [
    `Order confirmed · #${o.order_id}`,
    `Batched with ${s.joined - 1} other orders for ${d.name}`,
    `${batchRest} restaurants preparing for the ${s.label} pickup run`,
    `Riders picked up the batch (${Math.ceil(s.joined / 6)} trips instead of ${s.joined})`,
    `Arriving at ${d.name} at ${s.label}`,
    `Collect from ${d.shelf} with your code`,
  ];
  const list = steps.map((t, i) => `<li class="${i < state.trackStep ? "done" : i === state.trackStep ? "now" : ""}">${t}</li>`).join("");
  const ready = state.trackStep >= steps.length - 1;
  return `
    <p class="h1">Your ${s.label} drop</p>
    <div class="card"><ul class="steps">${list}</ul></div>
    <div class="card" style="text-align:center">
      <div class="muted">Pickup code${ready ? "" : " (active at drop time)"}</div>
      <div class="code" style="${ready ? "" : "opacity:.35"}">${o.pickup_code}</div>
      <div class="muted">${d.shelf} · no waiting at the gate</div>
    </div>
  `;
}

// ---------- Render + events ----------

const MCP_CACHE = { popular: [] };

function render() {
  const screens = { home: renderHome, ai: renderAI, cart: renderCart, orders: renderOrders };
  $("#screen").innerHTML = screens[state.tab]();
  document.querySelectorAll(".tabs button").forEach((b) => b.classList.toggle("active", b.dataset.tab === state.tab || (state.tab === "cart" && b.dataset.tab === "home")));
  if (state.tab === "ai") {
    const sc = $("#screen");
    sc.scrollTop = sc.scrollHeight;
  }
  renderOps();
}

function go(tab) {
  state.tab = tab;
  render();
  $("#screen").scrollTop = tab === "ai" ? $("#screen").scrollHeight : 0;
}

document.addEventListener("click", (e) => {
  const t = e.target.closest("[data-tab],[data-go],[data-slot],[data-add],[data-ask],[data-invite],#placeOrder");
  if (!t) return;
  if (t.dataset.tab) go(t.dataset.tab);
  else if (t.dataset.go) go(t.dataset.go);
  else if (t.dataset.slot) {
    const s = slot(t.dataset.slot);
    if (!isOpen(s)) return toast("This drop has already gone out");
    state.slotId = s.id;
    refreshPopular().then(render);
  } else if (t.dataset.add) addToCart(JSON.parse(t.dataset.add));
  else if (t.dataset.ask) ask(t.dataset.ask);
  else if (t.dataset.invite !== undefined) {
    slot().joined += 2;
    toast("2 roommates joined your slot · fee drops for everyone");
    render();
  } else if (t.id === "placeOrder") placeOrder();
});

document.addEventListener("change", (e) => {
  if (e.target.id === "dropSel" || e.target.id === "cartDrop") { state.dropId = e.target.value; render(); }
  if (e.target.id === "cartSlot") { state.slotId = e.target.value; refreshPopular().then(render); }
  if (["opsSlot", "tripCost", "batchSize", "stopPct"].includes(e.target.id)) renderOps();
});
document.addEventListener("input", (e) => {
  if (["tripCost", "batchSize", "stopPct"].includes(e.target.id)) renderOps();
});
document.addEventListener("submit", (e) => {
  if (e.target.id !== "composer") return;
  e.preventDefault();
  const v = $("#askInput").value.trim();
  if (v) ask(v);
});

function addToCart(d) {
  const ex = state.cart.find((c) => c.item_id === d.item_id);
  if (ex) ex.qty++;
  else state.cart.push({ ...d, qty: 1 });
  toast(`Added ${d.item}`);
  render();
}

// ---------- AI assistant ----------

function parseAsk(text) {
  const t = text.toLowerCase();
  const budgetMatch = t.match(/(?:₹|rs\.?|inr)?\s*(\d{2,4})/);
  // "must" = what the student explicitly asked for; "soft" = context that only helps ranking.
  const must = [], soft = [];
  if (/spic|masala|chilli|hot/.test(t)) must.push("spicy");
  if (/health|light|protein|diet/.test(t)) must.push("healthy");
  if (/sweet|dessert|cake/.test(t)) must.push("sweet");
  if (/snack|late|midnight/.test(t)) soft.push("snack");
  if (/mess|hungry|filling|heavy|dinner|ghar|home/.test(t)) soft.push("filling", "homely");
  if (/cheap|budget|broke/.test(t)) soft.push("cheap");
  const people = /(\d)\s*roommates?|\+\s*(\d)/.exec(t);
  const group = people ? 1 + Number(people[1] || people[2]) : /roommate|friends|group/.test(t) ? 3 : 1;
  return {
    budget: budgetMatch ? Number(budgetMatch[1]) : 200,
    veg: /\bveg\b|vegetarian/.test(t) && !/non[- ]?veg/.test(t),
    must,
    soft,
    group,
  };
}

async function ask(text) {
  state.tab = "ai";
  state.chat.push({ who: "me", html: escapeHtml(text) });
  state.chat.push({ who: "bot", html: "Checking what can make your drop…", typing: true });
  render();

  const p = parseAsk(text);
  const s = slot();
  const quote = await MCP.callTool("get_slot_quote", { slot_id: s.id });
  const foodBudget = p.budget - quote.shared_fee; // one order = one shared fee, even for a group
  const maxPrice = Math.floor(foodBudget / p.group);
  let dishes = await MCP.callTool("search_dishes", { max_price: maxPrice, veg_only: p.veg, tags: p.must.length ? p.must : p.soft, deliver_by_minute: s.minute });

  dishes = dishes.sort((a, b) => scoreDish(b, p) - scoreDish(a, p)).slice(0, 4);
  state.chat.pop();

  if (!dishes.length) {
    state.chat.push({ who: "bot", html: `Nothing fits ${rupee(maxPrice)} per person and the ${s.label} drop. Try a higher budget or the next slot.` });
  } else {
    const groupNote = p.group > 1
      ? `<br><br>👥 For ${p.group} people: if your roommates join the same slot, each extra order lowers the shared fee for everyone.`
      : "";
    state.chat.push({
      who: "bot",
      html: `Budget ${rupee(p.budget)} − ${rupee(quote.shared_fee)} shared delivery = <b>${rupee(foodBudget)} for food</b>${p.group > 1 ? ` (≈${rupee(maxPrice)} each for ${p.group})` : ""}. All of these can be ready for the <b>${s.label}</b> batch pickup:
        <div style="margin-top:6px">${dishes.map(dishRow).join("")}</div>${groupNote}`,
    });
  }
  render();
}

function scoreDish(d, p) {
  const hits = (list) => d.tags.filter((t) => list.includes(t)).length;
  return hits(p.must) * 3 + hits(p.soft) + d.rating;
}

function escapeHtml(s) {
  return s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
}

// ---------- Ordering + tracking ----------

let trackTimer;
async function placeOrder() {
  const btn = $("#placeOrder");
  btn.disabled = true;
  btn.textContent = "Placing order…";
  const items = state.cart.map(({ item_id, item, restaurant, qty, price }) => ({ item_id, item, restaurant, qty, price }));
  const res = await MCP.callTool("place_order", { items, slot_id: state.slotId, drop_point_id: state.dropId });
  slot().joined += 1;
  state.order = res;
  state.cart = [];
  state.trackStep = 0;
  toast(`Joined the ${slot().label} drop 🎉`);
  go("orders");
  clearInterval(trackTimer);
  trackTimer = setInterval(() => {
    state.trackStep++;
    if (state.trackStep >= 5) clearInterval(trackTimer);
    if (state.tab === "orders") render();
  }, 2200);
}

// ---------- Trace panel ----------

MCP.onCall(({ name, args, result, ms }) => {
  const trace = $("#trace");
  trace.querySelector(".empty")?.remove();
  const summary = Array.isArray(result)
    ? { count: result.length, top: result.slice(0, 2).map((r) => `${r.item} (${rupee(r.price)})`) }
    : result;
  const el = document.createElement("div");
  el.className = "call";
  el.innerHTML = `<span class="name">${name}</span><span class="ms">${ms} ms</span>
    <pre>args: ${escapeHtml(JSON.stringify(args, null, 1))}</pre>
    <pre>result: ${escapeHtml(JSON.stringify(summary, null, 1))}</pre>`;
  trace.prepend(el);
});

// ---------- Ops economics panel ----------

function renderOps() {
  const sel = $("#opsSlot");
  if (!sel.options.length) sel.innerHTML = SLOTS.map((s) => `<option value="${s.id}">${s.label}</option>`).join("");
  if (document.activeElement !== sel) sel.value = state.slotId;
  const s = slot(sel.value);
  const n = s.joined;
  const C = Math.max(1, +$("#tripCost").value || 45);
  const B = Math.max(1, Math.min(n || 1, +$("#batchSize").value || 6));
  const pct = (+$("#stopPct").value || 0) / 100;

  const batchedPerOrder = (C * (1 + pct * (B - 1))) / B;
  const savePerOrder = C - batchedPerOrder;
  const fee = feeFor(n);
  const feeGiveBack = REGULAR_FEE - fee;
  const net = savePerOrder - feeGiveBack;
  const trips = Math.ceil(n / B);

  $("#opsOut").innerHTML = `
    <div class="kpi"><div class="k">Orders in ${s.label} slot</div><div class="v">${n}</div></div>
    <div class="kpi"><div class="k">Rider trips</div><div class="v">${trips} <small>vs ${n}</small></div></div>
    <div class="kpi"><div class="k">Delivery cost / order</div><div class="v">${rupee(batchedPerOrder)} <small>vs ${rupee(C)}</small></div></div>
    <div class="kpi good"><div class="k">Cost saved / order</div><div class="v">${rupee(savePerOrder)}</div></div>
    <div class="kpi"><div class="k">Fee discount given to student</div><div class="v">${rupee(feeGiveBack)} <small>(${rupee(REGULAR_FEE)} → ${rupee(fee)})</small></div></div>
    <div class="kpi ${net >= 0 ? "good" : ""}"><div class="k">Net to Swiggy / order vs regular</div><div class="v" style="${net < 0 ? "color:#d63b3b" : ""}">${net >= 0 ? "+" : ""}${rupee(net)}</div></div>
    <div class="kpi wide"><div class="k">Slot total: delivery cost saved</div><div class="v">${rupee(savePerOrder * n)} <small>across ${n} orders, before counting new orders from students who don't order today</small></div></div>
  `;
}

// ---------- Live demo activity ----------

async function refreshPopular() {
  const s = slot();
  const all = MCP_CACHE_SOURCE().filter((d) => d.readyBy <= s.minute);
  MCP_CACHE.popular = all.sort((a, b) => b.rating - a.rating).slice(0, 4);
}
// Local browse list (not an AI call, so it doesn't appear in the MCP trace).
function MCP_CACHE_SOURCE() {
  return RESTAURANTS.flatMap((r) => r.items.map((it) => ({
    restaurant_id: r.id, restaurant: r.name, rating: r.rating, item_id: it.id, item: it.name,
    price: it.price, veg: it.veg, tags: it.tags, readyBy: DEMO_NOW_MIN + r.prepMin + 10,
  })));
}

// Don't re-render right after the user touches the screen, so clicks aren't lost.
let lastInteract = 0;
document.addEventListener("pointerdown", () => (lastInteract = Date.now()), true);

setInterval(() => {
  if (Date.now() - lastInteract < 2500) return;
  const open = SLOTS.filter(isOpen);
  const s = Math.random() < 0.7 ? slot("s2") : open[Math.floor(Math.random() * open.length)];
  if (s.joined > 60) return;
  const before = feeFor(s.joined);
  s.joined++;
  if (feeFor(s.joined) < before && s.id === state.slotId) toast(`${s.joined} joined · ${s.label} delivery now ${rupee(feeFor(s.joined))}`);
  if (state.tab === "home" || state.tab === "cart") {
    const y = $("#screen").scrollTop;
    render();
    $("#screen").scrollTop = y;
  } else renderOps();
}, 4000);

$("#clock").textContent = fmtMin(DEMO_NOW_MIN);
state.chat.push({ who: "bot", html: "Hey! Mess food not working today? Tell me your budget and what you feel like. I'll find food that makes your hostel drop." });
refreshPopular().then(render);
