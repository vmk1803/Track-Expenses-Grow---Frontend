"use client";

import { useEffect, type ReactNode } from "react";
import { SessionProvider } from "next-auth/react";
import { handleBackButton } from "@/lib/native/back-button";

export function AppProviders({ children }: { children: ReactNode }) {
  useEffect(() => handleBackButton(), []);

  return <SessionProvider>{children}</SessionProvider>;
}
