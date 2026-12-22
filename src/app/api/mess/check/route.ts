import { z } from "zod";
import { auth, rpc, fail } from "@/lib/api";
import { analyseMess } from "@/lib/mess";
import { makeTicket } from "@/lib/sign";

export const maxDuration = 60;

const Body = z.object({
  text: z.string().trim().max(600).optional(),
  ocr: z.string().max(4000).optional(), // text the phone read off the photo (used when no vision AI is set up)
  image: z.object({ data: z.string().max(6_000_000), mediaType: z.enum(["image/jpeg", "image/png", "image/webp"]) }).optional(),
}).refine((b) => b.text || b.image || b.ocr !== undefined, "Add a photo or type the menu.");

// Read today's mess menu (photo or text) and decide: eat mess, eat + add-on, or order.
// Returns a signed ticket so the verdict can be logged without the browser editing it.
export async function POST(req: Request) {
  const { client, user, error } = await auth();
  if (error) return error;
  const me = await rpc<{ profile: { veg: boolean } | null }>(client, "me");
  if (me.error) return me.error;
  const parsed = Body.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return fail(parsed.error.issues[0]?.message ?? "Add a photo or type the menu.");
  const result = await analyseMess({ ...parsed.data, veg: !!me.data?.profile?.veg });
  if (result.needs_ocr) return Response.json({ needs_ocr: true });
  const ticket = makeTicket({ uid: user.id, healthy: result.healthy, score: result.score, items: result.items.slice(0, 8), addon_id: result.addon_item?.id });
  return Response.json({ ...result, ticket });
}
