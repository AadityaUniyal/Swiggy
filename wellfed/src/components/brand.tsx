// WellFed brand primitives: logo mark, wordmark and avatars.
// Mark: a full bowl with one dot above it, a meal that's taken care of.

export function LogoMark({ size = 32, className = "" }: { size?: number; className?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" className={className} aria-hidden="true">
      <rect width="64" height="64" rx="18" fill="var(--color-accent)" />
      <circle cx="32" cy="19" r="4.5" fill="#fff" />
      <path d="M13 30H51C51 41.6 42.5 50 32 50C21.5 50 13 41.6 13 30Z" fill="#fff" />
    </svg>
  );
}

export function Wordmark({ size = 28, className = "" }: { size?: number; className?: string }) {
  return (
    <span className={`inline-flex items-center gap-2 ${className}`}>
      <LogoMark size={size} />
      <span className="font-display font-semibold tracking-tight text-ink" style={{ fontSize: size * 0.68 }}>WellFed</span>
    </span>
  );
}

// Profile avatar: the emoji the user picked, on a soft neutral circle.
export function EmojiAvatar({ emoji, size = 40, className = "" }: { emoji: string; role?: "student" | "parent"; size?: number; ring?: boolean; className?: string }) {
  return (
    <span
      className={`inline-grid shrink-0 place-items-center rounded-full bg-sunken shadow-[inset_0_0_0_1px_rgba(17,17,24,0.06)] ${className}`}
      style={{ width: size, height: size, fontSize: size * 0.5 }}
      role="img"
      aria-label="avatar"
    >
      {emoji || "🙂"}
    </span>
  );
}

export const AVATARS = ["🦊", "🐼", "🐯", "🦁", "🐸", "🐨", "🐙", "🦄", "🐻", "🐰", "🐥", "🌻", "🍜", "🥟", "🧋", "🎧", "👩", "👨", "👵", "👴"];
