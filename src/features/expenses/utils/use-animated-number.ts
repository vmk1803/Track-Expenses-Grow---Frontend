import { useEffect, useRef, useState } from "react";

const DURATION_MS = 1000;

/** Counts from the last shown number to `target` when it changes. Jumps if motion is reduced. */
export function useAnimatedNumber(target: number, startFrom = target): number {
  const [shown, setShown] = useState(startFrom);
  const shownRef = useRef(startFrom);

  useEffect(() => {
    const from = shownRef.current;
    if (from === target) {
      return;
    }

    const isMotionReduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let startedAt: number | null = null;
    let frame = requestAnimationFrame(function step(now) {
      startedAt ??= now;
      const progress = isMotionReduced ? 1 : Math.min((now - startedAt) / DURATION_MS, 1);
      const eased = 1 - (1 - progress) ** 4;
      shownRef.current = progress === 1 ? target : from + (target - from) * eased;
      setShown(shownRef.current);
      if (progress < 1) {
        frame = requestAnimationFrame(step);
      }
    });

    return () => cancelAnimationFrame(frame);
  }, [target]);

  return shown;
}
