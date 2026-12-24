/**
 * @see https://react.dev/reference/react/useEffectEvent
 * @see https://developer.mozilla.org/en-US/docs/Web/API/KeyboardEvent/code
 */
import { useEffect, useEffectEvent } from "react";
import {
  focusBookmarks,
  focusSearch,
  focusSections,
  moveFocus,
  moveFocusToEdge,
} from "@/lib/focus";
import { isCommand } from "@/lib/keys";

/** Actions of the bookmark manager that have a key. */
interface ShortcutActions {
  onAddBookmark: () => void;
  onAddFolder: () => void;
  /** Edits the item that has the focus. */
  onEdit: () => void;
  /** Deletes the item that has the focus. */
  onRemove: () => void;
  /** Returns the item that was just deleted. */
  onUndo: () => void;
  /** Opens the bookmark that has the focus in the browser with this position. */
  onOpenInBrowser: (index: number) => void;
  onShowHelp: () => void;
  /** Opens the hidden list of the sections and moves the focus there. */
  onShowSections: () => void;
  /** Signs the user in or out. */
  onToggleAccount: () => void;
  onUpdate: () => void;
  onOpenWebsite: () => void;
  /** Clears the search or hides the window. */
  onEscape: () => void;
}

/** Returns true if the element takes typed text. */
function isField(target: EventTarget | null): boolean {
  return (
    target instanceof HTMLElement &&
    target.matches("input, select, textarea, [contenteditable]")
  );
}

/**
 * Handles the keys of the bookmark manager.
 *
 * - identifies a key by its position, so that every keyboard layout works
 * - ignores the keys that are pressed in an open form
 * - in a field handles only the keys that do not change its text
 * - runs the action of the key
 */
export function useShortcuts(actions: ShortcutActions): void {
  const handle = useEffectEvent((event: KeyboardEvent) => {
    if (
      event.defaultPrevented ||
      event.isComposing ||
      document.querySelector("dialog[open]")
    ) {
      return;
    }
    const { code, ctrlKey, metaKey, altKey, shiftKey } = event;
    const isTyping = isField(event.target);
    const listKeys: Record<string, () => void> = {
      KeyE: actions.onEdit,
      Delete: actions.onRemove,
      Backspace: actions.onRemove,
    };
    let keys: Record<string, () => void> = {};
    if (isCommand(event) && !shiftKey) {
      keys = {
        KeyK: focusSearch,
        KeyN: actions.onAddBookmark,
        KeyU: actions.onUpdate,
        Slash: actions.onShowHelp,
        ...(!isTyping && { ...listKeys, KeyZ: actions.onUndo }),
      };
    } else if (isCommand(event)) {
      keys = { KeyL: actions.onToggleAccount, KeyO: actions.onOpenWebsite };
    } else if (!ctrlKey && !altKey && !metaKey) {
      keys = isTyping
        ? { ArrowDown: focusBookmarks, Escape: actions.onEscape }
        : {
            ...listKeys,
            Slash: shiftKey ? actions.onShowHelp : focusSearch,
            KeyN: actions.onAddBookmark,
            KeyF: actions.onAddFolder,
            ArrowDown: () => moveFocus(1),
            ArrowUp: () => moveFocus(-1),
            ArrowLeft: () => focusSections() || actions.onShowSections(),
            ArrowRight: focusBookmarks,
            Home: () => moveFocusToEdge("first"),
            End: () => moveFocusToEdge("last"),
            Escape: actions.onEscape,
          };
    }
    const digit = /^Digit([1-9])$/.exec(code)?.[1];
    if (digit && isCommand(event) && !shiftKey) {
      keys = { [code]: () => actions.onOpenInBrowser(Number(digit) - 1) };
    }
    const action = keys[code];
    const isSelect = event.target instanceof HTMLSelectElement;
    if (action && !isSelect && (!event.repeat || code.startsWith("Arrow"))) {
      event.preventDefault();
      action();
    }
  });

  useEffect(() => {
    const listener = (event: KeyboardEvent) => handle(event);
    document.addEventListener("keydown", listener);
    return () => document.removeEventListener("keydown", listener);
  }, []);
}
