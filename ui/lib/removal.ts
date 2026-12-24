/**
 * Deletions that wait until the user can no longer undo them. They take the place of the deletions on
 * the website.
 *
 * @see https://developer.mozilla.org/en-US/docs/Web/API/Window/pagehide_event
 */
import { runChange } from "@/lib/actions";
import { focusAfterRemoval, focusBookmark, focusSection } from "@/lib/focus";
import { hideItem, loadLibrary, showItem } from "@/lib/library";
import { type Change, changeContents, holdChange } from "@/lib/native";
import { openSection } from "@/lib/section";
import { createStore } from "@/lib/store";
import type { Bookmark, Folder } from "@/lib/types";

/** Time during which a deletion can be undone, in milliseconds. */
const UNDO_TIME = 10_000;

/** Deletion that the user can undo. */
interface Removal {
  change: Extract<Change, { kind: "deleteBookmark" | "deleteFolder" }>;
  /** Moves the focus to the returned item. */
  onUndo: () => void;
}

/** Latest deletion while it can be undone. */
export const removal = createStore<Removal | null>(null);

let timer: ReturnType<typeof setTimeout> | undefined;

/**
 * Deletes the item that waits for the end of the time.
 *
 * - stops the timer
 * - gives the deletion to the app
 * - shows the contents that the app keeps
 */
export async function finishRemoval(): Promise<void> {
  const last = removal.get();
  if (!last) {
    return;
  }
  clearTimeout(timer);
  removal.set(null);
  try {
    await changeContents(last.change);
  } finally {
    await loadLibrary();
    showItem(last.change.id);
  }
}

/**
 * Hides an item and starts the time of its deletion.
 *
 * - finishes the previous deletion
 * - gives the deletion to the app, which applies it if it quits first
 */
function startRemoval(next: Removal): void {
  void runChange(finishRemoval);
  hideItem(next.change.id);
  removal.set(next);
  void holdChange(next.change);
  timer = setTimeout(() => void runChange(finishRemoval), UNDO_TIME);
}

/**
 * Deletes a bookmark.
 *
 * - starts the time during which the deletion can be undone
 * - moves the focus to the neighbor of the bookmark
 */
export async function removeBookmark({ id }: Bookmark): Promise<void> {
  const moveFocus = focusAfterRemoval(id);
  startRemoval({
    change: { kind: "deleteBookmark", id },
    onUndo: () => focusBookmark(id),
  });
  setTimeout(moveFocus);
}

/**
 * Deletes a folder.
 *
 * - starts the time during which the deletion can be undone
 * - opens the parent of the folder and moves the focus to it
 */
export async function removeFolder({ id, parentId }: Folder): Promise<void> {
  const next = parentId ?? "all";
  startRemoval({
    change: { kind: "deleteFolder", id },
    onUndo: () => {
      openSection(id);
      setTimeout(() => focusSection(id));
    },
  });
  openSection(next);
  setTimeout(() => focusSection(next));
}

/**
 * Returns the item that was just deleted.
 *
 * - stops the timer
 * - shows the item and tells the app to forget the deletion
 * - moves the focus to the item
 */
export async function undoRemoval(): Promise<void> {
  const last = removal.get();
  if (last) {
    clearTimeout(timer);
    removal.set(null);
    showItem(last.change.id);
    void holdChange(null);
    setTimeout(last.onUndo);
  }
}

window.addEventListener("pagehide", () => void finishRemoval());
