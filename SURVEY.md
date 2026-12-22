# WellFed survey

The research instrument behind WellFed: what we ask hostel and PG students at Graphic Era, Dehradun, and their
parents, to test whether the problem is real and whether the design fits. It covers the quick polls, the full student
and parent forms, an interview guide, and how each answer maps to a claim in the business case.

This file is the questionnaire. It reports no results. Any result we present comes with its sample size, where we
collected it and when.

Everything here pastes straight into Google Forms. To add options quickly, paste the whole option list into the first
option box: Forms splits it into one option per line.

## What's in this file

| Part | Who | Time | Use it for |
|---|---|---|---|
| **Quick polls** | Students, in WhatsApp groups | 1 min | Fast first numbers for the campus insight |
| **Form A** | Students | 8–9 min, 43 questions | The full student survey |
| **Form B** | Parents, forwarded by students | 3 min, 18 questions | The payer side, the core of the business case. |
| **Interview guide** | 5 students and 3 parents | 10 min each | Quotes and the "why" behind the numbers. |
| **Reading guide** | The team | n/a | How each answer becomes a number in the business case |

## Tags: what each question proves

| Tag | Deck slide | It tests |
|---|---|---|
| **[S1]** | Campus insight | The problem is real and common |
| **[S2]** | Solution | Students and parents want it, over cash |
| **[S3]** | Journey | Which features matter, and which to cut |
| **[S4]** | Business impact | Spend size, frequency, and how much is new for Swiggy |
| **[S5]** | Execution and risk | What could kill it: privacy, trust, rivals |
| **[F]** | New feature | Whether a proposed feature is worth building |

## Rules for clean data

- **Ask about the last real time, not what people would do.** "In the last 7 days" beats "usually".
- **Don't praise the idea anywhere in the form.** The concept text is neutral on purpose. Don't edit it.
- **Shuffle the options** on preference questions: in Google Forms, ⋮ → Shuffle option order. Never shuffle
  ranges like ₹ bands.
- **Use the attention check** (A28) and drop anyone who fails it. Report how many you dropped.
- **Collect no names, phone numbers or emails.** Turn off "Collect email addresses".
- **Write down where you shared the form** (which groups, which day). Judges respect a stated bias.

Paste this at the top of both forms:

> This is a student research project for the Swiggy Food for Thought challenge. It's anonymous: we don't collect
> names, numbers or emails. It takes about 8 minutes. You can skip any question. Thank you!

---

## Quick polls (WhatsApp)

Post one poll per message in hostel, PG and class groups. Screenshot the results as evidence, with the vote count
visible.

**P1. Where do you live this semester?**
- Hostel
- PG
- Flat / room with friends
- At home

**P2. Mess/PG meals you skipped in the last 7 days?**
- 0
- 1–3
- 4–7
- 8+
- No mess / PG food

**P3. Who pays for your outside food?**
- Parents send money
- My own money
- Parents pay directly
- Scholarship / other

**P4. In the last 3 months, did food money run short before month end?**
- Never
- Once
- Most months
- Every month

**P5. Asking parents for extra money feels…**
- Totally fine
- A bit awkward
- Very awkward
- I avoid asking

**P6. If parents funded your Swiggy food, what could they see?** (allow multiple answers)
- Nothing
- Total spent
- Weekly summary (e.g. "5 proper meals")
- Every order
- Wouldn't use it

**P7. Would you rather your food money came as…**
- Cash/UPI, like now
- A Swiggy food allowance with a daily budget
- Don't mind either way

**P8. Most useful for you?**
- Daily "safe to spend" amount
- Check mess menu, get a proper meal if bad
- Small no-questions buffer for emergencies
- Borrow from next month's allowance
- Keep what you save

---

## Form A: Students

### Section 1. About you

**A1. Where do you live this semester?** [segment]
- On-campus hostel
- PG
- Rented flat or room with friends
- At home with family

> In Google Forms, use "Go to section based on answer": "At home with family" skips Section 2. These students are
> your comparison group, so keep them in the survey.

**A2. Which year are you in?** [segment]
- 1st year
- 2nd year
- 3rd year
- 4th / final year
- PG / MBA / PhD

**A3. How far is your family's home from campus?** [segment, S1]
- Same city
- Elsewhere in Uttarakhand
- Another state
- Another country

**A4. Your course area?** [segment]
- Engineering / CS
- Management / Commerce
- Sciences
- Arts / Design / Media / Law
- Health sciences
- Other

### Section 2. Mess and PG food (hostel, PG and flat only)

**A5. In the last 7 days, how many mess or PG meals did you skip?** [S1]
- 0
- 1–3
- 4–7
- 8 or more
- I don't have mess or PG food

**A6. Main reasons you skip (pick up to 2):** [S1, S3]
- Taste / same food every day
- Hygiene or quality
- Timings don't suit me
- Not filling or not nutritious
- Going out with friends
- Other

**A7. The last time you skipped a mess meal, what did you do instead?** [S1, S4]
- Ordered on Swiggy
- Ordered on Zomato
- Ate at a nearby dhaba, café or canteen
- Maggi or snacks in my room
- Skipped the meal entirely
- Other

**A8. Do you know what's on the mess menu before you go?** [S3, F: mess check]
- Yes, there's a fixed weekly menu I check
- Sometimes, a friend tells me or there's a photo
- No, I find out when I get there
- No menu is shared

**A9. How many days a month is the mess closed, or serves a meal you never eat (e.g. Sunday dinner)?** [F: mess-off days]
- 0–2
- 3–5
- 6–10
- More than 10

### Section 3. Ordering

**A10. How many times did you order food online in the last 7 days?** [S4]
- 0
- 1–2
- 3–5
- 6–9
- 10 or more

**A11. What did you spend on your last food order, including fees?** [S4]
- Under ₹150
- ₹150–249
- ₹250–399
- ₹400–599
- ₹600 or more
- I haven't ordered recently

**A12. Which app do you use most for food?** [S4, S5]
- Swiggy
- Zomato
- Both about equally
- Another app (Magicpin, EatSure, ONDC…)
- I don't order online

**A13. When do you order most?** [S3, S4]
- Breakfast
- Lunch
- Dinner
- Late night (after 11 pm)
- No fixed time

**A14. Have you used Swiggy Instamart in the last month?** [S4]
- Yes, for food or snacks
- Yes, for other things only
- No
- Not available where I live

**A15. Have you signed up for Swiggy Student Rewards?** [S4, S5]
- Yes
- No, but I've heard of it
- Never heard of it

**A16. Do you have Swiggy One or Zomato Gold?** [S4]
- Swiggy One
- Zomato Gold
- Both
- Neither

**A17. When you choose what to order, what matters most? (pick up to 2)** [S3]
- Price / fits my budget
- Discount or coupon
- Taste / craving
- Healthy or filling
- Delivery speed
- Rating / reviews

**A18. In the last month, how often did you split a food order with friends?** [F: group orders]
- Never
- Once or twice
- Weekly
- Several times a week

### Section 4. Money

**A19. Who mainly pays for the food you eat outside the mess or home?** [S1, core assumption]
- Me, from money my parents send
- My parents pay directly (their card or UPI)
- Me, from my own earnings, stipend or internship
- Scholarship
- Other

**A20. How do your parents send you money?** [S1, S5: "why not UPI"]
- A fixed monthly transfer
- A fixed weekly amount
- Whenever I ask
- UPI Circle, an add-on card or a shared account
- They don't send me money

**A21. Roughly how much do you have per month for food outside the mess or home?** [S4]
- Under ₹1,000
- ₹1,000–1,999
- ₹2,000–2,999
- ₹3,000–4,999
- ₹5,000–7,999
- ₹8,000 or more

**A22. Where does most of that money go?** [S4: is the spend new for Swiggy?]
- Swiggy (food or Instamart)
- Zomato / Blinkit
- Local dhabas, cafés, canteen
- Groceries or cooking
- About equal across these

**A23. Do you track how much you've spent on food this month?** [S3, F: safe-to-spend]
- Yes, closely (app or notes)
- Roughly, in my head
- Only when money is about to run out
- No

**A24. In the last 3 months, how often did food money run short before month end?** [S1]
- Never
- Once
- Most months
- Every month

**A25. The last time it ran short, how many days were left in the month?** [S1, F: advance]
- It didn't run short
- 1–3 days
- 4–7 days
- 8–14 days
- More than 14 days

**A26. The last time it ran short, what did you do?** [S1]
- Asked my parents for more
- Borrowed from friends
- Ate cheaper or less
- Skipped meals
- Used pay-later or credit
- It didn't run short

**A27. Asking your parents for extra money feels…** [S1, F: buffer, request categories]
- Totally fine
- A bit awkward
- Very awkward
- I avoid asking even when I need it

**A28. Attention check: please select "Sometimes" here.** [data quality, drop anyone who fails]
- Always
- Sometimes
- Never

**A29. When you ask for extra, do your parents ask what it's for?** [F: request categories, S5]
- Never
- Sometimes
- Always
- I don't ask

### Section 5. Eating well

**A30. Of your last 5 food orders, how many were a proper, filling meal rather than snacks or junk?** [S1]
- 0–1
- 2–3
- 4–5
- I haven't ordered 5 times recently

**A31. In the last month, did you skip a meal mainly because of money?** [S1]
- No
- Once
- 2–4 times
- 5 or more times

**A32. The last time you were unwell at college, how did you manage food?** [F: unwell mode]
- Mess food was fine
- Ordered light food online
- A friend brought food
- Skipped meals
- My parents arranged something
- Haven't been unwell at college

**A33. How often do your parents ask whether you ate properly?** [S1, S2]
- Every day
- A few times a week
- Rarely
- Never

### Section 6. Privacy and control

**A34. If your parents funded your food through an app, what would you be OK with them seeing? (pick all that apply)** [S5: the biggest risk]
- Nothing at all
- Money left
- Total spent this month
- A weekly summary (e.g. "5 proper meals this week")
- Restaurant names
- Every order I place
- I wouldn't use such an app at all

**A35. Which of these would you NEVER want them to see? (pick all that apply)** [S5, privacy design]
- What I ordered
- Where I ordered from
- What time I ordered
- How much each order cost
- When I ate with friends
- None of these bother me

**A36. Would you share a weekly summary with your parents if, in return… (pick all that apply)** [S2, S3: the trade]
- Top-ups reach me instantly, no calls
- I get a small no-questions buffer each month
- I keep whatever I save
- They fund a bonus for healthy meals
- Nothing would make me share

### Section 7. The idea

Show this text exactly as written:

> **WellFed (on Swiggy).** Instead of sending cash, parents set a monthly food allowance that you spend on Swiggy
> (food and Instamart). The app shows how much you can safely spend today so the money lasts the month. It can
> check tonight's mess menu and suggest a proper meal if the mess is bad. Parents see only a weekly summary that
> you choose, never your individual orders.

**A37. How likely are you to use this?** [S2]
- Definitely would
- Probably would
- Not sure
- Probably not
- Definitely not

**A38. How useful is each feature to you?** [S3, F]

In Google Forms, make this a **Multiple choice grid**. Paste these as **rows**:

- Daily "safe to spend" amount
- Mess menu check with a meal suggestion if it's bad
- Bonus from parents for regular healthy meals
- Ask parents for a top-up in one tap
- Pick a reason ("Exam week", "Trip", "Medicine") instead of explaining
- A small monthly buffer you can use without asking
- Borrow from next month's allowance when you're short
- Keep what you don't spend, in your own savings
- Pause sharing for a week (parents see "paused")
- Budget goes up automatically on mess-off days
- "Unwell" mode: light food picks, optional alert to parents
- One treat a week doesn't break your healthy streak
- Split a group order from your allowance

Paste these as **columns**:

- Must have
- Nice to have
- Don't care
- Don't want

**A39. If you could keep only ONE, which?** [S3: a clear top feature]
- Daily safe-to-spend amount
- Mess check with meal suggestions
- Healthy bonus from parents
- One-tap top-up requests
- No-questions monthly buffer
- Borrow from next month
- Keep what you save
- Pause sharing

**A40. Your biggest concern? (pick 1)** [S5]
- My parents seeing my food habits
- Less freedom with my money
- Only works on Swiggy
- I'd spend more on food than now
- I don't trust a new app with money
- No concern

**A41. If your parents offered your food money this way, which would you choose?** [S2: switching]
- Keep getting cash / UPI like now
- WellFed, as described
- WellFed, but only with the no-questions buffer
- WellFed, but only if parents see money left and nothing else
- Not sure

**A42. Would you show this to your parents?** [S2: the parent funnel]
- Yes, this week
- Maybe later
- No

**A43. (Optional) What would make you actually use it, or what would stop you?** [quotes for the deck]
- Paragraph answer

---

## Form B: Parents

Students forward this link to a parent. Keep it anonymous. Paste this intro at the top:

> We're students researching how families handle college food money, for the Swiggy Food for Thought challenge.
> It's anonymous and takes about 3 minutes. Thank you!

**B1. Where does your child stay during college?** [segment]
- Hostel
- PG or rented flat
- At home

**B2. How far from home?** [segment]
- Same city
- Same state
- Another state
- Another country

**B3. Besides college and mess fees, how much do you send per month for food?** [S4]
- Under ₹1,000
- ₹1,000–1,999
- ₹2,000–2,999
- ₹3,000–4,999
- ₹5,000–7,999
- ₹8,000 or more
- I don't send separately for food

**B4. How do you send it?** [S5: "why not UPI"]
- A monthly UPI or bank transfer
- A weekly amount
- When my child asks
- UPI Circle, an add-on card or a shared account
- Other

**B5. In the last 3 months, how many times did your child ask for extra money?** [S1]
- Never
- Once
- 2–3 times
- 4 or more times

**B6. When they ask, do you ask what it's for?** [S5, F: request categories]
- Never
- Sometimes
- Always

**B7. How often do you worry whether your child is eating properly?** [S1]
- Very often
- Sometimes
- Rarely
- Never

**B8. Do you know how the food money is actually spent?** [S1]
- Yes, clearly
- Roughly
- No idea

**B9. What would you like to know? (pick all that apply)** [S5, privacy design]
- Nothing, I trust them
- Whether the money will last the month
- Whether they're eating proper meals
- Total spent
- Every order
- An alert if they're unwell

**B10. Would you be comfortable NOT seeing individual orders, if you saw a weekly summary of proper meals and money left?** [S2, S5]
- Yes, that's enough
- Mostly, yes
- No, I'd want to see orders

Show this text exactly as written:

> **WellFed (on Swiggy).** Instead of sending cash, you set a monthly food allowance that your child spends on
> Swiggy. The app helps them make it last the month and suggests proper meals. You get a weekly summary they
> choose to share (proper meals, money left), never their individual orders. You can top up instantly when they
> ask.

**B11. Would you rather fund your child's food this way than send cash?** [S2: the core payer claim]
- Yes
- Maybe
- No, I prefer sending cash
- No, I'd use UPI Circle or a card instead

**B12. How much of the monthly food money would you put in?** [S4: allowance size]
- All of it
- About half
- A small part to try it
- None

**B13. Would you fund a small bonus your child earns after 5 healthy meals in a row?** [S4, F: healthy bonus, parent-funded]
- No
- ₹50
- ₹100
- ₹200
- More than ₹200

**B14. Would you set a small buffer your child can use without asking you?** [F: buffer]
- No
- Up to ₹200 a month
- ₹200–500 a month
- More than ₹500 a month

**B15. Would you let your child borrow from next month's allowance when short?** [F: advance]
- Yes
- Only if I'm told
- No

**B16. Biggest concern? (pick 1)** [S5]
- My child's privacy or our trust
- Payment security
- My child will overspend
- More junk food
- Only works on Swiggy
- No concern

**B17. How would you prefer to pay in?** [S5: payments]
- UPI each month
- UPI AutoPay (automatic monthly)
- Debit or credit card
- Net banking

**B18. (Optional) Anything else?**
- Paragraph answer

---

## Interview guide (5 students and 3 parents, 10 minutes each)

Ask about the last real time something happened. Record quotes word for word, with permission, and without names.

**Students**

1. "Tell me about the last time you skipped the mess. What happened next, and what did it cost?"
2. "Tell me about the last time money ran out before the month ended. What did you do?"
3. "Walk me through the last time you asked your parents for money. What did you say? What did they ask?"
4. "What would you never want your parents to see about your food? Why?"
5. (Show the concept text.) "What's the first thing you'd worry about?"
6. "What would make you stop using it after a week?"

**Parents**

1. "Walk me through the last time you sent your child money. How did you decide the amount?"
2. "What do you ask your child on the phone about food?"
3. "What would make you trust an app with this money?"
4. "Would you be OK not seeing what they order? What would you need to see instead?"

---

## Reading guide: from answers to slides

Split every result by A1 (hostel, PG, flat, home). Report n for every number.

### Slide 1: Campus insight

| Claim | Number to report | Pivot if |
|---|---|---|
| Mess skipping is common | % of hostel and PG students skipping 4+ meals in 7 days (A5) | Under 25% |
| The money comes from parents | % for whom parents are the source (A19) | Under 50%: position WellFed as a student budgeting wallet instead |
| Money runs short | % "most months" or "every month" (A24), and the median days left (A25) | Under 25% |
| Asking is awkward | % "very awkward" or "I avoid asking" (A27) | Under 20%: lead with budgeting, not the buffer |
| Money affects eating | % who skipped a meal because of money (A31) | n/a, report it as found |
| Parents worry | % of parents "very often" or "sometimes" (B7) | Under 40% |

### Slide 2: Solution

| Claim | Number to report | Pivot if |
|---|---|---|
| Students want it | % "definitely" plus "probably" (A37). Don't round up. | Under 30% |
| Students choose it over cash | % choosing any WellFed option (A41) | Under 30% |
| Parents prefer it to cash | % "yes" (B11), and % "yes" plus "maybe" | Under 30% "yes" |
| Privacy design works | % of parents "yes" or "mostly" to not seeing orders (B10) | Under 50%: rethink the parent view |

### Slide 3: Journey

- **Feature ranking:** the % "must have" for each row of A38, sorted. Lead the journey with the top 3. Cut anything
  with more "don't want" than "must have".
- **Top feature:** the most chosen in A39. Check it agrees with A38.
- **Privacy line:** the most common "never" in A35, used as the exact wording of the promise.

### Slide 4: Business impact (replace the assumptions with your data)

The business case assumes 80 of every 1,000 students' families sign up, ₹3,000 a month each, with 70% spent on
Swiggy. The survey measures each input instead:

| Input | From | Formula |
|---|---|---|
| Away from home | A1 | % hostel + PG + flat |
| Parent-funded | A19 | % "parents send" + "parents pay directly" |
| Students willing | A37 | % "definitely" (use only "definitely" for a careful estimate) |
| Parents willing | B11 | % "yes" |
| Allowance size | B3 × B12 | Median band of B3 × share from B12 (all = 1, half = 0.5, small = 0.2) |
| New spend for Swiggy | A22 | % whose money mostly goes somewhere other than Swiggy |

**Families per 1,000 students** = 1,000 × away × parent-funded × students willing × parents willing

**Monthly spend per 1,000** = families × allowance size

**Incremental for Swiggy** = monthly spend × new-spend share

Using only "definitely" and "yes" gives a careful figure. Say so on the slide, because judges trust a conservative
number they can trace.

**Healthy bonus cost to Swiggy: ₹0.** B13 shows what parents will fund, which backs the claim that the bonus is
parent-funded.

### Slide 5: Execution and risk

| Risk | Evidence | What to do |
|---|---|---|
| Students refuse visibility | % "wouldn't use" (A34), and A40 = parents seeing habits | Make the parent view opt-in and amount-only |
| Swiggy-only lock-in | A40 / B16 = "only works on Swiggy"; A12 Zomato share | Note Instamart coverage. Mention open questions honestly. |
| Payments trust | B16 = payment security, B17 | Pilot on UPI AutoPay |
| Low Student Rewards awareness | A15 | Use Student Rewards sign-up as the pilot entry point |

### How sure can you be?

Margin of error at 95% confidence, for a result near 50%:

| n | ± |
|---|---|
| 30 | 18 points |
| 50 | 14 points |
| 100 | 10 points |
| 200 | 7 points |

- **State it on the slide:** for example, "62% (n = 84, ±11)".
- **Single campus:** results describe Graphic Era students who answered, not India.
- **Say where it came from:** note the WhatsApp groups and dates you used.
