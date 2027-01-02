"use client";

import { signOut } from "next-auth/react";
import { forgetGoogleAccount } from "@/lib/native/google-sign-in";
import { cn } from "@/lib/utils";

export function LogoutButton({ className }: { className?: string }) {
  const handleLogout = async () => {
    try {
      await forgetGoogleAccount();
    } catch (error) {
      // The app session must still end, even if the phone keeps the account choice.
      console.error("[auth] Could not clear the phone's Google account:", error);
    }
    await signOut({ redirectTo: "/" });
  };

  return (
    <button
      type="button"
      onClick={handleLogout}
      className={cn(
        "inline-flex h-10 items-center justify-center rounded-full border border-border bg-surface px-4 text-sm font-medium text-foreground transition hover:border-brand/50 hover:text-brand",
        className
      )}
    >
      Logout
    </button>
  );
}
