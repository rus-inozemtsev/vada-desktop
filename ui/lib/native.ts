/**
 * @see https://v2.tauri.app/develop/calling-rust/
 * @see https://v2.tauri.app/develop/calling-frontend/
 */
import { invoke } from "@tauri-apps/api/core";
import { type ChangeCode, ChangeError } from "@/lib/changes";
import type { Locale } from "@/lib/locales";
import type { Bookmark, Contents, Folder } from "@/lib/types";

/** State of the exchange with the service. */
export type SyncStatus = "failed" | "offline" | "synced" | "syncing";

/** State of the app. */
export interface State {
  language: Locale;
  shortcut: string;
  isSignedIn: boolean;
  sync: SyncStatus;
  /** Address of the service without the scheme. */
  server: string;
  name: string | null;
  email: string | null;
  /** Number of milliseconds between the Unix epoch and the latest successful exchange. */
  syncedAt: number | null;
  isLaunchedAtLogin: boolean;
  version: string;
}

/** Change of the bookmarks. */
export type Change =
  | ({ kind: "addBookmark" } & Omit<Bookmark, "id" | "createdAt">)
  | ({ kind: "editBookmark" } & Omit<Bookmark, "createdAt">)
  | { kind: "deleteBookmark"; id: string }
  | ({ kind: "addFolder" } & Omit<Folder, "id">)
  | ({ kind: "editFolder" } & Folder)
  | { kind: "deleteFolder"; id: string };

/** Action of the settings. */
type Action = "account" | "docs" | "hide" | "sync" | "update" | "website";

/** Runs a command of the app that answers with the code of its error. */
async function invokeChange<T>(
  command: string,
  values: Record<string, unknown>,
): Promise<T> {
  try {
    return await invoke<T>(command, values);
  } catch (code) {
    throw new ChangeError(String(code) as ChangeCode);
  }
}

/** Returns the state of the app. */
export function getState(): Promise<State> {
  return invoke("get_state");
}

/** Returns all folders and bookmarks. */
export function getContents(): Promise<Contents> {
  return invoke("get_contents");
}

/** Applies a change and returns the identifier of a new folder. Throws `ChangeError`. */
export function changeContents(change: Change): Promise<string | null> {
  return invokeChange("change_contents", { change });
}

/** Keeps a deletion that the app applies if it quits first. Without a change the app forgets it. */
export function holdChange(change: Change | null): Promise<void> {
  return invoke("hold_change", { change });
}

/** Deletes the bookmarks from this computer and signs the user out. */
export function deleteData(): Promise<void> {
  return invokeChange("delete_data", {});
}

/** Installed browser. */
export interface Browser {
  id: string;
  name: string;
  /** Address of the picture with the icon. */
  icon: string;
}

/** Returns the installed browsers. */
export function getBrowsers(): Promise<Browser[]> {
  return invoke("get_browsers");
}

/** Opens a bookmark in one of the installed browsers. */
export function openInBrowser(id: string, browser: string): Promise<void> {
  return invokeChange("open_in_browser", { id, browser });
}

/** Opens a bookmark in the default browser. */
export function openBookmark(id: string): Promise<void> {
  return invoke("open_bookmark", { id });
}

/** Replaces the shortcut that saves a page. Throws the text of an error. */
export function setShortcut(shortcut: string): Promise<void> {
  return invoke("set_shortcut", { shortcut });
}

/** Turns the launch at login on or off. Throws the text of an error. */
export function setLaunchAtLogin(isEnabled: boolean): Promise<void> {
  return invoke("set_launch_at_login", { isEnabled });
}

/** Runs an action of the settings. */
export function runAction(action: Action): Promise<void> {
  return invoke("run_action", { action });
}
