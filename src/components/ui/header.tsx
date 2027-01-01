"use client"

import * as React from "react"
import Link from "next/link"
import { usePathname } from "next/navigation"
import { useSession } from "next-auth/react"
import { BottomNav } from "@/components/layout/bottom-nav"
import { LogoutButton } from "@/components/layout/logout-button"
import { MobileSidebar } from "@/components/layout/mobile-sidebar"
import { isNavItemActive, navItems } from "@/components/layout/nav-items"
import { ThemeToggle } from "@/components/ui/theme-toggle"
import { cn } from "@/lib/utils"

type HeaderProps = React.ComponentProps<"header"> & {
  /** Extra content for the small-screen sidebar. */
  renderSidebarContent?: React.ComponentProps<typeof MobileSidebar>["renderContent"]
}

function Header({ className, renderSidebarContent, ...props }: HeaderProps) {
  const pathname = usePathname()
  const { data: session } = useSession()
  const firstName = session?.user?.name?.split(" ")[0]

  return (
    <>
      <header
        data-slot="header"
        className={cn(
          "sticky top-0 z-30 w-full border-b border-border bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60",
          className
        )}
        {...props}
      >
        <div className="flex h-14 items-center gap-2 px-2 lg:hidden">
          <MobileSidebar renderContent={renderSidebarContent} />
          <p className="text-base font-semibold text-foreground">Track Expenses &amp; Grow</p>
        </div>

        <div className="mx-auto hidden w-full max-w-7xl grid-cols-[1fr_auto_1fr] items-center gap-x-6 px-8 py-3 lg:grid">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-brand text-sm font-semibold text-white shadow-[0_14px_30px_rgba(0,120,97,0.28)]">
              TG
            </div>
            <div>
              <p className="text-sm font-semibold text-foreground">
                Track Expenses &amp; Grow
              </p>
              <p className="text-xs text-copy-muted">
                Welcome back{firstName ? `, ${firstName}` : ""}.
              </p>
            </div>
          </div>

          <nav aria-label="Main" className="flex gap-2">
            {navItems.map((item) => {
              const isActive = isNavItemActive(pathname, item.href)

              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={cn(
                    "inline-flex min-w-28 shrink-0 items-center justify-center rounded-full border px-4 py-2.5 text-sm font-medium transition",
                    isActive
                      ? "active border-brand-strong bg-brand-strong text-white shadow-[0_14px_32px_rgba(13,93,77,0.28)]"
                      : "border-border bg-surface text-copy-muted hover:border-brand/40 hover:text-brand"
                  )}
                >
                  {item.label}
                </Link>
              )
            })}
          </nav>

          <div className="flex items-center gap-2 justify-self-end">
            <ThemeToggle />
            <LogoutButton />
          </div>
        </div>
      </header>

      {/* Outside <header>: its backdrop blur would make "fixed" relative to the header. */}
      <BottomNav />
    </>
  )
}

export { Header }
