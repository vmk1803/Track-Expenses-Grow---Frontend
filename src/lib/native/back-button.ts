import { App } from "@capacitor/app";
import { Capacitor } from "@capacitor/core";

/**
 * Makes the phone's back button go to the previous page, and leave the app from the first one.
 * Does nothing in a browser. Returns a function that stops it.
 */
export function handleBackButton(): () => void {
  // Older installs of the Android app load this site too, without the plugin.
  if (!Capacitor.isNativePlatform() || !Capacitor.isPluginAvailable("App")) {
    return () => {};
  }

  const listener = App.addListener("backButton", ({ canGoBack }) => {
    if (canGoBack) {
      window.history.back();
    } else {
      void App.minimizeApp();
    }
  });
  return () => void listener.then((handle) => handle.remove());
}
