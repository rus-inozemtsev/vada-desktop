/**
 * @see https://v2.tauri.app/learn/window-customization/#manual-implementation-of-data-tauri-drag-region
 * @see https://developer.mozilla.org/en-US/docs/Web/API/Popover_API/Using
 */
import { AccountBadge } from "@/components/AccountBadge";
import { ActionButton } from "@/components/ActionButton";
import { AddButton } from "@/components/AddButton";
import { BookmarkList } from "@/components/BookmarkList";
import { BottomBar } from "@/components/BottomBar";
import { BrowserButton } from "@/components/BrowserButton";
import { EmptyState } from "@/components/EmptyState";
import { Forms } from "@/components/Forms";
import { Icon } from "@/components/Icon";
import { Keyboard } from "@/components/Keyboard";
import { Keys } from "@/components/Keys";
import { SearchField } from "@/components/SearchField";
import { SectionHeading } from "@/components/SectionHeading";
import { Sections } from "@/components/Sections";
import { ShortcutsDialog } from "@/components/ShortcutsDialog";
import { UndoNotice } from "@/components/UndoNotice";
import { Waves } from "@/components/Waves";
import { runAction as runCommonAction, runChange } from "@/lib/actions";
import type { Texts } from "@/lib/app-messages";
import { SECTIONS_PANEL } from "@/lib/element-ids";
import { focusedBookmark } from "@/lib/focus";
import {
  type Browser,
  openBookmark,
  openInBrowser,
  runAction,
  type State,
} from "@/lib/native";
import { shortcutRows } from "@/lib/shortcut-rows";
import { useBrowsers } from "@/lib/use-browsers";
import type { Commands } from "@/lib/use-shortcuts";

/** Contents of the window before the app reads the bookmarks. */
const FIRST_SCREEN = { initial: null, initialSection: "all" } as const;

/** Properties of the bookmark manager. */
interface ManagerProps {
  state: State;
  texts: Texts;
}

/** Returns the keys that open the bookmark with the focus in one of the browsers. */
function browserCommands(browsers: Browser[]): Commands {
  return Object.fromEntries(
    browsers.slice(0, 9).map((browser, index) => [
      `Digit${index + 1}`,
      () => {
        const id = focusedBookmark();
        if (id) {
          void runChange(() => openInBrowser(id, browser.id));
        }
      },
    ]),
  );
}

/** Closes the panel with the sections, or hides the window. */
function leave(): void {
  const panel = document.getElementById(SECTIONS_PANEL);
  if (panel?.matches(":popover-open")) {
    panel.hidePopover();
  } else {
    void runAction("hide");
  }
}

/** Bookmarks with the folder tree and the search. */
export function Manager({ state, texts }: ManagerProps) {
  const browsers = useBrowsers();
  const isWaiting = state.sync === "offline" || state.sync === "failed";

  const addButton = (
    <ActionButton action="addBookmark" className="ui-button ui-button-primary">
      <Icon name="add" />
      {texts.add}
      <Keys>⌘N</Keys>
    </ActionButton>
  );

  const sections = <Sections {...FIRST_SCREEN} texts={texts} />;

  const tools = (
    <div className="flex flex-col border-t border-line px-1 py-2">
      <ActionButton
        action="openShortcuts"
        aria-keyshortcuts="?"
        className="ui-button ui-button-quiet justify-start"
      >
        <Icon name="keyboard" />
        <span className="truncate">{texts.shortcuts}</span>
        <Keys className="ui-key ml-auto">?</Keys>
      </ActionButton>
      <ActionButton
        action="openSettings"
        aria-keyshortcuts="Meta+,"
        className="ui-button ui-button-quiet justify-start"
      >
        <Icon name="settings" />
        {texts.settings}
        <Keys className="ui-key ml-auto">⌘,</Keys>
      </ActionButton>
      {state.isSignedIn ? (
        <AccountBadge
          name={state.name}
          email={state.email}
          status={isWaiting ? texts.waitingBadge : texts.syncedBadge}
        />
      ) : (
        <p className="truncate px-3 pt-1.5 pb-1 text-xs text-muted">
          {texts.localBadge}
        </p>
      )}
    </div>
  );

  return (
    <div className="flex h-screen flex-col">
      <header data-tauri-drag-region className="window-header gap-2">
        <span
          data-tauri-drag-region
          className="window-name shrink-0 pr-2 md:w-[calc(var(--sidebar-width)-var(--window-name-inset)+0.5rem)]"
        >
          Vada
        </span>
        <div className="relative min-w-0 flex-1 md:max-w-xl [&_.ui-field]:h-8">
          <Icon
            name="search"
            className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-muted"
          />
          <SearchField label={texts.search} />
          <Keys className="ui-key pointer-events-none absolute top-1/2 right-2 hidden -translate-y-1/2 text-muted peer-placeholder-shown:block peer-focus:hidden">
            /
          </Keys>
        </div>
        <AddButton {...FIRST_SCREEN} className="h-8 max-md:hidden">
          <Icon name="add" />
          {texts.add}
        </AddButton>
      </header>

      <div className="flex min-h-0 flex-1">
        <aside className="hidden w-sidebar shrink-0 flex-col border-r border-line md:flex">
          <nav
            aria-label={texts.folders}
            className="flex min-h-0 flex-1 flex-col overflow-y-auto px-1 py-1"
          >
            {sections}
          </nav>
          {tools}
        </aside>

        <main className="flex min-w-0 flex-1 flex-col overflow-y-auto px-1 pt-1 pb-[calc(var(--bottom-bar,0px)+1rem)]">
          <SectionHeading {...FIRST_SCREEN} texts={texts} />
          <BookmarkList
            {...FIRST_SCREEN}
            locale={state.language}
            texts={texts}
            onOpen={({ id }) => void openBookmark(id)}
            renderActions={({ id }) =>
              browsers.map((browser, index) => (
                <BrowserButton
                  key={browser.id}
                  browser={browser}
                  label={`${texts.openIn} ${browser.name}`}
                  shortcut={index < 9 ? `⌘${index + 1}` : undefined}
                  onClick={() =>
                    void runChange(() => openInBrowser(id, browser.id))
                  }
                />
              ))
            }
            empty={{
              library: (
                <EmptyState
                  picture={<Waves className="size-20 text-brand-text" />}
                  text={texts.emptyHint}
                >
                  <kbd className="ui-key">{state.shortcut}</kbd>
                  {addButton}
                </EmptyState>
              ),
              folder: (
                <EmptyState
                  picture={<Icon name="folder" className="size-5" />}
                  text={texts.emptyFolder}
                >
                  {addButton}
                </EmptyState>
              ),
              search: (
                <EmptyState
                  picture={<Icon name="search" className="size-5" />}
                  text={texts.notFound}
                >
                  <ActionButton
                    action="clearSearch"
                    className="ui-button ui-button-quiet"
                  >
                    {texts.clearSearch}
                  </ActionButton>
                </EmptyState>
              ),
            }}
          />
        </main>
      </div>

      <BottomBar
        {...FIRST_SCREEN}
        texts={{
          bookmarks: texts.all,
          folders: texts.folders,
          add: texts.add,
        }}
      />
      <nav
        id={SECTIONS_PANEL}
        popover="auto"
        aria-label={texts.folders}
        className="fixed inset-x-0 top-auto bottom-0 m-0 max-h-3/4 w-full max-w-none overflow-y-auto overscroll-contain rounded-t-panel border-t border-line bg-window p-3 text-sm text-foreground shadow-xl backdrop:bg-shade"
      >
        {sections}
        <div className="mt-3">{tools}</div>
      </nav>

      <ShortcutsDialog
        title={texts.shortcuts}
        done={texts.keys.done}
        rows={shortcutRows(texts, {
          add: ["⌘N", "N"],
          extra: [
            [["⌘1…9"], texts.openInBrowser],
            [["⌘,"], texts.settings],
            [["⇧⌘L"], texts.keys.account],
            [["⌘U"], texts.update],
            [["⇧⌘O"], texts.website],
          ],
        })}
      />
      <Forms initial={null} texts={texts} />
      <UndoNotice text={texts.deleted}>
        {texts.undo}
        <Keys>⌘Z</Keys>
      </UndoNotice>
      <Keyboard
        commands={{
          KeyN: () => runCommonAction("addBookmark"),
          ...browserCommands(browsers),
        }}
        shiftCommands={{
          KeyL: () => void runAction("account"),
          KeyO: () => void runAction("website"),
        }}
        onEscape={leave}
      />
    </div>
  );
}
