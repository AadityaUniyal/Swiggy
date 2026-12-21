import { z } from "zod";
import { db, dbError } from "@/lib/supabase";
import { setOrganizerToken } from "@/lib/organizer";

const Body = z.object({
  organizer_name: z.string().trim().min(1).max(40),
  occasion: z.enum(["birthday", "farewell", "fest", "treat", "other"]),
  honoree: z.string().trim().min(1).max(40),
  event_at: z.iso.datetime({ offset: true }),
  per_person: z.number().int().min(50).max(5000),
  expected_members: z.number().int().min(2).max(40),
  city: z.string().trim().max(40).default("Dehradun"),
  brief: z.string().trim().max(500).default(""),
});

export async function POST(req: Request) {
  const parsed = Body.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return Response.json({ error: "Please check the form fields." }, { status: 400 });
  const b = parsed.data;
  const { data, error } = await db().rpc("create_pool", {
    p_organizer_name: b.organizer_name, p_occasion: b.occasion, p_honoree: b.honoree, p_event_at: b.event_at,
    p_per_person: b.per_person, p_expected_members: b.expected_members, p_city: b.city, p_brief: b.brief,
  });
  if (error) return Response.json({ error: dbError(error.message) }, { status: 400 });
  await setOrganizerToken(data.slug, data.organizer_token);
  return Response.json({ slug: data.slug });
}
