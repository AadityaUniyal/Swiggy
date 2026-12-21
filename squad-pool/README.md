# Squad Pool

Friends pool money for a campus celebration. An AI agent then plans it across Swiggy Food, Instamart, Dineout and Scenes,
and orders only once the pool can pay. This is a prototype for Swiggy Food for Thought 2.0.

## Stack

| Layer | Choice | Why |
|---|---|---|
| App + API | Next.js 16 (App Router, route handlers) on Vercel, functions in `bom1` (Mumbai) | One deployable; no separate backend needed |
| Database | Supabase Postgres (`squad-pool`, ap-south-1) | RLS on every table. All access goes through `SECURITY DEFINER` RPCs, so the app only needs the publishable key and no secret key exists in the app |
| AI | AI SDK 7 → Vercel AI Gateway → `anthropic/claude-sonnet-5.5` | Tool-calling agent. A rule-based planner is the fallback |
| Swiggy | `src/lib/swiggy-mcp.ts` local stub using Swiggy's real MCP tool names | Real MCP access is invite-only |
| AWS | Not used | Nothing here needs it |

## Guarantees enforced in code

- **Prices come from the catalogue.** The AI only picks item ids and the server re-prices them, so the model can't
  invent prices.
- **No overspending.** A plan must fit the budget. Ordering is blocked until `collected ≥ plan total`, which is checked
  server-side.
- **Only the organiser can plan or order.** The organiser token sits in an httpOnly cookie, and the database stores
  only its SHA-256 hash.
- **No late changes.** Contributions close once orders are placed. Amounts must be between ₹10 and ₹5,000, with at most
  40 contributors.

## Not real (say so in the video)

- Payments are simulated (`DEMO-UPI-…` refs). In production a UPI collect request would go through a payment gateway,
  and a webhook would insert the contribution.
- Swiggy orders are simulated. Swap `swiggy-mcp.ts` for an MCP client on `mcp-staging.swiggy.com` once Swiggy grants
  access.
- Restaurants and products are fictional demo data.

## Run locally

```powershell
npm install
vercel env pull   # refreshes the AI Gateway OIDC token (expires after ~12h)
npm run dev
```

## Deploy

`vercel deploy --prod`. All deployments sit behind Vercel Authentication, because the competition rules forbid
showing the prototype publicly without Swiggy's approval.

Schema: `supabase/migrations/0001_squad_pool.sql`.
