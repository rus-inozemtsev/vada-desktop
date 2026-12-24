/**
 * @see https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Elements/dialog
 */
import { useEffect, useRef } from "react";
import { describeKeys } from "@/lib/keys";
import type { Texts } from "@/lib/messages";

/** Properties of the list of keys. */
interface ShortcutsDialogProps {
  texts: Texts;
  onClose: () => void;
}

/** Window with the keys of the bookmark manager. */
export function ShortcutsDialog({ texts, onClose }: ShortcutsDialogProps) {
  const ref = useRef<HTMLDialogElement>(null);
  const { keys } = texts;

  useEffect(() => {
    const dialog = ref.current;
    dialog?.showModal();
    return () => dialog?.close();
  }, []);

  const rows: [string[], string][] = [
    [["⌘K", "/"], keys.search],
    [["⌘N", "N"], texts.addBookmark],
    [["F"], texts.newFolder],
    [["Enter"], keys.open],
    [["⌘1…9"], texts.openInBrowser],
    [["⌘E", "E"], texts.edit],
    [["⌘↩"], texts.save],
    [["⌘⌫", "⌫"], texts.remove],
    [["⌘Z"], texts.undo],
    [["↑", "↓", "Home", "End"], keys.move],
    [["←", "→"], keys.switchList],
    [["Esc"], keys.close],
    [["⌘,"], texts.settings],
    [["⇧⌘L"], keys.account],
    [["⌘U"], texts.update],
    [["⇧⌘O"], texts.website],
    [["⌘/", "?"], texts.shortcuts],
  ];

  return (
    <dialog
      ref={ref}
      onClose={onClose}
      aria-label={texts.shortcuts}
      className="ui-dialog ui-dialog-wide flex-col open:flex"
    >
      <h2 className="ui-dialog-title">{texts.shortcuts}</h2>
      <dl
        tabIndex={0}
        autoFocus
        className="ui-keys -mx-2 min-h-0 overflow-y-auto overscroll-contain rounded-control px-2 py-1 outline-none focus-visible:ring-3 focus-visible:ring-foreground/30"
      >
        {rows.map(([shortcuts, action]) => (
          <div key={action}>
            <dt>
              {shortcuts.map((shortcut) => (
                <kbd key={shortcut} className="ui-key">
                  {describeKeys(shortcut)}
                </kbd>
              ))}
            </dt>
            <dd>{action}</dd>
          </div>
        ))}
      </dl>
      <form method="dialog" className="ui-dialog-buttons">
        <button
          tabIndex={0}
          type="submit"
          className="ui-button ui-button-primary"
        >
          {keys.done}
        </button>
      </form>
    </dialog>
  );
}
