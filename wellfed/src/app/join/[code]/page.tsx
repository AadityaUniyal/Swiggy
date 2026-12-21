import { Suspense } from "react";
import JoinView from "./join-view";

export const metadata = { title: "You're invited" };

async function FromParams({ params }: { params: PageProps<"/join/[code]">["params"] }) {
  const { code } = await params;
  return <JoinView code={code.toUpperCase().slice(0, 16)} />;
}

export default function JoinPage({ params }: PageProps<"/join/[code]">) {
  return (
    <Suspense fallback={<div className="skeleton mx-auto mt-20 h-96 max-w-md" />}>
      <FromParams params={params} />
    </Suspense>
  );
}
