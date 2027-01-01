"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { isNavItemActive, navItems } from "@/components/layout/nav-items";
import { cn } from "@/lib/utils";

/** The main navigation on small screens. Pages leave room for its height (h-16) at the bottom. */
export function BottomNav() {
  const pathname = usePathname();

  return (
    <nav
      aria-label="Main, bottom bar"
      className="fixed inset-x-0 bottom-0 z-30 grid h-16 grid-cols-3 gap-2 border-t border-border bg-background px-3 py-1.5 lg:hidden"
    >
      {navItems.map(({ href, label, icon: Icon }) => {
        const isActive = isNavItemActive(pathname, href);

        return (
          <Link
            key={href}
            href={href}
            aria-current={isActive ? "page" : undefined}
            className={cn(
              "flex flex-col items-center justify-center gap-1 rounded-xl text-xs font-medium transition",
              isActive ? "bg-brand-strong text-white" : "text-copy-muted hover:text-brand"
            )}
          >
            <Icon className="size-5" aria-hidden="true" />
            {label}
          </Link>
        );
      })}
    </nav>
  );
}
