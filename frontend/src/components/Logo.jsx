// Brand mark: three connected nodes along a curved path, standing in for
// sensor hubs strung along the forest corridor. Used in every header so the
// three views (dashboard / herder / villager) read as one product.
export function Mark({ className = "h-8 w-8" }) {
  return (
    <svg viewBox="0 0 32 32" className={className}>
      <rect width="32" height="32" rx="9" fill="var(--color-accent)" />
      <path
        d="M7 22c3-7 7-10 9-13"
        stroke="white"
        strokeOpacity="0.9"
        strokeWidth="2"
        fill="none"
        strokeLinecap="round"
      />
      <path
        d="M16 9c2 3 6 6 9 4"
        stroke="white"
        strokeOpacity="0.9"
        strokeWidth="2"
        fill="none"
        strokeLinecap="round"
      />
      <circle cx="7" cy="22" r="2.4" fill="white" />
      <circle cx="16" cy="9" r="2.4" fill="white" />
      <circle cx="25" cy="13" r="2.4" fill="white" />
    </svg>
  );
}

export default function Logo({ className = "" }) {
  return (
    <div className={`flex items-center gap-3 ${className}`}>
      <Mark />
      <span className="text-lg font-semibold tracking-tight">Corridor Watch</span>
    </div>
  );
}
