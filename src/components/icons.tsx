const PATHS = {
  leaf: "M5 20C4 10 11 4 21 4c0 10-5 16-14 15M4 21c2-6 6-10 11-12",
  home: "M4 11l8-7 8 7v9h-5v-6H9v6H4v-9Z",
  search: "M11 18a7 7 0 1 0 0-14 7 7 0 0 0 0 14ZM20 20l-4-4",
  cart: "M3 4h2l2.5 11h10L20 7H6M9 20h.01M17 20h.01",
  box: "M12 3l8 4.5v9L12 21l-8-4.5v-9L12 3ZM4 7.5l8 4.5 8-4.5M12 12v9",
  cash: "M3 6h18v12H3V6ZM12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6ZM6 9v.01M18 15v.01",
  qr: "M4 4h6v6H4V4ZM14 4h6v6h-6V4ZM4 14h6v6H4v-6ZM14 14h2v2h-2v-2ZM18 18h2v2h-2v-2ZM18 14h2M14 20h2",
  truck: "M3 6h11v10H3V6ZM14 10h4l3 3v3h-7v-6ZM7 19a2 2 0 1 0 0-4 2 2 0 0 0 0 4ZM17 19a2 2 0 1 0 0-4 2 2 0 0 0 0 4Z",
  list: "M9 6h11M9 12h11M9 18h11M4 6h.01M4 12h.01M4 18h.01",
  check: "M5 12.5l4.5 4.5L19 7.5",
  alert: "M12 8v5M12 16.5v.01M12 3l9.5 17h-19L12 3Z",
  chat: "M4 20l1.5-4.5A8 8 0 1 1 9 19L4 20Z",
  settings: "M4 7h10M18 7h2M4 17h2M10 17h10M16 9a2 2 0 1 0 0-4 2 2 0 0 0 0 4ZM8 19a2 2 0 1 0 0-4 2 2 0 0 0 0 4Z",
  shop: "M4 10v10h16V10M3 10l2-6h14l2 6H3ZM10 20v-6h4v6",
  logout: "M10 4H5v16h5M15 8l4 4-4 4M19 12H9",
  user: "M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8ZM4 21c0-4 3.5-6 8-6s8 2 8 6",
  plus: "M12 5v14M5 12h14",
  minus: "M5 12h14",
  arrow: "M5 12h14M13 6l6 6-6 6",
  back: "M19 12H5M11 6l-6 6 6 6",
  phone: "M7 3h10v18H7V3ZM11 18h2",
  shield: "M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6l8-3ZM9 12l2 2 4-4",
  repeat: "M4 12a8 8 0 0 1 14-5.3M20 4v4h-4M20 12a8 8 0 0 1-14 5.3M4 20v-4h4",
  trash: "M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13",
  grid: "M4 4h7v7H4V4ZM13 4h7v7h-7V4ZM4 13h7v7H4v-7ZM13 13h7v7h-7v-7Z",
  spark: "M12 3v4M12 17v4M3 12h4M17 12h4M6 6l2.5 2.5M15.5 15.5L18 18M6 18l2.5-2.5M15.5 8.5L18 6",
} as const;

export type IconName = keyof typeof PATHS;

/** Icons are decorative. The text or label beside them carries the meaning. */
export function Icon({ name, className = "size-5" }: { name: IconName; className?: string }) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      className={`shrink-0 ${className}`}
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d={PATHS[name]} />
    </svg>
  );
}

export function Logo({ name, light = false }: { name: string; light?: boolean }) {
  return (
    <span className="flex min-w-0 items-center gap-2.5">
      <span className={`grid size-10 shrink-0 rotate-[-8deg] place-items-center rounded-2xl shadow-soft ${light ? "bg-lime text-brand-dark" : "bg-brand-dark text-lime"}`}>
        <Icon name="leaf" className="size-5" />
      </span>
      <span className={`truncate font-display text-xl font-bold tracking-tight ${light ? "text-white" : "text-ink"}`}>{name}</span>
    </span>
  );
}

/**
 * Soft glowing colours that drift slowly behind a dark panel. Purely
 * decorative, and still for anyone who has reduced motion turned on.
 */
export function Aurora({ className = "" }: { className?: string }) {
  return (
    <div aria-hidden="true" className={`pointer-events-none absolute inset-0 overflow-hidden ${className}`}>
      <div className="absolute -top-1/3 -left-1/4 size-[70%] animate-float rounded-full bg-brand opacity-60 blur-3xl" />
      <div className="absolute -right-1/4 -bottom-1/3 size-[65%] animate-float rounded-full bg-lime opacity-35 blur-3xl [animation-delay:-5s]" />
      <div className="absolute top-1/4 right-1/4 size-[40%] animate-float rounded-full bg-accent opacity-25 blur-3xl [animation-delay:-9s]" />
      <div className="absolute inset-0 bg-[linear-gradient(rgb(255_255_255/0.06)_1px,transparent_1px),linear-gradient(90deg,rgb(255_255_255/0.06)_1px,transparent_1px)] bg-[size:48px_48px] [mask-image:radial-gradient(ellipse_at_center,black_30%,transparent_75%)]" />
    </div>
  );
}

/** Decorative bottles and leaves for banners. */
export function HeroArt({ className }: { className?: string }) {
  return (
    <svg aria-hidden="true" viewBox="0 0 320 260" className={className} fill="none">
      <circle cx="170" cy="140" r="110" fill="#fff" opacity="0.12" />
      <path d="M40 230c-10-60 30-110 100-120-5 70-45 115-100 120Z" fill="#9be3b4" />
      <path d="M40 230c20-40 45-70 95-115" stroke="#064d22" strokeOpacity=".35" strokeWidth="4" strokeLinecap="round" />
      <rect x="150" y="70" width="70" height="150" rx="18" fill="#fff" />
      <rect x="165" y="44" width="40" height="32" rx="8" fill="#f26b1d" />
      <rect x="160" y="120" width="50" height="50" rx="10" fill="#e8f6ed" />
      <path d="M172 158c-2-14 7-24 22-26 0 15-8 24-22 26Z" fill="#0c7f3a" />
      <rect x="228" y="120" width="56" height="100" rx="14" fill="#ffd9bf" />
      <rect x="240" y="104" width="32" height="22" rx="6" fill="#fff" />
      <path d="M300 230c8-45-15-80-60-90 0 50 25 85 60 90Z" fill="#6fd096" />
    </svg>
  );
}
