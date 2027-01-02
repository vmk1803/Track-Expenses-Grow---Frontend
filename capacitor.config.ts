import type { CapacitorConfig } from "@capacitor/cli";

// Set CAPACITOR_SERVER_URL when running `npx cap sync android` to test against a local dev server.
const serverUrl = process.env.CAPACITOR_SERVER_URL ?? "https://track-expenses-grow.vercel.app";

const config: CapacitorConfig = {
  appId: "com.vmk1803.trackexpensesgrow",
  appName: "Track Expenses & Grow",
  webDir: "mobile",
  server: { url: serverUrl, cleartext: serverUrl.startsWith("http://localhost") },
};

export default config;