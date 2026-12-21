# WellFed

**Parents fund it. Students eat well. Nobody nags.**

A prototype for Swiggy's *Food for Thought 2.0* challenge. WellFed is a monthly food allowance that parents pay
for a hostel student to spend on Swiggy, plus a weekly check-in for parents that respects the student's privacy.

## How it works

1. **Student signs up** at `/start` and gets a one-time invite link to send a parent on WhatsApp.
2. **Parent joins** with the link (no app download), sets the monthly allowance and pays it (simulated UPI). They can also send top-ups and treats with a note.
3. **Student eats.** The dashboard shows the allowance left and a *safe to spend today* amount that lasts until month end.
   - The meal planner takes a mood ("mess was bad", "feeling unwell", "gym day", "exam night", "stock my room").
   - It searches Swiggy Food and Instamart through the MCP tools and suggests three meals within budget.
   - Ordering pays from the allowance.
4. **Parent check-in** shows meals eaten this week, the healthy %, and money left. It never shows dishes or restaurants, and the student picks which of the three numbers are shared.

## Stack

- **Next.js 16** (App Router) on **Vercel**, region `bom1`.
- **Supabase Postgres** (ap-south-1). Row-level security is on and the tables have no policies.
  - All access goes through `SECURITY DEFINER` functions; see `supabase/migrations/0002_wellfed.sql`.
  - Student and parent each hold a random token in an httpOnly cookie. The database stores only SHA-256 hashes.
  - `parent_view()` returns only aggregates the student shares. Meal details are readable only through `student_view()`.
  - Spends are locked per family and can't exceed the balance.
- **AI SDK + Vercel AI Gateway** (Claude). The planner calls `search_menu` / `search_products` as tools.
  - Every pick is re-checked on the server against the catalogue, the budget and veg-only.
  - If the gateway is unavailable, a rules engine answers instead.
- **Swiggy MCP**: `src/lib/swiggy-mcp.ts` uses the real tool names (`search_menu`, `update_food_cart`, `place_food_order`, `search_products`, `checkout`).
  - The live servers are invite-only, so it runs a local stub with fictional restaurants and prices.
  - Swapping in a real MCP client changes only that file.

## Run locally

```bash
npm install
# .env.local: NEXT_PUBLIC_SUPABASE_URL, NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY, optional AI_MODEL
# AI needs VERCEL_OIDC_TOKEN (vercel env pull) or AI_GATEWAY_API_KEY; without it the rules planner is used.
npm run dev
```

To demo both roles on one device, create a family, open the invite link in the same browser, and switch between
**student** and **parent** at the top of the dashboard.

## Not real (yet)

- Payments are simulated (`DEMO-UPI-…` refs) and orders are simulated (stub MCP).
- Restaurants, prices and nutrition numbers are made up.
- The live version would need:
  - A UPI gateway webhook before crediting the ledger.
  - A reserve, then place order, then release-on-failure flow for orders.
  - Swiggy MCP allowlisting.
