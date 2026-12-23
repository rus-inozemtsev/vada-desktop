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
} from "@/lib/focus";

/** Actions of the bookmark manager that have a key. */
interface ShortcutActions {
  onAddBookmark: () => void;
  onAddFolder: () => void;
  /** Edits the item that has the focus. */
  onEdit: () => void;
  /** Deletes the item that has the focus. */
  onRemove: () => void;
  onShowHelp: () => void;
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
 * - ignores keys with modifiers and keys that are pressed in an open form
 * - in the search field handles only the move to the results
 * - runs the action of the key
 */
export function useShortcuts(actions: ShortcutActions): void {
  const handle = useEffectEvent((event: KeyboardEvent) => {
    if (
      event.defaultPrevented ||
      event.isComposing ||
      event.ctrlKey ||
      event.metaKey ||
      event.altKey ||
      document.querySelector("dialog[open]")
    ) {
      return;
    }
    if (isField(event.target)) {
      if (event.code === "ArrowDown" && focusBookmarks()) {
        event.preventDefault();
      }
      return;
    }
    const keys: Record<string, () => void> = {
      Slash: event.shiftKey ? actions.onShowHelp : focusSearch,
      KeyN: actions.onAddBookmark,
      KeyF: actions.onAddFolder,
      KeyE: actions.onEdit,
      Delete: actions.onRemove,
      Backspace: actions.onRemove,
      ArrowDown: () => moveFocus(1),
      ArrowUp: () => moveFocus(-1),
      ArrowLeft: focusSections,
      ArrowRight: focusBookmarks,
    };
    const action = keys[event.code];
    if (action && (!event.repeat || event.code.startsWith("Arrow"))) {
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
