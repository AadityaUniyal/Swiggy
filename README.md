# WellFed

**Parents fund it. Students eat well. Nobody nags.**

**Live app:** https://squad-pool-two.vercel.app (protected by Vercel; sign in to Vercel to open it)

WellFed is a monthly food allowance that a parent pays for a hostel or PG student to spend on Swiggy. The student
always knows what's safe to spend today, checks the mess before skipping it, and orders proper meals. The parent gets
a weekly summary of meals and money left, never the order list.

Built for **Swiggy Food for Thought 2.0** (Round 1, December 2026) by a team at Graphic Era, Dehradun.

## What it does

**For the student**
- **Safe to spend today.** The month's allowance is spread over the days left, so there's still money on the 28th.
- **Mess or order?** Type or photograph the mess menu. WellFed scores it and says eat, eat with a cheap protein
  add-on, or skip and order.
- **Picks under budget.** Three meals inside today's safe amount, by mood ("mess was bad", "gym day", "exam night"),
  live from Swiggy through the Swiggy MCP tools.
- **Top-up requests.** Ask for more with a reason before the money runs out. No awkward calls.
- **Privacy controls.** The student chooses which numbers the parent can see.

**For the parent**
- **Pay once a month,** plus top-ups and treats.
- **Sunday summary:** meals eaten, healthy share, streak and money left. No dishes, restaurants or locations.
- **Healthy streak bonus:** the parent sets an amount that's paid automatically after 5 healthy meals in a row.
- **One-tap approvals** for top-up requests.

Changes show up on both phones in real time.

## Repository

| Path | What it is |
| --- | --- |
| [`wellfed/`](wellfed/) | The app: Next.js 16 on Vercel, Supabase Auth and Postgres, Swiggy MCP. Setup and architecture are in [`wellfed/README.md`](wellfed/README.md). |
| [`wellfed/supabase/migrations/`](wellfed/supabase/migrations/) | Database schema, row-level security, signed spending RPCs and realtime triggers |
| [`WHAT_SWIGGY_WANTS.md`](WHAT_SWIGGY_WANTS.md) | Notes on Swiggy's public statements that shaped the idea |
| [`PROBLEM_DISCOVERY.md`](PROBLEM_DISCOVERY.md) | Desk research on unsolved food problems for college students |
| `prototype/`, `BUSINESS_CASE.md`, `RESEARCH_KIT.md` | An earlier concept (Campus Drops, batched hostel-gate delivery) that we dropped in favour of WellFed. Kept for history. |

## Run it locally

```powershell
cd wellfed
npm install
npm run dev
```

Then open http://localhost:3000. The environment variables are listed in [`wellfed/README.md`](wellfed/README.md).
Never commit `.env` files.

## Status

WellFed runs in **test mode**. Payments use test references, and orders are not placed with Swiggy. Live Swiggy
search works on a local machine after signing in to Swiggy; the deployed site falls back to a demo menu until Swiggy
approves its sign-in redirect.

This repository is private. Please don't share the app or code publicly without Swiggy's approval, as the challenge
rules require.
