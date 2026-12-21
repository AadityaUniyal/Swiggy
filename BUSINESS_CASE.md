# Campus Drops: 5-slide business case (draft)

> Format rule: **max 5 slides, submitted as a PDF.** Every `[FILL]` must be your own real data or a clearly labelled
> assumption. Don't put a number on a slide that you can't explain where it came from.

---

## Slide 1 · Campus insight

**Headline:** *"Hostel students already order at night. The hard parts are the gate and the fee."*

- **What we saw:** riders can't enter hostels, so students wait at the gate. Late-night orders cluster in the same
  1–2 hours. Small orders carry a full delivery fee.
- **Primary research (required):**
  - Survey: `[FILL: n]` students from `[FILL: hostels]`
  - `[FILL]` interviews
  - Gate observation on `[FILL: date, time window]`
- **3 numbers that prove it** (from *your* data):
  - `[FILL]`% ordered food at least once in the last week. The most common reason was `[FILL: e.g. mess food]`.
  - Average wait at the gate: `[FILL]` min. `[FILL]`% say it stops them ordering.
  - `[FILL]`% would order in a fixed slot if delivery cost ≤ ₹15.
- **The key insight, in one line:** students will trade *flexible time* for *cheaper, hassle-free* delivery.
  Change this line if your data says otherwise. Be honest about it.

## Slide 2 · Proposed solution: Campus Drops

**Scheduled, batched delivery to fixed hostel drop points, with a shared fee that falls as more students join.**

1. **Drop slots** (e.g. 8:30 PM / 10:30 PM / 12:30 AM / 2 AM) at hostel gates and the library, with a drop shelf and a pickup code.
2. **Shared fee:** ₹25 → ₹15 (10+ orders) → ₹9 (25+ orders). Inviting roommates lowers everyone's fee, which turns
   students into the growth engine.
3. **AI meal assistant (Swiggy MCP):** "mess was bad, ₹150, spicy" returns only dishes that fit the budget *and* can be
   ready for the next batch pickup.
4. **Why Swiggy:** Swiggy already has the restaurants, the riders and the routing. Only the batching and scheduling
   logic are new. *(Check whether Swiggy has a similar feature live; if so, show how this differs.)*

## Slide 3 · User journey and experience

Use screenshots from the prototype:

`Mess was bad` → **Ask AI** (budget + mood) → suggestions that make the 10:30 drop → **join the slot** (fee ₹15, "4 more
unlock ₹9") → **invite roommates** → **batched tracking** ("batched with 24 orders, 5 rider trips instead of 25") →
**pickup code at the Gate B shelf**, no waiting.

Add one before/after row: *today:* ₹35 fee + a 10–15 min wait at the gate `[FILL from observation]` →
*Campus Drops:* ₹9–15 fee, collect within 5 min of drop time.

## Slide 4 · Business impact

**Unit economics per order.** Use the ops panel in the prototype and label every input as an assumption:

| | Regular | Campus Drop |
|---|---|---|
| Rider trips for 30 orders | 30 | 5 (batch of 6) |
| Delivery cost per order | ₹C `[assumption]` | C × (1 + 20% × 5) ÷ 6 ≈ **0.33 C** |
| Fee charged to student | ₹35 `[assumption]` | ₹9–15 |

- **Lever 1, cost:** batching cuts delivery cost per order (≈ ₹30 saved at C = ₹45). This **pays for** the fee discount.
- **Lever 2, new demand:** students who don't order today because of fee or gate hassle start ordering.
  `[FILL: survey % "would order more"]`.
- **Lever 3, habit:** fixed slots build routine orders, and campus density lifts order frequency.
- **Be honest:** at the ₹9 tier the net margin per order is thin (≈ +₹4 in our model). The upside comes from **new
  orders**, not existing ones. Judges will respect that more than an inflated number.

## Slide 5 · Execution plan

- **Pilot (4 weeks):** 1 campus, 2 drop points, 2 slots a night, 8–10 nearby restaurants with < 15 min prep time.
- **Cost:** drop shelves + signage `[FILL ₹]`, a part-time campus ambassador `[FILL ₹]`, launch fee subsidy
  `[FILL ₹]`, plus engineering time to configure slots on top of existing batching.
- **Dependencies:** hostel/college permission for the drop shelf, restaurant prep timing, rider routing.
- **Risks → mitigations:**
  - Food goes cold → slot-aware menus and insulated shelves.
  - Wrong pickup → pickup code + OTP.
  - Low early density → seed with hostel WhatsApp groups and the roommate invite.
  - Restaurant cannibalisation → track the share of truly new orders.
- **Success metrics (with targets):**
  - Orders per rider trip ≥ `[FILL]`
  - Delivery cost per order −`[FILL]`%
  - Weekly ordering students +`[FILL]`%
  - Repeat rate in week 4 ≥ `[FILL]`%
  - Pickup within 5 min ≥ 90%
- **Scale:** campus → all hostels in a city → corporate parks and PG clusters, which have the same "fixed drop point"
  pattern.
