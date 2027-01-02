import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

const TONE_CLASSES = {
  brand: "stroke-brand dark:stroke-emerald-500",
  danger: "stroke-rose-500",
  muted: "stroke-slate-400 dark:stroke-slate-500",
};

export type ProgressRingTone = keyof typeof TONE_CLASSES;

type ProgressRingProps = {
  /** Values above 100 show a full ring. */
  percent: number;
  /** Width and height in pixels. */
  size: number;
  thickness: number;
  tone?: ProgressRingTone;
  /** Draws the ring from empty when it first appears, after this many milliseconds. */
  drawInDelay?: number;
  className?: string;
  /** Shown in the middle. The ring itself is hidden from screen readers, so say the value here. */
  children?: ReactNode;
};

export function ProgressRing({
  percent,
  size,
  thickness,
  tone = "brand",
  drawInDelay,
  className,
  children,
}: ProgressRingProps) {
  const filled = Math.min(Math.max(percent, 0), 100);
  const circle = {
    cx: size / 2,
    cy: size / 2,
    r: (size - thickness) / 2,
    fill: "none",
    strokeWidth: thickness,
  };

  return (
    <div className={cn("relative shrink-0", className)} style={{ width: size, height: size }}>
      <svg viewBox={`0 0 ${size} ${size}`} className="size-full -rotate-90" aria-hidden="true">
        <circle {...circle} className="stroke-foreground/10" />
        <circle
          {...circle}
          // Makes the circle 100 units long, so the dash values below are percentages.
          pathLength={100}
          strokeDasharray="100 200"
          strokeLinecap="round"
          className={cn(
            "motion-safe:transition-[stroke-dashoffset,stroke] motion-safe:duration-1000 motion-safe:ease-out",
            drawInDelay !== undefined && "motion-safe:animate-ring-draw",
            TONE_CLASSES[tone],
            // The round line ends would still show as a dot at 0%.
            filled === 0 && "opacity-0"
          )}
          style={{
            strokeDashoffset: 100 - filled,
            animationDelay: drawInDelay === undefined ? undefined : `${drawInDelay}ms`,
          }}
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">{children}</div>
    </div>
  );
}
