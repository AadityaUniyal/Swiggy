import { GraduationCap, HeartHandshake } from "lucide-react";

// Posts to /api/demo, which signs in to a shared demo family. Works without JavaScript.
export function DemoButtons({ className = "", compact = false }: { className?: string; compact?: boolean }) {
  const btn = `btn-ghost press ${compact ? "h-11 flex-1 px-3 text-sm" : "h-12 px-5 text-[15px]"}`;
  return (
    <form action="/api/demo" method="post" className={className}>
      <p className="text-[13px] font-bold text-muted">Just looking? Try it with a demo family, no sign-up.</p>
      <div className="mt-2.5 flex flex-wrap gap-2.5">
        <button name="as" value="student" className={btn}><GraduationCap className="size-4" aria-hidden />Try as a student</button>
        <button name="as" value="parent" className={btn}><HeartHandshake className="size-4" aria-hidden />Try as a parent</button>
      </div>
    </form>
  );
}
