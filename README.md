<p align="center">
  <img src="public/brand/logo.svg" alt="WellFed" width="88" />
</p>

<h1 align="center">WellFed</h1>

<p align="center"><b>A food allowance from home, spent on Swiggy.</b><br/>
Parents fund it. Students eat well. Nobody nags.</p>

<p align="center">
  <a href="https://squad-pool-two.vercel.app"><b>Open the live app →</b></a>
  &nbsp;·&nbsp; one-tap demo as a student or a parent, no sign-up needed
</p>

<p align="center">
  <img src="docs/screenshots/student-home.png" alt="Student home: safe to spend today" width="250" />
  &nbsp;
  <img src="docs/screenshots/checkout-run.png" alt="Checkout: all-in price, hostel run and gate time" width="250" />
  &nbsp;
  <img src="docs/screenshots/parent-home.png" alt="Parent's weekly check-in" width="250" />
</p>

Built for **Swiggy Food for Thought 2.0** (December 2026) by a team at Graphic Era, Dehradun.

---

## The problem

Most hostel students' food money comes from home as one UPI transfer. It runs out before the month does, a skipped
mess meal turns into Maggi at 1 am, and asking for more is awkward. Parents pay for all of it but see nothing except a
bank debit, so they worry and ask on the phone. Nothing on Swiggy is built for the person who actually pays.

Living in a hostel adds its own problems at the moment of ordering:

- **The gate.** Riders can't come in, and after the gate closes nothing gets through, so a 10:40 pm delivery to a
  10:30 pm gate is money lost.
- **The real price.** A ₹130 dish becomes ₹185 after delivery, platform and small-order fees, and students find out at
  checkout.
- **Small orders.** One student's ₹130 order pays the full delivery fee, while three hostel-mates order from the same
  place minutes apart.

## What WellFed does

### For the student

| | |
|---|---|
| **Safe to spend today** | The month's allowance is spread over the days left, so there's still money on the 28th. Today's orders are counted once, and tomorrow's figure is shown too. |
| **Mess or order?** | Type or photograph the mess menu. WellFed scores it and says eat, eat with a cheap protein add-on, or skip and order. |
| **Picks inside today's budget** | Three meals by mood ("mess was bad", "gym day", "exam night", "feeling unwell"), from Swiggy Food and Instamart through the Swiggy MCP tools. |
| **The all-in price** | Every card shows the total with fees. Checkout lists delivery, platform, small-order and late-night fees, and says how much more food skips the small-order fee. |
| **Gate-aware ordering** | Save your hostel, rider gate and gate time once. Picks that would arrive after the gate closes are flagged and moved down, and checkout names where the rider meets you. |
| **Hostel runs** | Orders from the same place to the same hostel within 15 minutes share one rider. Joiners pay ₹10 delivery and no small-order fee. Nobody sees who else is in a run. |
| **Top-up requests** | Ask for more before the money runs out, with an optional reason. No awkward call. |
| **Private by default** | The student decides what the parent sees and can preview the parent's screen at any time. |

### For the parent

| | |
|---|---|
| **Pay once a month** | Plus top-ups and treats when needed. |
| **A Monday check-in** | Whether the money will last ("On track", "Getting tight", "Needs a top-up"), plus only what the student shares. Never dishes, restaurants or times. |
| **Healthy streak bonus** | The parent sets an amount that's paid automatically after 5 healthy meals in a row. The parent funds it, not Swiggy. |
| **One-tap approvals** | For top-up requests. |

<p align="center">
  <img src="docs/screenshots/order-picks.png" alt="Picks with all-in prices and a gate-time warning" width="250" />
  &nbsp;
  <img src="docs/screenshots/mess-check.png" alt="Mess check verdict" width="250" />
  &nbsp;
  <img src="docs/screenshots/privacy.png" alt="What the parent sees, controlled by the student" width="250" />
</p>

## Why it matters to Swiggy

- **A new payer.** Every family adds a parent who funds food on Swiggy every month, with no Swiggy discount budget.
- **Frequency and retention.** A prepaid balance spreads planned meals across the month instead of bunching them
  before the money runs out, and the parent reloads monthly.
- **Cheaper to deliver to.** Hostel runs put several orders on one trip to one gate, and gate-aware ordering avoids
  deliveries that can't be handed over.
- **It extends what Swiggy already runs:** Student Rewards for reach, Group Ordering for shared carts, and the Swiggy
  MCP for live dishes and prices.

The full business case and the pilot plan are in the submission deck. The research instrument behind it is in
[SURVEY.md](SURVEY.md).

## How it works

```mermaid
flowchart LR
  S["Student app"] -->|"orders, mess checks"| API["Next.js API routes<br/>(Vercel, Mumbai)"]
  P["Parent app"] -->|"allowance, top-ups, bonus"| API
  API -->|"signed RPCs"| DB[("Supabase Postgres<br/>RLS, no table access")]
  API -->|"read-only tools"| MCP["Swiggy MCP<br/>search_menu, search_products,<br/>fetch_food_coupons"]
  API -.->|"optional"| AI["AI: Groq → Gemini → Gateway<br/>→ built-in rules"]
  DB -->|"realtime ping"| S
  DB -->|"realtime ping"| P
```

- **Next.js 16** (App Router, Cache Components) on **Vercel**, region `bom1`.
- **Supabase** Auth (email and password) and Postgres in `ap-south-1`.
  - Row-level security is on with no table policies. Every read and write goes through `SECURITY DEFINER` functions
    that check the caller.
  - **Signed spending.** The server signs each spend with HMAC-SHA256. The database checks the signature, a 2-minute
    time window and a single-use nonce before it touches the balance, so the browser can't invent or replay a payment.
  - **One price, everywhere.** `src/lib/fees.ts` prices every pick, the order API and the mess add-on, so the number on
    the card is the number charged. A stale price is refused rather than charged.
  - **Hostel runs** (`pools`, `pool_members`) join before charging and leave again if the charge fails.
  - **The parent view** (`_parent_view`) returns only a money status and the totals the student shares.
  - **Realtime:** database triggers ping each family member's private channel. Meal and bonus events ping only the
    student, so a parent can't tell when they ate.
- **Swiggy MCP.** `src/lib/swiggy-live.ts` connects after the student signs in to Swiggy (OAuth 2.1 with PKCE) and
  calls read-only tools only. No cart or order tool is ever called. Without a Swiggy link, `src/lib/swiggy-mcp.ts`
  serves a demo catalogue.
- **AI is optional.** Groq, then Gemini (which also reads menu photos), then Vercel AI Gateway, then a built-in rules
  engine. Every AI pick is re-checked on the server against the menu, budget, veg-only and dislikes, so the app works
  fully with no AI key.

## Repository

| Path | What's there |
|---|---|
| [`src/app/`](src/app/) | Pages and API routes: student and parent apps, ordering, mess check, wallet, family, invites |
| [`src/lib/`](src/lib/) | Money and fee rules, gate checks, meal planner, Swiggy MCP clients, signing |
| [`supabase/migrations/`](supabase/migrations/) | The whole database: schema, row-level security, signed RPCs, privacy rules, hostel runs |
| [`supabase/config.jsonc`](supabase/config.jsonc) | Auth settings (site URL and redirect list), pushed with the Supabase CLI |
| [`public/`](public/) | Logo, avatar and food art |
| [`docs/screenshots/`](docs/screenshots/) | The screenshots in this README, from the live app's demo family |
| [`SURVEY.md`](SURVEY.md) | The student and parent survey, polls and interview guide |

## Run it locally

```powershell
npm install
npm run dev
```

Open http://localhost:3000. Put these in `.env.local`, which is never committed:

| Variable | Needed | What for |
|---|---|---|
| `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | yes | The Supabase project |
| `WELLFED_SIGNING_SECRET` | yes | Must match `private.app_secret` in the database |
| `DEMO_STUDENT_EMAIL`, `DEMO_STUDENT_PASSWORD`, `DEMO_PARENT_EMAIL`, `DEMO_PARENT_PASSWORD` | for the demo buttons | The shared demo family |
| `GROQ_API_KEY`, `GOOGLE_GENERATIVE_AI_API_KEY`, `AI_GATEWAY_API_KEY` | optional | AI providers. The app works without them. |
| `SWIGGY_REDIRECT_APPROVED=1` | optional | Live Swiggy sign-in on a deployed domain, once Swiggy approves its redirect |
| `NEXT_PUBLIC_GOOGLE_AUTH=on` | optional | Shows "Continue with Google" once that provider is set up |

To set up a fresh database, apply the files in `supabase/migrations/` in order.

## Status and honest limits

- **Test mode.** Payments use test references and no real Swiggy order is placed. Orders are charged to the
  allowance only.
- **Live Swiggy search** works on a local machine after signing in to Swiggy. The public site uses a demo catalogue
  until Swiggy approves its sign-in redirect.
- **Fees are estimates** shaped like Swiggy's checkout. Real fees vary by city, distance, restaurant and Swiggy One.
- **Hostel runs** are a design proposal. The demo account always finds a run, labelled "Simulated run for the demo".
- **"Healthy"** on a mess meal is self-reported, and the streak bonus has no real payment behind it in this version.

Swiggy, the Swiggy MCP tools and Swiggy Student Rewards belong to Swiggy. WellFed is an independent student entry to
the challenge and is not affiliated with or endorsed by Swiggy.
