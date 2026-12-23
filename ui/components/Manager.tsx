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
import { FolderDialog, type FolderValues } from "@/components/FolderDialog";
import { FolderTree } from "@/components/FolderTree";
import { SectionButton } from "@/components/SectionButton";
import { ShortcutsDialog } from "@/components/ShortcutsDialog";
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
import { FIELD, KEY, PRIMARY_BUTTON, TEXT_BUTTON } from "@/lib/styles";
import { useShortcuts } from "@/lib/use-shortcuts";

/** Number of bookmarks that are added to the list at once. */
const PAGE_SIZE = 200;

/** Open form. */
type Form =
  | { kind: "bookmark"; bookmark?: Bookmark }
  | { kind: "folder"; folder?: Folder }
  | { kind: "removal"; question: string; onConfirm: () => Promise<void> }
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
      question: texts.deleteBookmark,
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
      question: texts.deleteFolder,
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

  return (
    <div className="px-5 py-5">
      <div className="grid grid-cols-[13rem_minmax(0,1fr)] gap-x-8">
        <aside>
          <nav
            aria-label={texts.folders}
            className="sticky top-5 flex max-h-[calc(100vh-2.5rem)] flex-col gap-4 overflow-y-auto"
          >
            <div className="flex flex-col">
              <SectionButton
                section="all"
                isCurrent={!query && section === "all"}
                onSelect={() => select("all")}
              >
                {texts.all}
              </SectionButton>
              <SectionButton
                section="none"
                isCurrent={!query && section === "none"}
                onSelect={() => select("none")}
                onDropItem={(item) => void drop(item, null)}
              >
                {texts.noFolder}
              </SectionButton>
            </div>
            <FolderTree
              folders={folders}
              section={query ? "" : section}
              onSelect={select}
              onDropItem={(item, folderId) => void drop(item, folderId)}
            />
            <button
              tabIndex={0}
              type="button"
              onClick={() => setForm({ kind: "folder" })}
              className={`ml-2.5 self-start ${TEXT_BUTTON}`}
            >
              {folder ? texts.subfolder : texts.newFolder}
            </button>
            <button
              tabIndex={0}
              type="button"
              aria-keyshortcuts="?"
              onClick={() => setForm({ kind: "shortcuts" })}
              className={`ml-2.5 self-start text-muted ${TEXT_BUTTON}`}
            >
              {texts.shortcuts}
            </button>
            <button
              tabIndex={0}
              type="button"
              aria-keyshortcuts="Meta+,"
              onClick={onOpenSettings}
              className={`ml-2.5 self-start text-muted ${TEXT_BUTTON}`}
            >
              {texts.settings}
            </button>
          </nav>
        </aside>

        <main className="flex min-w-0 flex-col gap-6">
          <div className="flex gap-3">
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
              className={FIELD}
            />
            <button
              tabIndex={0}
              type="button"
              onClick={() => setForm({ kind: "bookmark" })}
              className={PRIMARY_BUTTON}
            >
              {texts.add}
            </button>
          </div>

          {!query && (
            <div className="flex flex-wrap items-baseline gap-x-5 gap-y-2">
              <h1 className="mr-auto min-w-0 truncate text-2xl font-semibold tracking-tight">
                {heading}
              </h1>
              {folder && (
                <>
                  <button
                    tabIndex={0}
                    type="button"
                    onClick={() => setForm({ kind: "folder", folder })}
                    className={TEXT_BUTTON}
                  >
                    {texts.edit}
                  </button>
                  <button
                    tabIndex={0}
                    type="button"
                    onClick={() => removeFolder(folder)}
                    className={TEXT_BUTTON}
                  >
                    {texts.remove}
                  </button>
                </>
              )}
            </div>
          )}

          {notice && (
            <p role="status" className="text-danger">
              {notice}
            </p>
          )}

          {bookmarks.length > 0 && (
            <ul className="border-t border-line">
              {bookmarks.slice(0, limit).map((bookmark) => (
                <BookmarkRow
                  key={bookmark.id}
                  bookmark={bookmark}
                  folderName={
                    query || section === "all"
                      ? folders.find(({ id }) => id === bookmark.folderId)?.name
                      : undefined
                  }
                  texts={texts}
                  onEdit={() => setForm({ kind: "bookmark", bookmark })}
                  onRemove={() => removeBookmark(bookmark)}
                />
              ))}
            </ul>
          )}
          {bookmarks.length === 0 &&
            (contents.bookmarks.length === 0 ? (
              <p className="text-muted">
                {texts.emptyHint} <kbd className={KEY}>{state.shortcut}</kbd>
              </p>
            ) : (
              <p className="text-muted">
                {query ? texts.notFound : texts.empty}
              </p>
            ))}

          {bookmarks.length > limit && (
            <button
              tabIndex={0}
              type="button"
              onClick={() => setLimit(limit + PAGE_SIZE)}
              className={`self-start ${TEXT_BUTTON}`}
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
          question={form.question}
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
