# Problem discovery: what is still unsolved for college students

These are desk-research leads. Most sources are single-campus or small samples. **Tonight's campus research decides.**

## What the evidence says

| # | Student pain | Evidence | Already solved by someone? |
|---|---|---|---|
| 1 | **Mess food is bad, so students skip it and pay twice** (prepaid mess + delivery) | Peer-reviewed Pune study: a negative attitude to mess food predicts skipping and buying outside ([T&F 2025](https://www.tandfonline.com/doi/full/10.1080/02673843.2025.2450409)). IIT KGP dataset of 473 students: taste, hygiene, variety and academic pressure drive skipping ([Zenodo](https://zenodo.org/records/23677735)) | **Yes, partly.** Mess-skip and rebate apps exist: [Appetizer, IIT Roorkee](https://play.google.com/store/apps/details?id=in.ac.iitr.mdg.appetizer&hl=en_US), [MessEase](https://play.google.com/store/apps/details?id=com.messease.iitrpr&hl=en_US), [MessMitra](https://messmitra.com/), even a ["swiggy-mess-dinner-credit"](https://github.com/KratishaTandon1/swiggy-mess-dinner-credit) prototype. Other teams will pitch this |
| 2 | **Food money runs out mid-month.** Food is the top expense and pocket money comes from parents | Chennai, 300 students: pocket money is the income source for 81% and food the main expense for 63%. Mumbai: 40% exceed their food budget ([summary of small studies](https://www.researchgate.net/publication/389263167_Food_Delivery_Apps_in_India_A_Glimpse_into_Adoption_Patterns_Influences_Usage_Trends_Among_College_Students)) | **No food-specific product found.** UPI Circle lets parents delegate generic payments ([PhonePe](https://business.phonepe.com/articles/upi-circle-what-it-is-how-it-works-and-who-can-use-it)) but has no food context. Swiggy targets the student (Student Rewards) and employers ([Swiggy for Work / DeskEats](https://www.swiggy.com/corporate/?p=11250)), **not the parent who actually pays** |
| 3 | **Delivery is restricted on campus:** gate-only pickup, earlier cutoffs for girls' hostels (e.g. 7 pm), security bans | [Nagpur medical college ban](https://news.careers360.com/nagpur-medical-college-bans-entry-food-delivery-agents-inside-hostel-buildings-amid-rising-rape-cases-rg-kar-durgapur-assault-report), [Muthayammal gate cutoffs](https://www.muthayammal.in/hostel.php), [Pune hostel rules](https://www.mypunepulse.com/hostels-in-pune-eye-new-rules-for-online-food-deliveries-to-enhance-security/) | Not solved, but the fix needs each college's permission, which makes it slow to pilot |
| 4 | **Students want to eat healthier** | Swiggy: EatRight campus orders +40% YoY ([Swiggy, via press](https://www.mediainfoline.com/foodies/swiggys-eatright-orders-from-campuses-grow-by-over-40-yoy)) | Partly (EatRight exists) |

## The gap worth owning: #2, the payer

The student eats, but a parent usually pays. Swiggy has a product for students and one for employers. It has nothing for
**the parent who funds the student's food**, and who also worries whether their child is eating properly in the hostel.

Why this fits Swiggy:

- **Affordability without discounts.** The parent funds it, not Swiggy.
- **Prepaid, recurring, planned demand.** A monthly allowance is committed spend.
- **A new paying user.** The parent is a new customer to win.
- **A natural home for EatRight nudges.**

It's also a tested pattern: Swiggy for Work already does this for employers. This is the same model with parents as
the payer.

## Risks to design around

- **Student autonomy and privacy.** Students may hate being watched.
  → The student controls what the parent sees: a weekly "eating well" summary, never the item list.
- **"Why not just send UPI money?"**
  → Money that can only be spent on food, a top-up before the month runs out, and the summary. Validate that parents
  actually value this.
- **Payments and wallet regulation.**
  → Use existing rails (UPI, Swiggy Money / UPI Circle). Swiggy holds no new wallet in the pilot.

## Validate tonight (this decides go / no-go)

- **Students (form):**
  - Who pays for your food orders?
  - Do you run short before the month ends?
  - Would you accept a food allowance from your parents if they only see a weekly summary?
- **Parents (call 5 of your classmates' parents):**
  - Do you worry about what your child eats?
  - Would you load a monthly food-only allowance instead of sending cash?
  - What would you want to see, and what wouldn't you want to see?
