import { Suspense } from "react";
import Dashboard from "./dashboard";

async function FromParams({ params, searchParams }: PageProps<"/f/[slug]">) {
  const { slug } = await params;
  const { as } = await searchParams;
  return <Dashboard slug={slug} as={as === "parent" || as === "student" ? as : undefined} />;
}

export default function FamilyPage(props: PageProps<"/f/[slug]">) {
  return (
    <Suspense fallback={<div className="card text-muted">Loading…</div>}>
      <FromParams {...props} />
    </Suspense>
  );
}
