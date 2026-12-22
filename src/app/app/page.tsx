"use client";

import { Compass } from "lucide-react";
import { Empty } from "@/components/ui";
import { useApp } from "./app-context";
import ParentHome from "./parent-home";
import StudentHome from "./student-home";

export default function Home() {
  const { me } = useApp();
  if (!me?.profile) return null;
  if (me.profile.role === "parent") return <ParentHome profile={me.profile} families={me.families ?? []} />;
  if (!me.family) return <Empty icon={Compass} title="Almost set up" body="We couldn't find your allowance account. Finish onboarding to create it." />;
  return <StudentHome profile={me.profile} family={me.family} />;
}
