import { Suspense } from "react";
import PoolView from "./pool-view";

async function PoolFromParams({ params }: { params: PageProps<"/p/[slug]">["params"] }) {
  const { slug } = await params;
  return <PoolView slug={slug} />;
}

export default function PoolPage({ params }: PageProps<"/p/[slug]">) {
  return (
    <Suspense fallback={<div className="card text-muted">Loading pool…</div>}>
      <PoolFromParams params={params} />
    </Suspense>
  );
}
