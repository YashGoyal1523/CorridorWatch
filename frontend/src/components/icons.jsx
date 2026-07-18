// Small hand-rolled stroke-icon set (no external icon dependency). All 24x24,
// stroke = currentColor, so they inherit whatever text color/size is applied.
const base = {
  viewBox: "0 0 24 24",
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 2,
  strokeLinecap: "round",
  strokeLinejoin: "round",
};

export function IconChevronLeft({ className }) {
  return (
    <svg {...base} className={className}>
      <polyline points="15,18 9,12 15,6" />
    </svg>
  );
}

export function IconActivity({ className }) {
  return (
    <svg {...base} className={className}>
      <polyline points="2,12 7,12 10,4 14,20 17,12 22,12" />
    </svg>
  );
}

export function IconAlertTriangle({ className }) {
  return (
    <svg {...base} className={className}>
      <path d="M12 3 L22 20 L2 20 Z" />
      <line x1="12" y1="9" x2="12" y2="14" />
      <circle cx="12" cy="17.2" r="0.6" fill="currentColor" stroke="none" />
    </svg>
  );
}

export function IconWifiOff({ className }) {
  return (
    <svg {...base} className={className}>
      <path d="M2 8C7 3 17 3 22 8" opacity="0.5" />
      <path d="M5 12c4-3.5 10-3.5 14 0" opacity="0.75" />
      <path d="M9 16c1.5-1.5 4.5-1.5 6 0" />
      <circle cx="12" cy="20" r="1" fill="currentColor" stroke="none" />
      <line x1="2" y1="2" x2="22" y2="22" />
    </svg>
  );
}

export function IconRadio({ className }) {
  return (
    <svg {...base} className={className}>
      <circle cx="12" cy="12" r="2" fill="currentColor" stroke="none" />
      <path d="M8.5 8.5a5 5 0 000 7" />
      <path d="M15.5 8.5a5 5 0 010 7" />
      <path d="M5.3 5.3a9 9 0 000 13.4" />
      <path d="M18.7 5.3a9 9 0 010 13.4" />
    </svg>
  );
}

export function IconHome({ className }) {
  return (
    <svg {...base} className={className}>
      <path d="M3 11 L12 3 L21 11" />
      <path d="M5 10v10h14V10" />
    </svg>
  );
}

export function IconHeartPulse({ className }) {
  return (
    <svg {...base} className={className}>
      <path d="M12 20.5s-7-4.35-9.3-8.2C1 9.2 2.3 5.6 5.7 4.8c2-.5 4 .3 6.3 3 2.3-2.7 4.3-3.5 6.3-3 3.4.8 4.7 4.4 3 7.5C19 16.15 12 20.5 12 20.5z" />
    </svg>
  );
}

export function IconBarChart({ className }) {
  return (
    <svg {...base} className={className}>
      <line x1="6" y1="20" x2="6" y2="10" />
      <line x1="12" y1="20" x2="12" y2="4" />
      <line x1="18" y1="20" x2="18" y2="14" />
    </svg>
  );
}

export function IconZap({ className }) {
  return (
    <svg {...base} className={className} fill="currentColor" stroke="none">
      <polygon points="13,2 3,14 10,14 8,22 21,10 14,10" />
    </svg>
  );
}

export function IconRotateCcw({ className }) {
  return (
    <svg {...base} className={className}>
      <path d="M3 12a9 9 0 1 0 3-6.7" />
      <polyline points="3,3 3,8 8,8" />
    </svg>
  );
}

export function IconPlay({ className }) {
  return (
    <svg {...base} className={className} fill="currentColor" stroke="none">
      <polygon points="6,4 20,12 6,20" />
    </svg>
  );
}

export function IconInfo({ className }) {
  return (
    <svg {...base} className={className}>
      <circle cx="12" cy="12" r="9" />
      <line x1="12" y1="11" x2="12" y2="16.5" />
      <circle cx="12" cy="7.8" r="0.6" fill="currentColor" stroke="none" />
    </svg>
  );
}

export function IconPawPrint({ className }) {
  return (
    <svg {...base} className={className} fill="currentColor" stroke="none">
      <circle cx="7" cy="8" r="1.8" />
      <circle cx="12" cy="6" r="1.8" />
      <circle cx="17" cy="8" r="1.8" />
      <path d="M12 11c-3 0-6 2.4-6 5.2 0 1.7 1.4 2.8 3 2.8 1 0 1.7-.4 3-.4s2 .4 3 .4c1.6 0 3-1.1 3-2.8 0-2.8-3-5.2-6-5.2z" />
    </svg>
  );
}
