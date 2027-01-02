import { userAgent } from "next/server";

export type DeviceType = "mobile" | "tablet" | "desktop";

/** Falls back to desktop, because the user agent names a device type only for phones and tablets. */
export function getDeviceType(requestHeaders: Headers): DeviceType {
  const { type } = userAgent({ headers: requestHeaders }).device;
  return type === "mobile" || type === "tablet" ? type : "desktop";
}
