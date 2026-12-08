export type Theme = "light" | "dark";

export const THEME_STORAGE_KEY = "track-expenses-grow.theme";
export const DEFAULT_THEME: Theme = "dark";

const THEME_CHANGE_EVENT = "track-expenses-grow:theme-change";

/**
 * Inline script injected into <head> so the stored theme is applied before
 * first paint. The server always renders `class="dark"` (the default); this
 * only removes it when the user previously chose light.
 */
export const themeInitScript = `(function(){try{var t=localStorage.getItem(${JSON.stringify(
  THEME_STORAGE_KEY
)});var d=document.documentElement;if(t==="light"){d.classList.remove("dark");}else{d.classList.add("dark");}d.style.colorScheme=t==="light"?"light":"dark";}catch(e){}})();`;

export function getCurrentTheme(): Theme {
  return document.documentElement.classList.contains("dark") ? "dark" : "light";
}

export function applyTheme(theme: Theme) {
  const root = document.documentElement;
  root.classList.toggle("dark", theme === "dark");
  root.style.colorScheme = theme;

  try {
    window.localStorage.setItem(THEME_STORAGE_KEY, theme);
  } catch {
    // Storage can be unavailable (private mode, blocked site data); the
    // theme still applies for this page view.
  }

  window.dispatchEvent(new Event(THEME_CHANGE_EVENT));
}

export function subscribeToTheme(callback: () => void) {
  window.addEventListener(THEME_CHANGE_EVENT, callback);
  return () => window.removeEventListener(THEME_CHANGE_EVENT, callback);
}
