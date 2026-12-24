/**
 * @see https://v2.tauri.app/reference/javascript/api/namespacewindow/#settheme
 */
import { getCurrentWindow } from "@tauri-apps/api/window";
import { getTheme, subscribeToTheme, watchTheme } from "@/lib/appearance";

/** Applies the theme to the native parts of the window. */
function applyWindowTheme(): void {
  const theme = getTheme();
  getCurrentWindow()
    .setTheme(theme === "system" ? null : theme)
    .catch((error) =>
      console.error("Failed to apply the theme to the window:", error),
    );
}

/** Applies the stored theme to the page and to the window and follows its changes. */
export function startTheme(): void {
  watchTheme();
  applyWindowTheme();
  subscribeToTheme(applyWindowTheme);
}
