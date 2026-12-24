/**
 * @see https://v2.tauri.app/learn/window-customization/#manual-implementation-of-data-tauri-drag-region
 */
import { AccountButton } from "@/components/AccountButton";
import { AccountMenu } from "@/components/AccountMenu";
import { ActionButton } from "@/components/ActionButton";
import { BookmarkList } from "@/components/BookmarkList";
import { BottomBar } from "@/components/BottomBar";
import { BrowserButton } from "@/components/BrowserButton";
import { EmptyState } from "@/components/EmptyState";
import { Forms } from "@/components/Forms";
import { Icon } from "@/components/Icon";
import { Keyboard } from "@/components/Keyboard";
import { Keys } from "@/components/Keys";
import { SearchField } from "@/components/SearchField";
import { Sections } from "@/components/Sections";
import { Shell } from "@/components/Shell";
import { ShortcutsDialog } from "@/components/ShortcutsDialog";
import { Toolbar } from "@/components/Toolbar";
import { UndoNotice } from "@/components/UndoNotice";
import { Waves } from "@/components/Waves";
import { runAction as runCommonAction, runChange } from "@/lib/actions";
import type { Texts } from "@/lib/app-messages";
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

/** Bookmarks with the folder tree and the search. */
export function Manager({ state, texts }: ManagerProps) {
  const browsers = useBrowsers();
  const isWaiting =
    state.isSignedIn && (state.sync === "offline" || state.sync === "failed");

  const addButton = (
    <ActionButton action="addBookmark" className="ui-button ui-button-primary">
      <Icon name="add" />
      {texts.add}
      <Keys>⌘N</Keys>
    </ActionButton>
  );

  const sections = (
    <Sections {...FIRST_SCREEN} locale={state.language} texts={texts} />
  );

  const accountButton = (isCompact: boolean) => (
    <AccountButton
      user={state.isSignedIn ? state : null}
      label={state.isSignedIn ? texts.account : texts.signedOut}
      isCompact={isCompact}
    />
  );

  return (
    <>
      <Shell
        heading={
          <div data-tauri-drag-region className="window-header -mx-2">
            <span data-tauri-drag-region className="window-name">
              Vada
            </span>
          </div>
        }
        search={<SearchField label={texts.keys.search} />}
        sectionsLabel={texts.folders}
        sections={sections}
        status={
          <span
            role="status"
            className={isWaiting ? "text-danger" : "text-muted"}
          >
            {state.isSignedIn ? texts.sync[state.sync] : texts.localBadge}
          </span>
        }
        account={accountButton(false)}
        header={
          <div className="md:hidden">
            <header
              data-tauri-drag-region
              className="window-header gap-2 border-b border-line"
            >
              <span data-tauri-drag-region className="window-name pr-2">
                Vada
              </span>
              <SearchField label={texts.search} hasBorder />
              {accountButton(true)}
            </header>
          </div>
        }
        toolbar={<Toolbar {...FIRST_SCREEN} texts={texts} />}
        bottomBar={
          <BottomBar
            {...FIRST_SCREEN}
            texts={{
              bookmarks: texts.bookmarks,
              folders: texts.folders,
              add: texts.add,
            }}
          />
        }
      >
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
                picture={
                  <Waves className="size-20 text-brand-text app-dark:text-brand-tile" />
                }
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
      </Shell>
      <AccountMenu state={state} texts={texts} />
      <ShortcutsDialog
        title={texts.shortcuts}
        done={texts.keys.done}
        rows={shortcutRows(texts, {
          add: ["⌘N", "N"],
          bookmark: [[["⌘1…9"], texts.openInBrowser]],
          window: [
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
        onEscape={() => void runAction("hide")}
      />
    </>
  );
}
