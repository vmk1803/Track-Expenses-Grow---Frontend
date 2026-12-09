"use client"

import * as React from "react"
import Link from "next/link"
import { usePathname } from "next/navigation"
import { signOut, useSession } from "next-auth/react"
import { ThemeToggle } from "@/components/ui/theme-toggle"
import { resetPersonalization } from "@/features/personalization/state/personalization-slice"
import { useAppDispatch } from "@/lib/store/hooks"
import { cn } from "@/lib/utils"

const navItems = [
  { href: "/expenses", label: "Expenses" },
  { href: "/income", label: "Income" },
  { href: "/personalization", label: "Personalization" },
]

function Header({ className, ...props }: React.ComponentProps<"header">) {
  const dispatch = useAppDispatch()
  const pathname = usePathname()
  const { data: session } = useSession()
  const firstName = session?.user?.name?.split(" ")[0]

  const handleLogout = () => {
    dispatch(resetPersonalization())
    void signOut({ redirectTo: "/" })
  }

  return (
    <header
      data-slot="header"
      className={cn(
        "sticky top-0 z-30 w-full border-b border-border bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60",
        className
      )}
      {...props}
    >
      <div className="mx-auto grid w-full max-w-7xl grid-cols-[1fr_auto] items-center gap-x-6 gap-y-3 px-4 py-3 sm:px-6 lg:grid-cols-[1fr_auto_1fr] lg:px-8">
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

        <div className="flex items-center gap-2 justify-self-end lg:col-start-3">
          <ThemeToggle />
          <button
            type="button"
            onClick={handleLogout}
            className="inline-flex h-10 items-center rounded-full border border-border bg-surface px-4 text-sm font-medium text-foreground transition hover:border-brand/50 hover:text-brand"
          >
            Logout
          </button>
        </div>

        <nav className="col-span-2 flex gap-2 overflow-x-auto pb-1 lg:col-span-1 lg:col-start-2 lg:row-start-1 lg:overflow-visible lg:pb-0">
          {navItems.map((item) => {
            const isActive =
              pathname === item.href || pathname.startsWith(item.href + "/")

            return (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  "inline-flex min-w-28 shrink-0 items-center justify-center rounded-full border px-4 py-2.5 text-sm font-medium transition",
                  isActive
                    ? "border-brand-strong bg-brand-strong text-white shadow-[0_14px_32px_rgba(13,93,77,0.28)]"
                    : "border-border bg-surface text-copy-muted hover:border-brand/40 hover:text-brand"
                )}
              >
                {item.label}
              </Link>
            )
          })}
        </nav>
      </div>
    </header>
  )
}

export { Header }
