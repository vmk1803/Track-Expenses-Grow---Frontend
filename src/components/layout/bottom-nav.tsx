"use client";

import { useEffect } from "react";
import { Mic, Square } from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { isNavItemActive, navItems } from "@/components/layout/nav-items";
import { cn } from "@/lib/utils";
import { useExpensesStore } from "@/store/expenses";

const EXPENSES_PATH = "/expenses";
const ASSISTANT_PATH = "/assistant";

/**
 * The main navigation on small screens, with a button to log an expense.
 * It lives in the (app) layout, so it stays mounted and the highlight can slide between pages.
 * It floats over the page and takes up the bottom 76px, which pages leave free.
 */
export function BottomNav() {
  const pathname = usePathname();
  const router = useRouter();
  const requestEntry = useExpensesStore((state) => state.requestEntry);
  const clearEntryRequest = useExpensesStore((state) => state.clearEntryRequest);
  const stopListening = useExpensesStore((state) => state.stopListening);
  const micLabel = stopListening ? "Stop listening" : "Log an expense";
  const activeIndex = navItems.findIndex((item) => isNavItemActive(pathname, item.href));
  const isOnExpenses = isNavItemActive(pathname, EXPENSES_PATH);

  // The chat has its own mic right above, and two alike would be easy to mix up.
  const isMicHidden = isNavItemActive(pathname, ASSISTANT_PATH);

  // A request nobody picked up (left before loading, no budget plan) must not
  // switch the microphone on at the next visit.
  useEffect(() => (isOnExpenses ? clearEntryRequest : undefined), [isOnExpenses, clearEntryRequest]);

  const handleLogExpense = () => {
    requestEntry();
    if (!isOnExpenses) {
      router.push(EXPENSES_PATH);
    }
  };

  return (
    <div className="pointer-events-none fixed inset-x-4 bottom-4 z-30 mx-auto flex h-15 max-w-89.5 *:pointer-events-auto lg:hidden">
      <nav
        aria-label="Main, bottom bar"
        className="min-w-0 flex-1 rounded-full border border-brand/30 bg-popover p-1 shadow-[0_10px_32px_rgba(0,0,0,0.16)] dark:border-emerald-400/30 dark:shadow-[0_10px_32px_rgba(0,0,0,0.5)]"
      >
        <div className="relative grid h-full grid-cols-3">
          {activeIndex >= 0 ? (
            <span
              aria-hidden="true"
              className="absolute inset-y-0 left-0 w-1/3 rounded-full bg-brand/14 transition-transform duration-400 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none dark:bg-emerald-400/18"
              style={{ transform: `translateX(${activeIndex * 100}%)` }}
            />
          ) : null}

          {navItems.map(({ href, label, icon: Icon }, index) => (
            <Link
              key={href}
              href={href}
              aria-current={index === activeIndex ? "page" : undefined}
              className={cn(
                "group relative flex flex-col items-center justify-center gap-0.5 rounded-full text-[11px] font-semibold transition-colors",
                index === activeIndex
                  ? "text-brand-strong dark:text-emerald-300"
                  : "text-copy-muted hover:text-foreground"
              )}
            >
              <Icon
                className="size-5 motion-safe:transition-transform motion-safe:group-active:scale-85"
                aria-hidden="true"
              />
              {label}
            </Link>
          ))}
        </div>
      </nav>

      <button
        type="button"
        onClick={stopListening ?? handleLogExpense}
        aria-label={micLabel}
        title={micLabel}
        disabled={isMicHidden}
        aria-hidden={isMicHidden}
        className={cn(
          "flex h-15 shrink-0 items-center justify-center rounded-full bg-brand text-white shadow-[0_10px_32px_rgba(0,120,97,0.35)] transition-all duration-400 ease-[cubic-bezier(0.22,1,0.36,1)] hover:bg-brand-strong motion-safe:active:scale-94 motion-reduce:transition-none",
          // Stays mounted, so it can shrink away while the pill takes its place.
          isMicHidden ? "invisible w-0 opacity-0" : "ml-2.5 w-15"
        )}
      >
        {stopListening ? (
          <Square className="size-5 fill-current motion-safe:animate-pulse" aria-hidden="true" />
        ) : (
          <Mic className="size-6" aria-hidden="true" />
        )}
      </button>
    </div>
  );
}
