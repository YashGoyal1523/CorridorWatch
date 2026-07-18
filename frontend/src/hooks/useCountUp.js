import { useEffect, useRef, useState } from "react";

// Animates a displayed integer toward `target` whenever it changes. Used for
// the dashboard's headline stats so a refreshed number draws the eye instead
// of silently swapping.
export function useCountUp(target, durationMs = 600) {
  const [value, setValue] = useState(target ?? 0);
  const fromRef = useRef(target ?? 0);

  useEffect(() => {
    if (target == null) return;
    const from = fromRef.current;
    const delta = target - from;
    if (delta === 0) return;

    const start = performance.now();
    let frame;

    function tick(now) {
      const progress = Math.min((now - start) / durationMs, 1);
      const eased = 1 - (1 - progress) ** 3;
      setValue(Math.round(from + delta * eased));
      if (progress < 1) frame = requestAnimationFrame(tick);
      else fromRef.current = target;
    }

    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [target, durationMs]);

  return target == null ? null : value;
}
