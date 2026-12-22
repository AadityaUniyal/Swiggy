# WellFed

**Parents fund it. Students eat well. Nobody nags.**

**Live app:** https://squad-pool-two.vercel.app (protected by Vercel; sign in to Vercel to open it)

WellFed is a monthly food allowance that parents pay
for a hostel student to spend on Swiggy, plus a weekly check-in for parents that respects the student's privacy.

## How it works

1. **Student signs up** (email + password), picks a name, avatar, food preferences and a monthly need, then sends
   a one-time invite code to a parent on WhatsApp.
2. **Parent opens the invite link**, sees a preview (first name, college, monthly need), creates an account and
   connects. They pay the allowance (simulated UPI), send top-ups and treats, approve requests and set a healthy-streak bonus.
3. **Student eats, mess first.**
   - *Check the mess*: snap the menu board or type it. WellFed scores it and says **eat**, **eat + a cheap protein
     add-on**, or **skip and order**. Eating mess costs ₹0 and still counts toward the healthy streak.
   - *Order food*: pick a mood ("mess was bad", "gym day", "exam night", "miss home food"...). WellFed searches Swiggy
     Food and Instamart through the MCP tools and suggests three meals inside today's safe amount.
   - The home screen shows money left, a *safe to spend today* figure that lasts to month end, and a run-out forecast.
4. **Weekly check-in for parents**: meals eaten, healthy %, streak and money left, each shared only if the student
   allows it. Parents never see dishes, restaurants or location. A short weekly note is written from those numbers only.
5. **Healthy streak bonus**: after 5 healthy meals in a row, the parent's chosen bonus is credited automatically.

## Stack

- **Next.js 16** (App Router, Cache Components) on **Vercel**.
- **Supabase**: Auth (email + password; Google optional) and Postgres in ap-south-1.
  - Row-level security is on with no table policies. All reads and writes go through `SECURITY DEFINER` RPCs that check `auth.uid()`.
  - Spending is signed: the server signs each spend with HMAC-SHA256, and the database verifies the signature, a
    ±2-minute timestamp window and a single-use nonce before touching the balance. The browser cannot invent or replay a payment.
  - Mess verdicts come back with a signed 30-minute ticket, so "healthy" can't be edited client-side.
  - `_parent_view()` returns aggregates only, each gated by the student's sharing switches.
  - Migrations: `supabase/migrations/0003_accounts.sql`, `0004_addon_counts_once.sql`.
- **AI** (AI SDK 7), tried in order: Groq (`llama-3.3-70b-versatile`) → Gemini (`gemini-2.5-flash`, also reads menu
  photos) → Vercel AI Gateway → a built-in rules engine. Every AI pick is re-checked on the server against the
  catalogue, budget, veg-only and dislikes, so the app works fully with no AI key at all.
- **Swiggy MCP**: `src/lib/swiggy-live.ts` connects to Swiggy's MCP servers after the student signs in to Swiggy
  (OAuth 2.1 with PKCE). It calls read-only tools only (`get_addresses`, `search_menu`, `search_products`,
  `fetch_food_coupons`); no cart or order tool is ever called. This works on localhost now; the deployed site needs
  Swiggy to approve its redirect URL. Without a Swiggy link, `src/lib/swiggy-mcp.ts` serves a demo catalogue.
- **Realtime**: database triggers send a private ping to each family member (`0006_realtime.sql`), so both phones
  refresh within a second or two of any change.

## Run locally

```bash
npm install
npm run dev
```

`.env.local` (never commit it):

| Variable | Needed | What for |
| --- | --- | --- |
| `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | yes | Supabase project |
| `WELLFED_SIGNING_SECRET` | yes | Must equal the value in `private.app_secret` in the database |
| `GROQ_API_KEY` | optional | Fast text AI (console.groq.com) |
| `GOOGLE_GENERATIVE_AI_API_KEY` | optional | Gemini, needed for menu-photo reading (aistudio.google.com) |
| `AI_GATEWAY_API_KEY` or `VERCEL_OIDC_TOKEN` | optional | Vercel AI Gateway fallback |
| `NEXT_PUBLIC_GOOGLE_AUTH=on` | optional | Shows "Continue with Google" once the provider is set up in Supabase |

## Launch status

WellFed runs in **test mode**:

- Payments use test references (`DEMO-UPI-…`). Going live means crediting the ledger only after a UPI gateway webhook confirms.
- Orders are recorded against the allowance in test mode and are not placed with Swiggy. Going live means Swiggy
  approval for ordering and a reserve → place order → release-on-failure flow.
