/**
 * @see https://bun.sh/docs/test/mocks
 */
import { beforeEach, expect, mock, test } from "bun:test";
import type { Change } from "@/lib/native";
import type { Bookmark, Contents } from "@/lib/types";

let saved: Contents;
let held: (Change | null)[];
let applied: Change[];
let failing: string | null;

void mock.module("@/lib/native", () => ({
  getContents: async () => structuredClone(saved),
  holdChange: async (change: Change | null) => {
    held.push(change);
  },
  changeContents: async (change: Change) => {
    if (change.kind === "deleteBookmark" && change.id === failing) {
      throw new Error("not_written");
    }
    applied.push(change);
    if (change.kind === "deleteBookmark") {
      saved.bookmarks = saved.bookmarks.filter(({ id }) => id !== change.id);
    }
    return null;
  },
}));

const { library, loadLibrary } = await import("@/lib/library");
const { finishRemoval, removal, removeBookmark, undoRemoval } =
  await import("@/lib/removal");
const { storeBookmark } = await import("@/lib/operations");
const { changeError } = await import("@/lib/state");

/** Creates a bookmark with the given identifier. */
function bookmark(id: string): Bookmark {
  return {
    id,
    folderId: null,
    url: `https://${id}.com/`,
    title: id,
    createdAt: 0,
  };
}

/** Returns the identifiers of the bookmarks on the screen. */
function visible(): string[] {
  return library.get()?.bookmarks.map(({ id }) => id) ?? [];
}

beforeEach(async () => {
  failing = null;
  saved = { folders: [], bookmarks: [] };
  await finishRemoval();
  saved = { folders: [], bookmarks: ["a", "b", "c"].map(bookmark) };
  held = [];
  applied = [];
  changeError.set(null);
  await loadLibrary();
});

test("returns a deleted bookmark without a change of the data", async () => {
  await removeBookmark(bookmark("a"));
  expect(visible()).toEqual(["b", "c"]);
  await undoRemoval();
  expect(visible()).toEqual(["a", "b", "c"]);
  expect(applied).toEqual([]);
  expect(held.at(-1)).toBeNull();
});

test("finishes the first deletion when the second one starts", async () => {
  await removeBookmark(bookmark("a"));
  await removeBookmark(bookmark("b"));
  await Bun.sleep(0);
  expect(applied).toEqual([{ kind: "deleteBookmark", id: "a" }]);
  expect(held.at(-1)).toEqual({ kind: "deleteBookmark", id: "b" });
  await undoRemoval();
  expect(visible()).toEqual(["b", "c"]);
});

test("shows a bookmark again when its deletion fails", async () => {
  failing = "a";
  await removeBookmark(bookmark("a"));
  await expect(finishRemoval()).rejects.toThrow();
  expect(visible()).toEqual(["a", "b", "c"]);
  expect(removal.get()).toBeNull();
});

test("saves a bookmark when the waiting deletion fails", async () => {
  failing = "a";
  await removeBookmark(bookmark("a"));
  await storeBookmark({ url: "https://d.com/", title: "d", folderId: null });
  expect(applied.map(({ kind }) => kind)).toEqual(["addBookmark"]);
  expect(changeError.get()).toBe("failed");
});
