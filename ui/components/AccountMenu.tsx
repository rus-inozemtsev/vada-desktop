/**
 * @see https://developer.mozilla.org/en-US/docs/Web/API/Popover_API/Using
 */
import { ActionButton } from "@/components/ActionButton";
import { Keys } from "@/components/Keys";
import type { Texts } from "@/lib/app-messages";
import { ACCOUNT_MENU } from "@/lib/element-ids";
import { runAction, type State } from "@/lib/native";
import { MENU } from "@/lib/styles";

/** Properties of the item. */
interface AppItemProps {
  action: Parameters<typeof runAction>[0];
  label: string;
  /** Shortcut that runs the same action. */
  keys?: string;
}

/** Item that closes the menu and runs an action of the app. */
function AppItem({ action, label, keys }: AppItemProps) {
  return (
    <button
      type="button"
      tabIndex={0}
      popoverTarget={ACCOUNT_MENU}
      popoverTargetAction="hide"
      onClick={() => void runAction(action)}
      className="ui-menu-item"
    >
      <span className="mr-auto">{label}</span>
      {keys && <Keys>{keys}</Keys>}
    </button>
  );
}

/** Properties of the menu. */
interface AccountMenuProps {
  state: State;
  texts: Texts;
}

/** Menu with the sign-in, the settings, the keys, the documentation and the sign-out. */
export function AccountMenu({ state, texts }: AccountMenuProps) {
  return (
    <div id={ACCOUNT_MENU} popover="auto" className={MENU}>
      {state.isSignedIn ? (
        <p className="truncate px-3 pt-1 pb-2 text-xs text-muted">
          {state.email ?? texts.account}
        </p>
      ) : (
        <AppItem action="account" label={texts.signIn} keys="⇧⌘L" />
      )}
      <ActionButton action="openSettings" className="ui-menu-item">
        <span className="mr-auto">{texts.settings}</span>
        <Keys>⌘,</Keys>
      </ActionButton>
      <ActionButton action="openShortcuts" className="ui-menu-item">
        <span className="mr-auto">{texts.shortcuts}</span>
        <Keys>?</Keys>
      </ActionButton>
      <AppItem action="docs" label={texts.docs} />
      <AppItem action="website" label={texts.website} keys="⇧⌘O" />
      {state.isSignedIn && (
        <div className="mt-1.5 border-t border-line pt-1.5">
          <AppItem action="account" label={texts.signOut} keys="⇧⌘L" />
        </div>
      )}
    </div>
  );
}
