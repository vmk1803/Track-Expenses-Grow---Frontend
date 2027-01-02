"use client";

import { type ReactNode, useState } from "react";
import { Menu } from "lucide-react";
import { useSession } from "next-auth/react";
import { LogoutButton } from "@/components/layout/logout-button";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import { ThemeToggle } from "@/components/ui/theme-toggle";

type MobileSidebarProps = {
  /** Extra content for the current page. Call `close` when it takes the user somewhere. */
  renderContent?: (close: () => void) => ReactNode;
};

export function MobileSidebar({ renderContent }: MobileSidebarProps) {
  const [isOpen, setIsOpen] = useState(false);
  const { data: session } = useSession();

  return (
    <Sheet open={isOpen} onOpenChange={setIsOpen}>
      <SheetTrigger
        aria-label="Open menu"
        className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-foreground transition hover:bg-brand/10 hover:text-brand"
      >
        <Menu className="size-5" aria-hidden="true" />
      </SheetTrigger>
      <SheetContent side="left" className="gap-0">
        <SheetHeader className="border-b border-border pr-12">
          <SheetTitle className="truncate">{session?.user?.name ?? "Menu"}</SheetTitle>
          <SheetDescription className="truncate">{session?.user?.email}</SheetDescription>
        </SheetHeader>

        <div className="flex min-h-0 flex-1 flex-col p-4">
          {renderContent?.(() => setIsOpen(false))}
        </div>

        <div className="flex items-center gap-3 border-t border-border p-4">
          <LogoutButton className="flex-1" />
          <ThemeToggle />
        </div>
      </SheetContent>
    </Sheet>
  );
}
