/*
 * Smooth vector icons (original artwork). Decorative unless a `title` is given.
 */

interface IconProps {
  className?: string;
  title?: string;
}

function a11y(title?: string) {
  return title ? { role: "img", "aria-label": title } : { "aria-hidden": true as const };
}

export function CoinIcon({ className = "", title }: IconProps) {
  return (
    <svg viewBox="0 0 32 32" className={className} {...a11y(title)}>
      <defs>
        <radialGradient id="coin-face" cx="35%" cy="30%" r="75%">
          <stop offset="0" stopColor="#fff3b0" />
          <stop offset="0.55" stopColor="#ffd23f" />
          <stop offset="1" stopColor="#d99a00" />
        </radialGradient>
      </defs>
      <circle cx="16" cy="16" r="14" fill="url(#coin-face)" stroke="#120f2b" strokeWidth="2" />
      <circle cx="16" cy="16" r="9.5" fill="none" stroke="#d99a00" strokeWidth="2" />
      <path d="M16 10.5l1.7 3.6 3.9.4-2.9 2.6.8 3.9-3.5-2-3.5 2 .8-3.9-2.9-2.6 3.9-.4z" fill="#d99a00" />
    </svg>
  );
}

export function MemoIcon({ className = "", title }: IconProps) {
  return (
    <svg viewBox="0 0 64 64" className={className} {...a11y(title)}>
      <line x1="32" y1="6" x2="32" y2="14" stroke="#c9cde8" strokeWidth="3" strokeLinecap="round" />
      <circle cx="32" cy="6" r="4" fill="#ffd23f" stroke="#120f2b" strokeWidth="2" />
      <rect x="8" y="14" width="48" height="32" rx="12" fill="#eceaf7" stroke="#120f2b" strokeWidth="3" />
      <rect x="15" y="20" width="34" height="20" rx="7" fill="#2f7bd9" />
      <circle cx="25" cy="28" r="3.2" fill="#fff" />
      <circle cx="39" cy="28" r="3.2" fill="#fff" />
      <path d="M26 34q6 4 12 0" stroke="#9ff3ff" strokeWidth="2.5" fill="none" strokeLinecap="round" />
      <rect x="20" y="46" width="24" height="12" rx="5" fill="#9b6bff" stroke="#120f2b" strokeWidth="3" />
    </svg>
  );
}

export function MuseumIcon({ className = "", title }: IconProps) {
  return (
    <svg viewBox="0 0 64 48" className={className} {...a11y(title)}>
      <path d="M32 3 4 17h56z" fill="#eceaf7" stroke="#120f2b" strokeWidth="2.5" strokeLinejoin="round" />
      <path d="M29 8h6v3h3v4h-3v3h-6v-3h-3v-4h3z" fill="#ff4f6d" />
      <rect x="6" y="17" width="52" height="4" fill="#b4b0d4" stroke="#120f2b" strokeWidth="2" />
      {[10, 20, 30, 40, 50].map((x) => (
        <rect key={x} x={x} y="21" width="4" height="17" fill="#eceaf7" stroke="#120f2b" strokeWidth="1.5" />
      ))}
      <rect x="4" y="38" width="56" height="4" fill="#eceaf7" stroke="#120f2b" strokeWidth="2" />
      <rect x="1" y="42" width="62" height="4" rx="1" fill="#eceaf7" stroke="#120f2b" strokeWidth="2" />
    </svg>
  );
}

export function PortalIcon({ className = "", title }: IconProps) {
  return (
    <svg viewBox="0 0 64 64" className={className} {...a11y(title)}>
      <defs>
        <radialGradient id="portal-core" cx="50%" cy="55%" r="55%">
          <stop offset="0" stopColor="#9ff3ff" />
          <stop offset="0.5" stopColor="#47c8ff" />
          <stop offset="1" stopColor="#2f4bff" />
        </radialGradient>
      </defs>
      <path d="M8 58V30a24 24 0 0 1 48 0v28z" fill="#9b6bff" stroke="#120f2b" strokeWidth="3" />
      <path d="M16 58V31a16 16 0 0 1 32 0v27z" fill="url(#portal-core)" />
      <circle cx="14" cy="14" r="2" fill="#ffd23f" />
      <circle cx="52" cy="20" r="1.6" fill="#ffd23f" />
      <rect x="4" y="56" width="56" height="6" rx="2" fill="#c9cde8" stroke="#120f2b" strokeWidth="2" />
    </svg>
  );
}

export function StatueIcon({ className = "", title }: IconProps) {
  return (
    <svg viewBox="0 0 64 64" className={className} {...a11y(title)}>
      <rect x="14" y="52" width="36" height="10" rx="2" fill="#9b6bff" stroke="#120f2b" strokeWidth="2.5" />
      <path d="M12 52c2-10 10-14 20-14s18 4 20 14z" fill="#eceaf7" stroke="#120f2b" strokeWidth="2.5" />
      <rect x="27" y="30" width="10" height="10" fill="#eceaf7" stroke="#120f2b" strokeWidth="2" />
      <ellipse cx="32" cy="20" rx="10" ry="12" fill="#eceaf7" stroke="#120f2b" strokeWidth="2.5" />
      <path d="M22 16q10-12 20 0" fill="#b4b0d4" stroke="#120f2b" strokeWidth="2" />
      <circle cx="42" cy="10" r="4.5" fill="#b4b0d4" stroke="#120f2b" strokeWidth="2" />
    </svg>
  );
}

export function LockIcon({ className = "", title }: IconProps) {
  return (
    <svg viewBox="0 0 32 32" className={className} {...a11y(title)}>
      <path d="M10 14v-4a6 6 0 0 1 12 0v4" fill="none" stroke="#c9cde8" strokeWidth="3" />
      <rect x="6" y="14" width="20" height="15" rx="3" fill="#ffd23f" stroke="#120f2b" strokeWidth="2" />
      <rect x="15" y="19" width="2" height="5" rx="1" fill="#120f2b" />
    </svg>
  );
}
