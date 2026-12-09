"use client";

import type { ReactNode } from "react";
import { SessionProvider } from "next-auth/react";
import { Provider } from "react-redux";
import { ProfileBootstrapper } from "@/components/providers/profile-bootstrapper";
import { store } from "@/lib/store/store";

export function AppProviders({ children }: { children: ReactNode }) {
  return (
    <SessionProvider>
      <Provider store={store}>
        <ProfileBootstrapper />
        {children}
      </Provider>
    </SessionProvider>
  );
}
