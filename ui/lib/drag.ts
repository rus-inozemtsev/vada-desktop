/**
 * @see https://developer.mozilla.org/en-US/docs/Web/API/HTML_Drag_and_Drop_API
 */
import type { DragEvent } from "react";

/** Type of the data of a dragged bookmark. */
const BOOKMARK_TYPE = "application/x-vada-bookmark";

/** Type of the data of a dragged folder. */
const FOLDER_TYPE = "application/x-vada-folder";

/** Item that is dropped on a folder. */
export interface DroppedItem {
  kind: "bookmark" | "folder";
  id: string;
}

/** Attaches an item to a drag operation. */
export function startDrag(event: DragEvent, { kind, id }: DroppedItem): void {
  event.stopPropagation();
  event.dataTransfer.setData(
    kind === "bookmark" ? BOOKMARK_TYPE : FOLDER_TYPE,
    id,
  );
  event.dataTransfer.effectAllowed = "move";
}

/** Allows a drop if the dragged item is a bookmark or a folder. */
export function allowDrop(event: DragEvent): boolean {
  const { types } = event.dataTransfer;
  if (!types.includes(BOOKMARK_TYPE) && !types.includes(FOLDER_TYPE)) {
    return false;
  }
  event.preventDefault();
  return true;
}

/** Returns the item of a finished drag operation. */
export function readDrop(event: DragEvent): DroppedItem | null {
  event.preventDefault();
  const bookmarkId = event.dataTransfer.getData(BOOKMARK_TYPE);
  if (bookmarkId) {
    return { kind: "bookmark", id: bookmarkId };
  }
  const folderId = event.dataTransfer.getData(FOLDER_TYPE);
  return folderId ? { kind: "folder", id: folderId } : null;
}
