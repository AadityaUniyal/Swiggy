// WellFed brand primitives: logo mark, wordmark and avatars.
// Mark: a full bowl with one dot above it, on a lime sticker.

export function LogoMark({ size = 32, className = "" }: { size?: number; className?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" className={className} aria-hidden="true">
      <rect x="2" y="2" width="60" height="60" rx="18" fill="var(--color-lime)" stroke="var(--color-ink)" strokeWidth="4" />
      <circle cx="32" cy="19.5" r="4.5" fill="var(--color-ink)" />
      <path d="M14 30H50C50 40.5 42 48.5 32 48.5C22 48.5 14 40.5 14 30Z" fill="var(--color-ink)" />
    </svg>
  );
}

export function Wordmark({ size = 28, className = "" }: { size?: number; className?: string }) {
  return (
    <span className={`inline-flex items-center gap-2 ${className}`}>
      <LogoMark size={size} />
      <span className="font-display font-extrabold tracking-tight text-ink" style={{ fontSize: size * 0.72 }}>WellFed</span>
    </span>
  );
}

const ROLE_BG = { student: "var(--color-lime-soft)", parent: "var(--color-pink-soft)" } as const;

// Profile avatar: the emoji the user picked, on a sticker circle.
export function EmojiAvatar({ emoji, role = "student", size = 40, className = "" }: { emoji: string; role?: "student" | "parent"; size?: number; ring?: boolean; className?: string }) {
  return (
    <span
      className={`inline-grid shrink-0 place-items-center rounded-full border-2 border-ink ${className}`}
      style={{ width: size, height: size, fontSize: size * 0.5, background: ROLE_BG[role] }}
      role="img"
      aria-label="avatar"
    >
      {emoji || "🙂"}
    </span>
  );
}

export const AVATARS = ["🦊", "🐼", "🐯", "🦁", "🐸", "🐨", "🐙", "🦄", "🐻", "🐰", "🐥", "🌻", "🍜", "🥟", "🧋", "🎧", "👩", "👨", "👵", "👴"];
