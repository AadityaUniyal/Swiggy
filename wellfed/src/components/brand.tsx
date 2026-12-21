// WellFed brand primitives: logo mark, wordmark and person avatars.
// Mark: a bowl (care, a full meal) with a heart rising like steam (made with love, from home).

export function LogoMark({ size = 36, className = "" }: { size?: number; className?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" className={className} aria-hidden="true">
      <rect width="64" height="64" rx="16" fill="var(--color-leaf)" />
      <path d="M32 27.5C23 21.5 24.5 12 32 16.5C39.5 12 41 21.5 32 27.5Z" fill="var(--color-turmeric)" />
      <path d="M11 32H53C53 43.6 43.6 53 32 53C20.4 53 11 43.6 11 32Z" fill="var(--color-cream)" />
      <path d="M17 37.5H47" stroke="var(--color-leaf)" strokeWidth="2.5" strokeLinecap="round" opacity=".35" />
    </svg>
  );
}

export function Wordmark({ size = 34 }: { size?: number }) {
  return (
    <span className="inline-flex items-center gap-2.5">
      <LogoMark size={size} />
      <span className="font-display text-2xl font-extrabold tracking-tight text-ink">
        Well<span className="text-leaf">Fed</span>
      </span>
    </span>
  );
}

// Friendly generated avatars: a soft blob in the person's role colour with their initials.
const ROLE = {
  parent: { bg: "var(--color-turmeric-soft)", fg: "var(--color-turmeric-ink)" },
  student: { bg: "var(--color-leaf-soft)", fg: "var(--color-leaf-dark)" },
} as const;

export function Avatar({ name, role, size = 40 }: { name: string; role: keyof typeof ROLE; size?: number }) {
  const initials = name.trim().split(/\s+/).slice(0, 2).map((w) => w[0]?.toUpperCase() ?? "").join("") || "?";
  const c = ROLE[role];
  return (
    <svg width={size} height={size} viewBox="0 0 40 40" role="img" aria-label={`${name} (${role})`}>
      <path d="M20 1.5C31 1.5 38.5 8 38.5 19.5S31.5 38.5 20 38.5 1.5 31 1.5 20 9 1.5 20 1.5Z" fill={c.bg} />
      <text x="20" y="25" textAnchor="middle" fontSize="14" fontWeight="700" fill={c.fg} fontFamily="var(--font-display), sans-serif">
        {initials}
      </text>
    </svg>
  );
}

// Profile avatar: the emoji the user picked, on a soft blob in their role colour.
export function EmojiAvatar({ emoji, role, size = 44, ring = false }: { emoji: string; role: keyof typeof ROLE; size?: number; ring?: boolean }) {
  const c = ROLE[role];
  return (
    <span
      className={`inline-grid shrink-0 place-items-center rounded-[38%] ${ring ? "ring-4 ring-white" : ""}`}
      style={{ width: size, height: size, background: c.bg, fontSize: size * 0.52 }}
      role="img"
      aria-label={`${role} avatar`}
    >
      {emoji || "🙂"}
    </span>
  );
}

export const AVATARS = ["🦊", "🐼", "🐯", "🦁", "🐸", "🐨", "🐙", "🦄", "🐻", "🐰", "🐥", "🌻", "🍜", "🥟", "🧋", "🎧", "👩", "👨", "👵", "👴"];
