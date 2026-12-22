import { headers } from "next/headers";
import { auth } from "@/lib/api";
import { clearLink, readLink, swiggyAvailable, swiggySession, SwiggyAuthError } from "@/lib/swiggy-live";

type Coupon = { id?: string; applicable?: boolean; title?: string; subtitle?: string; description?: string; ribbon_text?: string };
type Coupons = { coupon_sections?: { title?: string; coupons?: Coupon[] }[] };

export type Offer = { title: string; detail: string; applicable: boolean; student: boolean };

// Offers Swiggy shows for a restaurant at the student's saved address.
// Read-only: fetch_food_coupons never touches the cart; nothing is applied here.
export async function GET(req: Request) {
  const { user, error } = await auth();
  if (error) return error;
  const restaurantId = new URL(req.url).searchParams.get("restaurant")?.trim() ?? "";
  if (!/^[\w-]{1,40}$/.test(restaurantId)) return Response.json({ offers: [] });
  const link = swiggyAvailable((await headers()).get("host")) ? await readLink(user.id) : null;
  if (!link?.addressId) return Response.json({ offers: [] });

  try {
    const data = await swiggySession(link).call<Coupons>("food", "fetch_food_coupons", { restaurantId, addressId: link.addressId });
    const seen = new Set<string>();
    const offers: Offer[] = [];
    for (const c of (data.coupon_sections ?? []).flatMap((s) => s.coupons ?? [])) {
      const title = (c.title ?? c.ribbon_text ?? "").trim();
      if (!title || seen.has(title.toLowerCase())) continue;
      seen.add(title.toLowerCase());
      const detail = (c.subtitle ?? c.description ?? "").trim();
      offers.push({ title, detail, applicable: c.applicable !== false, student: /student/i.test(`${title} ${detail} ${c.description ?? ""}`) });
    }
    // Student offers first, then ones that apply now.
    offers.sort((a, b) => Number(b.student) - Number(a.student) || Number(b.applicable) - Number(a.applicable));
    return Response.json({ offers: offers.slice(0, 4) });
  } catch (e) {
    if (e instanceof SwiggyAuthError) await clearLink();
    return Response.json({ offers: [] });
  }
}
