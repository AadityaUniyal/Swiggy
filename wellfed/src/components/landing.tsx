"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";

// Slides children in once they scroll into view.
export function Reveal({ children, delay = 0, className = "" }: { children: ReactNode; delay?: 0 | 1 | 2 | 3; className?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const [inView, setInView] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) { setInView(true); io.disconnect(); } }, { threshold: 0.15 });
    io.observe(el);
    return () => io.disconnect();
  }, []);
  return <div ref={ref} data-in={inView} className={`reveal ${delay ? `reveal-delay-${delay}` : ""} ${className}`}>{children}</div>;
}

// A phone frame for product screens: thick ink bezel with a hard sticker shadow.
export function Phone({ children, className = "" }: { children: ReactNode; className?: string }) {
  return (
    <div className={`relative mx-auto w-[280px] rounded-[2.75rem] border-2 border-ink bg-ink p-[8px] shadow-[8px_8px_0_var(--color-grape)] ${className}`}>
      <div className="relative h-[560px] overflow-hidden rounded-[2.3rem] bg-canvas">
        <div className="absolute inset-x-0 top-0 z-20 flex h-9 items-center justify-between px-6 text-[11px] font-bold text-ink" aria-hidden>
          <span className="num">9:41</span>
          <span className="absolute left-1/2 top-2 h-[22px] w-[78px] -translate-x-1/2 rounded-full bg-ink" />
          <span className="flex items-center gap-1">
            <span className="flex items-end gap-[2px]">{[4, 6, 8, 10].map((h) => <span key={h} className="w-[3px] rounded-sm bg-ink" style={{ height: h }} />)}</span>
            <span className="ml-1 h-[10px] w-[20px] rounded-[3px] border border-ink p-[1px]"><span className="block h-full w-3/4 rounded-[1px] bg-ink" /></span>
          </span>
        </div>
        {children}
      </div>
    </div>
  );
}

type Beat = { time: string; title: string; body: string; screen: ReactNode; tone: "problem" | "fix" };

// Scrollytelling: text beats scroll by while the sticky phone swaps screens.
export function Story({ beats }: { beats: Beat[] }) {
  const [active, setActive] = useState(0);
  const refs = useRef<(HTMLDivElement | null)[]>([]);
  useEffect(() => {
    const io = new IntersectionObserver(
      (entries) => entries.forEach((e) => { if (e.isIntersecting) setActive(Number((e.target as HTMLElement).dataset.i)); }),
      { rootMargin: "-45% 0px -45% 0px" },
    );
    refs.current.forEach((r) => r && io.observe(r));
    return () => io.disconnect();
  }, []);
  const beat = beats[active];
  const firstFix = beats.findIndex((b) => b.tone === "fix");
  return (
    <div className="grid gap-4 lg:grid-cols-[1fr_320px] lg:gap-20">
      <div className="min-w-0">
        {beats.map((b, i) => (
          <div key={i} data-i={i} ref={(el) => { refs.current[i] = el; }}
            className={`flex flex-col justify-center py-12 transition-opacity duration-500 lg:min-h-[80vh] lg:py-0 ${i === active ? "opacity-100" : "lg:opacity-30"}`}>
            {i === firstFix && (
              <div className="mb-10 w-fit -rotate-2 rounded-2xl border-2 border-ink bg-lime px-4 py-2 font-display text-2xl font-extrabold tracking-tight shadow-[4px_4px_0_var(--color-ink)] lg:mb-14">
                Then WellFed.
              </div>
            )}
            <span className={`sticker w-fit ${b.tone === "problem" ? "bg-pink" : "bg-lime"}`}>{b.time}</span>
            <h3 className="mt-4 max-w-xl font-display text-[2rem] font-extrabold leading-[1.05] tracking-tight sm:text-5xl">{b.title}</h3>
            <p className="mt-4 max-w-lg text-[17px] leading-relaxed text-ink-2">{b.body}</p>
            <div className="mt-8 h-[472px] lg:hidden">
              <Phone className="origin-top scale-[0.8]">{b.screen}</Phone>
            </div>
          </div>
        ))}
      </div>
      <div className="hidden lg:block">
        <div className="sticky top-[12vh]">
          <Phone>
            <div key={active} className="animate-rise h-full">{beat.screen}</div>
          </Phone>
          <div className="mt-8 flex justify-center gap-1.5" aria-hidden>
            {beats.map((b, i) => (
              <span key={i} className={`h-2.5 rounded-full border-[1.5px] border-ink transition-all duration-300 ${i === active ? "w-7" : "w-2.5"} ${i === active ? (b.tone === "problem" ? "bg-pink" : "bg-lime") : "bg-surface"}`} />
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
