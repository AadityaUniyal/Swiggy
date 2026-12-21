import { Suspense } from "react";
import { db } from "@/lib/supabase";
import { inr } from "@/lib/money";
import { Avatar } from "@/components/brand";
import JoinForm from "./join-form";

export const metadata = { title: "Join WellFed" };

async function Invite({ params }: { params: PageProps<"/join/[slug]">["params"] }) {
  const { slug } = await params;
  const { data } = await db().rpc("invite_preview", { p_slug: slug });
  if (!data) return <div className="card">This invite link isn&apos;t valid. Ask your child to send it again.</div>;
  return (
    <div className="mx-auto grid max-w-xl gap-6">
      <div className="card flex items-center gap-4">
        <Avatar name={data.student_name} role="student" size={56} />
        <div>
          <h1 className="font-display text-2xl font-extrabold">{data.student_name} invited you to WellFed</h1>
          <p className="text-muted">{data.college} · usually spends about {inr(data.monthly_need)} a month on food outside the mess</p>
        </div>
      </div>
      {data.parent_joined ? (
        <div className="card">A parent has already joined. If that was you, open WellFed on the same phone you used.</div>
      ) : (
        <JoinForm slug={slug} studentName={data.student_name} />
      )}
      <ul className="grid gap-2 text-sm text-muted">
        <li>✓ The money can only be spent on food on Swiggy.</li>
        <li>✓ Every Sunday you see how many meals were eaten and how healthy they were.</li>
        <li>✓ You never see exactly what was ordered. {data.student_name} decides what&apos;s shared.</li>
      </ul>
    </div>
  );
}

export default function JoinPage({ params }: PageProps<"/join/[slug]">) {
  return (
    <Suspense fallback={<div className="card text-muted">Loading invite…</div>}>
      <Invite params={params} />
    </Suspense>
  );
}
