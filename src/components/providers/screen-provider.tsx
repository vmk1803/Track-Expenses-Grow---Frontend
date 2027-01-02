"use client";

import { createContext, useContext, useLayoutEffect, useState, type ReactNode } from "react";
import { useStore } from "zustand";
import type { DeviceType } from "@/lib/http/device-type";
import { createScreenStore, type ScreenState, type ScreenStore } from "@/store/screen";

const ScreenStoreContext = createContext<ScreenStore | null>(null);

type ScreenProviderProps = {
  deviceType: DeviceType;
  children: ReactNode;
};

export function ScreenProvider({ deviceType, children }: ScreenProviderProps) {
  const [store] = useState(() => createScreenStore(deviceType));

  // A layout effect, so a wrong guess by the server is corrected before the browser paints.
  useLayoutEffect(() => {
    const saveWidth = () => {
      // Phones also fire resize when only the height changes, such as when the keyboard opens.
      if (window.innerWidth !== store.getState().width) {
        store.getState().setWidth(window.innerWidth);
      }
    };
    saveWidth();
    window.addEventListener("resize", saveWidth);
    return () => window.removeEventListener("resize", saveWidth);
  }, [store]);

  return <ScreenStoreContext.Provider value={store}>{children}</ScreenStoreContext.Provider>;
}

export function useScreenStore<T>(selector: (state: ScreenState) => T): T {
  const store = useContext(ScreenStoreContext);
  if (!store) {
    throw new Error("useScreenStore must be used inside ScreenProvider");
  }
  return useStore(store, selector);
}
