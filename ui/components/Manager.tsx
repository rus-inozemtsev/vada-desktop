/**
 * @see https://react.dev/reference/react/useDeferredValue
 */
import { useDeferredValue, useState } from "react";
import {
  BookmarkDialog,
  type BookmarkValues,
} from "@/components/BookmarkDialog";
import { BookmarkRow } from "@/components/BookmarkRow";
import { EmptyState } from "@/components/EmptyState";
import { FolderDialog, type FolderValues } from "@/components/FolderDialog";
import { FolderTree } from "@/components/FolderTree";
import { Icon } from "@/components/Icon";
import { IconButton } from "@/components/IconButton";
import { SectionButton } from "@/components/SectionButton";
import { ShortcutsDialog } from "@/components/ShortcutsDialog";
import { UndoNotice } from "@/components/UndoNotice";
import { Waves } from "@/components/Waves";
import type { DroppedItem } from "@/lib/drag";
import {
  focusAfterRemoval,
  focusBookmark,
  focusedBookmark,
  focusedSection,
  focusSection,
  focusSections,
} from "@/lib/focus";
import { errorText, type Texts } from "@/lib/messages";
import {
  type Bookmark,
  type Browser,
  type Change,
  changeContents,
  type Contents,
  type Folder,
  holdChange,
  openInBrowser,
  runAction,
  type Section,
  type State,
} from "@/lib/native";
import { selectBookmarks } from "@/lib/search";
import { ACTION_BUTTON, FIELD, KEY, QUIET_BUTTON } from "@/lib/styles";
import { useBrowsers } from "@/lib/use-browsers";
import { useRemoval } from "@/lib/use-removal";
import { useShortcuts } from "@/lib/use-shortcuts";

/** Number of bookmarks that are added to the list at once. */
const PAGE_SIZE = 200;

/** Open form. */
type Form =
  | { kind: "bookmark"; bookmark?: Bookmark }
  | { kind: "folder"; folder?: Folder }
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

  const [isTreeOpen, setIsTreeOpen] = useState(false);
  const removal = useRemoval();
  const browsers = useBrowsers();

  /** Returns a folder, or its parent if the folder is being deleted. */
  const visibleFolder = (id: string | null): string | null =>
    id !== null && removal.hidden.includes(id)
      ? (contents.folders.find((item) => item.id === id)?.parentId ?? null)
      : id;

  const query = useDeferredValue(search).trim();
  const folders = contents.folders
    .filter(({ id }) => !removal.hidden.includes(id))
    .map((item) => ({ ...item, parentId: visibleFolder(item.parentId) }))
    .toSorted((a, b) => a.name.localeCompare(b.name));
  const allBookmarks = contents.bookmarks
    .filter(({ id }) => !removal.hidden.includes(id))
    .map((item) => ({ ...item, folderId: visibleFolder(item.folderId) }));
  const folder = folders.find(({ id }) => id === selected);
  const section =
    folder || selected === "all" || selected === "none" ? selected : "all";
  const bookmarks = selectBookmarks(allBookmarks, section, query);

  const counts = new Map<string | null, number>();
  for (const { folderId } of allBookmarks) {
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
    setIsTreeOpen(false);
  };

  const saveBookmark = async (
    bookmark: Bookmark | undefined,
    values: BookmarkValues,
  ) => {
    await removal.finish();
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
    await removal.finish();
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

  /** Deletes an item after the time during which the user can return it. */
  const remove = (
    change: Extract<Change, { kind: "deleteBookmark" | "deleteFolder" }>,
    onUndo: () => void,
  ) => {
    removal.start({
      id: change.id,
      onUndo: () => {
        void holdChange(null);
        onUndo();
      },
      onCommit: async () => {
        try {
          await changeContents(change);
        } catch (error) {
          setNotice(errorText(texts, String(error)));
        }
        await onChange();
      },
    });
    void holdChange(change);
  };

  const openIn = async ({ id }: Bookmark, browser: Browser) => {
    setNotice("");
    try {
      await openInBrowser(id, browser.id);
    } catch (error) {
      setNotice(errorText(texts, String(error)));
    }
  };

  const removeBookmark = ({ id }: Bookmark) => {
    const moveFocus = focusAfterRemoval(id);
    remove({ kind: "deleteBookmark", id }, () =>
      setTimeout(() => focusBookmark(id)),
    );
    setTimeout(moveFocus);
  };

  const removeFolder = ({ id, parentId }: Folder) => {
    const next = parentId ?? "all";
    remove({ kind: "deleteFolder", id }, () => {
      select(id);
      setTimeout(() => focusSection(id));
    });
    select(next);
    setTimeout(() => focusSection(next));
  };

  const drop = async ({ kind, id }: DroppedItem, folderId: string | null) => {
    setNotice("");
    await removal.finish();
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
    onUndo: removal.undo,
    onOpenInBrowser: (index) => {
      const id = focusedBookmark();
      const bookmark = allBookmarks.find((item) => item.id === id);
      const browser = browsers[index];
      if (bookmark && browser) {
        void openIn(bookmark, browser);
      }
    },
    onShowSections: () => {
      setIsTreeOpen(true);
      setTimeout(focusSections);
    },
    onToggleAccount: () => void runAction("account"),
    onUpdate: () => void runAction("update"),
    onOpenWebsite: () => void runAction("website"),
    onEscape: () => {
      if (search) {
        setSearch("");
      } else {
        void runAction("hide");
      }
    },
    onShowHelp: () => setForm({ kind: "shortcuts" }),
  });

  const isEmpty = bookmarks.length === 0;
  const isLibraryEmpty = allBookmarks.length === 0;

  const accountBadge =
    state.sync === "offline" || state.sync === "failed"
      ? texts.waitingBadge
      : texts.syncedBadge;

  const addButton = (
    <button
      tabIndex={0}
      type="button"
      onClick={() => setForm({ kind: "bookmark" })}
      className={ACTION_BUTTON}
    >
      <Icon name="add" />
      {texts.add}
      <kbd
        aria-hidden="true"
        className="font-sans text-xs font-normal opacity-70"
      >
        ⌘N
      </kbd>
    </button>
  );

  const tree = (
    <>
      <div className="flex flex-col gap-px">
        <SectionButton
          section="all"
          icon="all"
          label={texts.all}
          count={allBookmarks.length}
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
        <h2 className="text-xs font-semibold text-muted">{texts.folders}</h2>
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
    </>
  );

  const tools = (
    <>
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
        <kbd className={`ml-auto ${KEY}`}>⌘,</kbd>
      </button>
      <p className="truncate px-2.5 pt-1.5 pb-1 text-xs text-muted">
        {state.isSignedIn ? accountBadge : texts.localBadge}
      </p>
    </>
  );

  return (
    <div className="flex h-screen flex-col">
      <header data-tauri-drag-region className="window-header gap-2">
        <span
          data-tauri-drag-region
          className="window-name shrink-0 pr-2 lg:w-[calc(var(--sidebar-width)-var(--window-name-inset)+0.5rem)]"
        >
          Vada
        </span>
        <div className="relative min-w-0 flex-1 lg:max-w-xl">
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
            className={`peer h-8! pl-9 ${FIELD}`}
          />
          <kbd
            aria-hidden="true"
            className={`pointer-events-none absolute top-1/2 right-2 hidden -translate-y-1/2 text-muted peer-placeholder-shown:block peer-focus:hidden ${KEY}`}
          >
            /
          </kbd>
        </div>
        <button
          tabIndex={0}
          type="button"
          onClick={() => setForm({ kind: "bookmark" })}
          className={`h-8! ${ACTION_BUTTON}`}
        >
          <Icon name="add" />
          {texts.add}
        </button>
      </header>

      <div className="flex min-h-0 flex-1">
        <aside className="hidden w-sidebar shrink-0 flex-col border-r border-line lg:flex">
          <nav
            aria-label={texts.folders}
            className="flex min-h-0 flex-1 flex-col overflow-y-auto px-2 py-1"
          >
            {tree}
          </nav>
          <div className="flex flex-col border-t border-line p-2">{tools}</div>
        </aside>

        <main className="flex min-w-0 flex-1 flex-col overflow-y-auto px-1 pt-1 pb-4">
          {state.hasUpdate && (
            <p className="mx-3 mb-2 flex items-center gap-2 rounded-control bg-hover py-1 pr-1 pl-3">
              <span className="min-w-0 flex-1 truncate">
                {texts.updateAvailable}
              </span>
              <button
                tabIndex={0}
                type="button"
                onClick={() => void runAction("update")}
                className={`font-semibold text-foreground ${QUIET_BUTTON}`}
              >
                {texts.update}
                <kbd className={KEY}>⌘U</kbd>
              </button>
            </p>
          )}
          <div className="px-3 lg:hidden">
            <button
              tabIndex={0}
              type="button"
              aria-expanded={isTreeOpen}
              onClick={() => setIsTreeOpen(!isTreeOpen)}
              className="flex h-control w-full items-center gap-2 rounded-control border border-line px-3 outline-none focus-visible:ring-3 focus-visible:ring-foreground/30"
            >
              <Icon name="folder" className="text-mark" />
              <span className="truncate font-semibold">{heading}</span>
              <Icon
                name="chevron"
                className={`ml-auto text-muted ${isTreeOpen ? "-rotate-90" : "rotate-90"}`}
              />
            </button>
            {isTreeOpen && (
              <nav
                aria-label={texts.folders}
                className="mt-2 flex flex-col rounded-control border border-line bg-hover/40 p-2"
              >
                {tree}
                <div className="mt-3 flex flex-col border-t border-line pt-2">
                  {tools}
                </div>
              </nav>
            )}
          </div>
          {!query && (folder || !isLibraryEmpty) && (
            <div
              className={`h-10 shrink-0 items-center px-3 ${folder ? "flex" : "hidden lg:flex"}`}
            >
              <h1 className="min-w-0 truncate max-lg:sr-only text-lg font-semibold">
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
            <p role="alert" className="mx-3 my-2 text-danger">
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
                  browsers={browsers}
                  onOpenIn={(browser) => void openIn(bookmark, browser)}
                  onEdit={() => setForm({ kind: "bookmark", bookmark })}
                  onRemove={() => removeBookmark(bookmark)}
                />
              ))}
            </ul>
          )}
          {isEmpty && query && (
            <EmptyState
              picture={<Icon name="search" className="size-8" />}
              text={texts.notFound}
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
              text={texts.emptyHint}
            >
              <kbd className="rounded-control border border-line bg-surface px-3 py-1.5 font-sans text-base font-semibold">
                {state.shortcut}
              </kbd>
              {addButton}
            </EmptyState>
          )}
          {isEmpty && !query && (folder || !isLibraryEmpty) && (
            <EmptyState
              picture={<Icon name="folder" className="size-8" />}
              text={texts.emptyFolder}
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

      {removal.canUndo && <UndoNotice texts={texts} onUndo={removal.undo} />}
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
