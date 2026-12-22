# Campus Drops: Swiggy Food for Thought 2.0 submission

**Live app:** https://squad-pool-two.vercel.app (protected by Vercel; sign in to Vercel to open it)

| File | What it is |
|---|---|
| `prototype/` | Simulated webapp (phone UI + MCP agent trace + ops economics panel) |
| `BUSINESS_CASE.md` | 5-slide outline. Fill the `[FILL]` gaps with your own research, then design it as a PDF |
| `RESEARCH_KIT.md` | Survey, interview script and gate-observation sheet to run tonight |

## Run the prototype

```powershell
python -m http.server 5173 --bind 127.0.0.1 --directory prototype
```

Then open http://127.0.0.1:5173. It needs a local server because the browser won't load the script files when you
double-click `index.html`.

## MCP

`prototype/mcp.js` is a **mock** adapter. The AI assistant calls tools the way an agent calls MCP server tools.
Before submitting:

- If you have access to the Swiggy MCP server, swap `callTool()` for the real client and use Swiggy's real tool names.
- If you don't, say clearly in the video that the MCP layer is simulated, and name which Swiggy MCP capabilities it
  would call.

## Video script (≈2.5 min, record at a laptop-width window)

1. **0:00 Problem (20s).** "Last night at Gate B we counted `[n]` riders in 20 minutes. Students waited `[x]` min and
   paid ₹35 for a ₹90 paratha."
2. **0:20 Drops tab (30s).** Show the 10:30 PM slot, the shared fee ₹15 → "4 more unlock ₹9", then tap
   **Invite roommates** and watch the fee drop.
3. **0:50 Ask AI (40s).** Tap "Mess was bad, ₹150, something spicy". Point at the left panel: the MCP calls
   `get_slot_quote` and `search_dishes` only return dishes that can be ready for the batch pickup (biryani is excluded
   for 10:30).
4. **1:30 Checkout + tracking (30s).** Show the savings line, place the order, then the tracker: "5 rider trips instead
   of 25" and the pickup code.
5. **2:00 Ops panel (30s).** Show delivery cost per order going from ₹45 to ₹15 and the honest net per order. End
   with: "batching funds the discount, and the growth comes from new student orders."

Upload as **Unlisted** (YouTube) or as a link-shared Drive file. The rules forbid posting the prototype publicly
without Swiggy's approval.

## Note on data

Restaurant names, prices and slot counts are demo data. Cost figures in the ops panel are illustrative assumptions,
not Swiggy data.
