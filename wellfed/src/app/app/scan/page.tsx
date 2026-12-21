"use client";

import { GraduationCap } from "lucide-react";
import { Empty, PageHeader } from "@/components/ui";
import { useApp } from "../app-context";
import MessCheck from "./mess-check";

export default function ScanPage() {
  const { me } = useApp();
  if (me?.profile?.role !== "student") return <Empty icon={GraduationCap} title="For students" body="The mess check lives in the student app." />;
  return (
    <div className="mx-auto grid max-w-xl gap-6">
      <PageHeader title="Scan the mess" sub="Snap tonight's menu board or type it. You'll know in seconds if it's worth eating." />
      <MessCheck />
    </div>
  );
}
