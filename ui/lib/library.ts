/**
 * Bookmarks of the app. It takes the place of the storage of the website.
 */
import { getContents } from "@/lib/native";
import { createStore, useStore } from "@/lib/store";
import type { Contents } from "@/lib/types";

/** Contents without the items that are being deleted. It is null until the app reads them. */
export const library = createStore<Contents | null>(null);

/** Contents that the app keeps. */
let saved: Contents = { folders: [], bookmarks: [] };

/** Identifiers of the items that are being deleted. */
let hidden: string[] = [];

/**
 * Shows the contents without the hidden items.
 *
 * - leaves out the hidden folders and bookmarks
 * - moves the contents of a hidden folder one level up
 */
function show(): void {
  const parents = new Map(
    saved.folders.map((item) => [item.id, item.parentId]),
  );
  const visibleFolder = (id: string | null): string | null =>
    id !== null && hidden.includes(id) ? (parents.get(id) ?? null) : id;
  library.set({
    folders: saved.folders
      .filter(({ id }) => !hidden.includes(id))
      .map((item) => ({ ...item, parentId: visibleFolder(item.parentId) })),
    bookmarks: saved.bookmarks
      .filter(({ id }) => !hidden.includes(id))
      .map((item) => ({ ...item, folderId: visibleFolder(item.folderId) })),
  });
}

/** Reads the contents from the app and shows them. */
export async function loadLibrary(): Promise<void> {
  saved = await getContents();
  show();
}

/** Hides an item that is being deleted. */
export function hideItem(id: string): void {
  hidden = [...hidden, id];
  show();
}

/** Shows a hidden item if the app still keeps it. */
export function showItem(id: string): void {
  hidden = hidden.filter((item) => item !== id);
  show();
}

/** Returns the contents, or the given ones until the app reads them. */
export function useContents(initial: Contents | null): Contents | null {
  return useStore(library) ?? initial;
}
