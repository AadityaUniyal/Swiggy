import { Suspense } from "react";
import JoinView from "./join-view";

export const metadata = { title: "You're invited" };

async function FromParams({ params }: { params: PageProps<"/join/[code]">["params"] }) {
  const { code } = await params;
  return <JoinView code={code.toUpperCase().slice(0, 16)} />;
}

export default function JoinPage({ params }: PageProps<"/join/[code]">) {
  return (
    <Suspense fallback={<div className="min-h-dvh bg-pink-soft px-5 pt-24"><div className="skeleton mx-auto h-[460px] max-w-md" /></div>}>
      <FromParams params={params} />
    </Suspense>
  );
}
