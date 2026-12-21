"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";

// Fades/slides children in once they scroll into view.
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

export function Phone({ children, className = "" }: { children: ReactNode; className?: string }) {
  return (
    <div className={`relative mx-auto w-[280px] rounded-[2.6rem] bg-ink p-2.5 shadow-[0_30px_80px_-20px_rgba(23,36,29,0.45)] ${className}`}>
      <div className="absolute left-1/2 top-3 z-10 h-5 w-20 -translate-x-1/2 rounded-full bg-ink" />
      <div className="relative h-[540px] overflow-hidden rounded-[2.1rem] bg-cream">{children}</div>
    </div>
  );
}

type Beat = { time: string; title: string; body: string; screen: ReactNode; tone: "problem" | "fix" };

// Scrollytelling: text beats scroll by while the phone on the right swaps screens.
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
  return (
    <div className="grid gap-10 lg:grid-cols-[1fr_340px] lg:gap-16">
      <div>
        {beats.map((b, i) => (
          <div key={i} data-i={i} ref={(el) => { refs.current[i] = el; }}
            className={`flex flex-col justify-center py-10 lg:py-0 transition-opacity duration-500 lg:min-h-[85vh] ${i === active ? "opacity-100" : "lg:opacity-35"}`}>
            <span className={`chip w-fit ${b.tone === "problem" ? "bg-berry-soft text-berry" : "bg-leaf-soft text-leaf-dark"}`}>{b.time}</span>
            <h3 className="mt-4 max-w-xl font-display text-4xl font-extrabold leading-[1.05] tracking-tight sm:text-5xl">{b.title}</h3>
            <p className="mt-4 max-w-lg text-lg text-muted">{b.body}</p>
            <div className="mt-6 h-[445px] lg:hidden"><Phone className="origin-top scale-[0.78]">{b.screen}</Phone></div>
          </div>
        ))}
      </div>
      <div className="hidden lg:block">
        <div className="sticky top-[12vh]">
          <Phone>
            <div key={active} className="animate-rise h-full">{beat.screen}</div>
          </Phone>
          <div className="mt-5 flex justify-center gap-1.5">
            {beats.map((b, i) => (
              <span key={i} className={`h-1.5 rounded-full transition-all ${i === active ? "w-6" : "w-2"} ${b.tone === "problem" ? "bg-berry" : "bg-leaf"} ${i === active ? "" : "opacity-30"}`} />
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
