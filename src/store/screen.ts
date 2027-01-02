import { createStore } from "zustand";
import { devtools } from "zustand/middleware";
import type { DeviceType } from "@/lib/http/device-type";

/** Narrower windows get the mobile layout. Matches Tailwind's lg, where the navigation switches. */
export const DESKTOP_MIN_WIDTH = 1024;

export type ScreenState = {
  /** What the server read from the request. It describes the device, so it never changes. */
  deviceType: DeviceType;
  /** The window's width in pixels; null until the browser has reported it. */
  width: number | null;
  setWidth: (width: number) => void;
};

/**
 * Creates a store instead of exporting a ready-made one: the server would share that one between
 * all users' requests, so one person's device could end up in another's page.
 */
export function createScreenStore(deviceType: DeviceType) {
  return createStore<ScreenState>()(
    devtools(
      (set) => ({
        deviceType,
        width: null,
        setWidth: (width) => set({ width }, undefined, "setWidth"),
      }),
      { name: "screen", enabled: process.env.NODE_ENV !== "production" }
    )
  );
}

export type ScreenStore = ReturnType<typeof createScreenStore>;

/** Goes by the width once it is known, and by the device type before that. */
export function selectIsMobileScreen({ width, deviceType }: ScreenState): boolean {
  return width === null ? deviceType !== "desktop" : width < DESKTOP_MIN_WIDTH;
}
