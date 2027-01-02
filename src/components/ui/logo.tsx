import { cn } from "@/lib/utils";

/**
 * The app's logo: a T that is also a sprout. Set its size and corners with className.
 * The same shape is in src/app/icon.svg (browser tab) and in the Android app's
 * drawable/ic_launcher_foreground.xml; change all three together.
 */
export function Logo({ className }: { className?: string }) {
  return (
    <svg viewBox="18 18 72 72" aria-hidden="true" className={cn("shrink-0 bg-brand", className)}>
      <path
        className="fill-white"
        d="M28 34H45A14 14 0 0 1 59 48V74A5 5 0 0 1 49 74V55.5A21.5 21.5 0 0 1 28 34Z"
      />
      <path className="fill-emerald-300" d="M80 34H74.5A12 12 0 0 0 62.5 46V53.5A19.5 19.5 0 0 0 80 34Z" />
    </svg>
  );
}
