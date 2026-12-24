/**
 * @see https://react.dev/reference/react/useDeferredValue
 */
import { useDeferredValue, useState } from "react";
import {
  BookmarkDialog,
  type BookmarkValues,
} from "@/components/BookmarkDialog";
import { BookmarkRow } from "@/components/BookmarkRow";
import { ConfirmDialog } from "@/components/ConfirmDialog";
import { EmptyState } from "@/components/EmptyState";
import { FolderDialog, type FolderValues } from "@/components/FolderDialog";
import { FolderTree } from "@/components/FolderTree";
import { Icon } from "@/components/Icon";
import { IconButton } from "@/components/IconButton";
import { SectionButton } from "@/components/SectionButton";
import { ShortcutsDialog } from "@/components/ShortcutsDialog";
import { Waves } from "@/components/Waves";
import type { DroppedItem } from "@/lib/drag";
import {
  focusAfterRemoval,
  focusedBookmark,
  focusedSection,
  focusSection,
} from "@/lib/focus";
import { errorText, type Texts } from "@/lib/messages";
import {
  type Bookmark,
  changeContents,
  type Contents,
  type Folder,
  type Section,
  type State,
} from "@/lib/native";
import { selectBookmarks } from "@/lib/search";
import { ACTION_BUTTON, FIELD, KEY, QUIET_BUTTON } from "@/lib/styles";
import { useShortcuts } from "@/lib/use-shortcuts";

/** Number of bookmarks that are added to the list at once. */
const PAGE_SIZE = 200;

/** Open form. */
type Form =
  | { kind: "bookmark"; bookmark?: Bookmark }
  | { kind: "folder"; folder?: Folder }
  | {
      kind: "removal";
      title: string;
      text: string;
      onConfirm: () => Promise<void>;
    }
  | { kind: "shortcuts" };

/** Properties of the bookmark manager. */
interface ManagerProps {
  contents: Contents;
  state: State;
  texts: Texts;
  /** Loads the bookmarks again. */
  onChange: () => Promise<void>;
  onOpenSettings: () => void;
}

/** Bookmarks with the folder tree and the search. */
export function Manager({
  contents,
  state,
  texts,
  onChange,
  onOpenSettings,
}: ManagerProps) {
  const [selected, setSelected] = useState<Section>("all");
  const [search, setSearch] = useState("");
  const [form, setForm] = useState<Form | null>(null);
  const [notice, setNotice] = useState("");
  const [limit, setLimit] = useState(PAGE_SIZE);

  const query = useDeferredValue(search).trim();
  const folders = contents.folders.toSorted((a, b) =>
    a.name.localeCompare(b.name),
  );
  const folder = folders.find(({ id }) => id === selected);
  const section =
    folder || selected === "all" || selected === "none" ? selected : "all";
  const bookmarks = selectBookmarks(contents.bookmarks, section, query);

  const counts = new Map<string | null, number>();
  for (const { folderId } of contents.bookmarks) {
    counts.set(folderId, (counts.get(folderId) ?? 0) + 1);
  }

  const heading =
    folder?.name ?? (section === "none" ? texts.noFolder : texts.all);

  /** Opens a section and leaves the search. */
  const select = (next: Section) => {
    setSelected(next);
    setSearch("");
    setNotice("");
    setLimit(PAGE_SIZE);
  };

  const saveBookmark = async (
    bookmark: Bookmark | undefined,
    values: BookmarkValues,
  ) => {
    await changeContents(
      bookmark
        ? { kind: "editBookmark", id: bookmark.id, ...values }
        : { kind: "addBookmark", ...values },
    );
    await onChange();
  };

  const saveFolder = async (
    edited: Folder | undefined,
    values: FolderValues,
  ) => {
    const id = await changeContents(
      edited
        ? { kind: "editFolder", id: edited.id, ...values }
        : { kind: "addFolder", ...values },
    );
    await onChange();
    if (id) {
      select(id);
    }
  };

  const removeBookmark = ({ id }: Bookmark) => {
    const moveFocus = focusAfterRemoval(id);
    setForm({
      kind: "removal",
      title: texts.deleteBookmark,
      text: texts.deleteBookmarkHint,
      onConfirm: async () => {
        await changeContents({ kind: "deleteBookmark", id });
        await onChange();
        setTimeout(moveFocus);
      },
    });
  };

  const removeFolder = ({ id, parentId }: Folder) => {
    setForm({
      kind: "removal",
      title: texts.deleteFolder,
      text: texts.deleteFolderHint,
      onConfirm: async () => {
        await changeContents({ kind: "deleteFolder", id });
        await onChange();
        const next = parentId ?? "all";
        select(next);
        setTimeout(() => focusSection(next));
      },
    });
  };

  const drop = async ({ kind, id }: DroppedItem, folderId: string | null) => {
    setNotice("");
    const bookmark = contents.bookmarks.find((item) => item.id === id);
    const moved = folders.find((item) => item.id === id);
    try {
      if (kind === "bookmark" && bookmark) {
        const { url, title } = bookmark;
        await changeContents({
          kind: "editBookmark",
          id,
          url,
          title,
          folderId,
        });
      } else if (moved && id !== folderId) {
        const { name } = moved;
        await changeContents({
          kind: "editFolder",
          id,
          name,
          parentId: folderId,
        });
      }
    } catch (error) {
      setNotice(errorText(texts, String(error)));
    }
    await onChange();
  };

  /** Runs an action with the bookmark or the folder that has the focus. */
  const withFocused = (
    onBookmark: (bookmark: Bookmark) => void,
    onFolder: (folder: Folder) => void,
  ) => {
    const bookmark = bookmarks.find(({ id }) => id === focusedBookmark());
    const focusedFolder = folders.find(({ id }) => id === focusedSection());
    if (bookmark) {
      onBookmark(bookmark);
    } else if (focusedFolder) {
      onFolder(focusedFolder);
    }
  };

  useShortcuts({
    onAddBookmark: () => setForm({ kind: "bookmark" }),
    onAddFolder: () => setForm({ kind: "folder" }),
    onEdit: () =>
      withFocused(
        (bookmark) => setForm({ kind: "bookmark", bookmark }),
        (edited) => setForm({ kind: "folder", folder: edited }),
      ),
    onRemove: () => withFocused(removeBookmark, removeFolder),
    onShowHelp: () => setForm({ kind: "shortcuts" }),
  });

  const isEmpty = bookmarks.length === 0;
  const isLibraryEmpty = contents.bookmarks.length === 0;

  const accountBadge = state.isWaiting ? texts.waitingBadge : texts.syncedBadge;

  const addButton = (
    <button
      tabIndex={0}
      type="button"
      onClick={() => setForm({ kind: "bookmark" })}
      className={ACTION_BUTTON}
    >
      <Icon name="add" />
      {texts.addBookmark}
    </button>
  );

  return (
    <div className="flex min-h-screen">
      <aside className="sticky top-0 flex h-screen w-56 shrink-0 flex-col border-r border-line bg-hover/40">
        <nav
          aria-label={texts.folders}
          className="flex min-h-0 flex-1 flex-col overflow-y-auto px-2 py-3"
        >
          <div className="flex flex-col gap-px">
            <SectionButton
              section="all"
              icon="all"
              label={texts.all}
              count={contents.bookmarks.length}
              isCurrent={!query && section === "all"}
              onSelect={() => select("all")}
            />
            <SectionButton
              section="none"
              icon="bookmark"
              label={texts.noFolder}
              count={counts.get(null)}
              isCurrent={!query && section === "none"}
              onSelect={() => select("none")}
              onDropItem={(item) => void drop(item, null)}
            />
          </div>
          <div className="mt-4 mb-1 flex items-center justify-between pl-2">
            <h2 className="text-xs font-semibold text-muted">
              {texts.folders}
            </h2>
            <IconButton
              icon="add"
              label={folder ? texts.subfolder : texts.newFolder}
              onClick={() => setForm({ kind: "folder" })}
            />
          </div>
          <FolderTree
            folders={folders}
            counts={counts}
            section={query ? "" : section}
            onSelect={select}
            onDropItem={(item, folderId) => void drop(item, folderId)}
          />
          {folders.length === 0 && (
            <button
              tabIndex={0}
              type="button"
              onClick={() => setForm({ kind: "folder" })}
              className={`self-start ${QUIET_BUTTON}`}
            >
              {texts.newFolder}
            </button>
          )}
        </nav>
        <div className="flex flex-col border-t border-line p-2">
          <button
            tabIndex={0}
            type="button"
            aria-keyshortcuts="?"
            onClick={() => setForm({ kind: "shortcuts" })}
            className={QUIET_BUTTON}
          >
            <Icon name="keyboard" />
            <span className="truncate">{texts.shortcuts}</span>
            <kbd className={`ml-auto ${KEY}`}>?</kbd>
          </button>
          <button
            tabIndex={0}
            type="button"
            aria-keyshortcuts="Meta+,"
            onClick={onOpenSettings}
            className={QUIET_BUTTON}
          >
            <Icon name="settings" />
            {texts.settings}
            <kbd className={`ml-auto ${KEY}`}>⌘ ,</kbd>
          </button>
          <p className="truncate px-2.5 pt-1.5 pb-1 text-xs text-muted">
            {state.isSignedIn ? accountBadge : texts.localBadge}
          </p>
        </div>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-10 flex h-14 shrink-0 items-center gap-2 border-b border-line bg-background px-5">
          <div className="relative min-w-0 flex-1">
            <Icon
              name="search"
              className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-muted"
            />
            <input
              type="search"
              data-search
              aria-keyshortcuts="/"
              value={search}
              onChange={(event) => {
                setSearch(event.target.value);
                setLimit(PAGE_SIZE);
              }}
              placeholder={texts.search}
              aria-label={texts.search}
              maxLength={200}
              className={`peer pl-9 ${FIELD}`}
            />
            <kbd
              aria-hidden="true"
              className={`pointer-events-none absolute top-1/2 right-2.5 hidden -translate-y-1/2 text-muted peer-placeholder-shown:block peer-focus:hidden ${KEY}`}
            >
              /
            </kbd>
          </div>
          <button
            tabIndex={0}
            type="button"
            onClick={() => setForm({ kind: "bookmark" })}
            className={ACTION_BUTTON}
          >
            <Icon name="add" />
            {texts.add}
          </button>
        </header>

        <main className="flex w-full max-w-5xl flex-1 flex-col px-2 py-3">
          {!query && (folder || !isLibraryEmpty) && (
            <div className="flex h-10 shrink-0 items-center px-3">
              <h1 className="min-w-0 truncate text-lg font-semibold">
                {heading}
              </h1>
              {folder && (
                <div className="ml-auto flex">
                  <IconButton
                    icon="edit"
                    label={texts.edit}
                    onClick={() => setForm({ kind: "folder", folder })}
                  />
                  <IconButton
                    icon="remove"
                    label={texts.remove}
                    onClick={() => removeFolder(folder)}
                  />
                </div>
              )}
            </div>
          )}

          {notice && (
            <p role="status" className="mx-3 my-2 text-danger">
              {notice}
            </p>
          )}

          {!isEmpty && (
            <ul className="flex flex-col gap-px">
              {bookmarks.slice(0, limit).map((bookmark) => (
                <BookmarkRow
                  key={bookmark.id}
                  bookmark={bookmark}
                  folderName={
                    query || section === "all"
                      ? folders.find(({ id }) => id === bookmark.folderId)?.name
                      : undefined
                  }
                  language={state.language}
                  texts={texts}
                  onEdit={() => setForm({ kind: "bookmark", bookmark })}
                  onRemove={() => removeBookmark(bookmark)}
                />
              ))}
            </ul>
          )}
          {isEmpty && query && (
            <EmptyState
              picture={<Icon name="search" className="size-8" />}
              title={texts.notFound}
              text={texts.notFoundHint}
            >
              <button
                tabIndex={0}
                type="button"
                onClick={() => setSearch("")}
                className={QUIET_BUTTON}
              >
                {texts.clearSearch}
              </button>
            </EmptyState>
          )}
          {isLibraryEmpty && !query && !folder && (
            <EmptyState
              picture={<Waves className="size-20" />}
              title={texts.emptyTitle}
              text={texts.emptyHint}
            >
              <kbd className="rounded-lg border border-line bg-white px-3 py-1.5 font-sans text-base font-semibold">
                {state.shortcut}
              </kbd>
              {addButton}
            </EmptyState>
          )}
          {isEmpty && !query && (folder || !isLibraryEmpty) && (
            <EmptyState
              picture={<Icon name="folder" className="size-8" />}
              title={texts.emptyFolder}
              text={texts.emptyFolderHint}
            >
              {addButton}
            </EmptyState>
          )}

          {bookmarks.length > limit && (
            <button
              tabIndex={0}
              type="button"
              onClick={() => setLimit(limit + PAGE_SIZE)}
              className={`mx-auto mt-3 ${QUIET_BUTTON}`}
            >
              {texts.more}
            </button>
          )}
        </main>
      </div>

      {form?.kind === "bookmark" && (
        <BookmarkDialog
          texts={texts}
          folders={folders}
          bookmark={form.bookmark}
          folderId={folder?.id ?? null}
          onSave={(values) => saveBookmark(form.bookmark, values)}
          onClose={() => setForm(null)}
        />
      )}
      {form?.kind === "removal" && (
        <ConfirmDialog
          title={form.title}
          text={form.text}
          texts={texts}
          onConfirm={form.onConfirm}
          onClose={() => setForm(null)}
        />
      )}
      {form?.kind === "shortcuts" && (
        <ShortcutsDialog texts={texts} onClose={() => setForm(null)} />
      )}
      {form?.kind === "folder" && (
        <FolderDialog
          texts={texts}
          folders={folders}
          folder={form.folder}
          parentId={folder?.id ?? null}
          onSave={(values) => saveFolder(form.folder, values)}
          onClose={() => setForm(null)}
        />
      )}
    </div>
  );
}
