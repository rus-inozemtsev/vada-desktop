/**
 * Changes of the bookmarks through the app. They take the place of the changes on the website.
 */
import { runChange } from "@/lib/actions";
import type { BookmarkValues, FolderValues } from "@/lib/changes";
import type { DroppedItem } from "@/lib/drag";
import { library, loadLibrary } from "@/lib/library";
import { type Change, changeContents } from "@/lib/native";
import { finishRemoval } from "@/lib/removal";
import type { Bookmark, Folder } from "@/lib/types";

/**
 * Applies a change and returns the identifier of a new folder.
 *
 * - finishes the waiting deletion and shows its error apart from the error of the change
 * - gives the change to the app
 * - shows the new contents
 */
async function apply(change: Change): Promise<string | null> {
  await runChange(finishRemoval);
  const id = await changeContents(change);
  await loadLibrary();
  return id;
}

/** Adds a bookmark or changes an existing one. */
export async function storeBookmark(
  values: BookmarkValues,
  bookmark?: Bookmark,
): Promise<void> {
  await apply(
    bookmark
      ? { kind: "editBookmark", id: bookmark.id, ...values }
      : { kind: "addBookmark", ...values },
  );
}

/** Adds a folder or changes an existing one. Returns its identifier. */
export async function storeFolder(
  values: FolderValues,
  folder?: Folder,
): Promise<string> {
  const id = await apply(
    folder
      ? { kind: "editFolder", id: folder.id, ...values }
      : { kind: "addFolder", ...values },
  );
  return folder?.id ?? id ?? "all";
}

/**
 * Moves a dropped bookmark or folder to a folder.
 *
 * - finds the item
 * - saves it with the other folder
 */
export async function moveItem(
  { kind, id }: DroppedItem,
  folderId: string | null,
): Promise<void> {
  const contents = library.get();
  const bookmark = contents?.bookmarks.find((item) => item.id === id);
  const folder = contents?.folders.find((item) => item.id === id);
  if (kind === "bookmark" && bookmark) {
    const { url, title } = bookmark;
    await storeBookmark({ url, title, folderId }, bookmark);
  } else if (folder && id !== folderId) {
    await storeFolder({ name: folder.name, parentId: folderId }, folder);
  }
}
