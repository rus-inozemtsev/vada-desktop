/**
 * @see https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Elements/dialog
 */
import { useEffect, useRef } from "react";
import { describeKeys } from "@/lib/keys";
import type { Texts } from "@/lib/messages";
import { ACTION_BUTTON, KEY } from "@/lib/styles";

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
      className="m-auto max-h-[calc(100vh-2rem)] w-[calc(100%-2rem)] max-w-dialog-wide rounded-panel bg-background p-5 text-sm text-foreground shadow-xl backdrop:bg-foreground/30 sm:p-6"
    >
      <h2 className="text-lg">{texts.shortcuts}</h2>
      <dl className="my-5 grid grid-cols-[auto_1fr] items-baseline gap-x-5 gap-y-2.5">
        {rows.map(([shortcuts, action]) => (
          <div key={action} className="contents">
            <dt className="flex gap-1">
              {shortcuts.map((shortcut) => (
                <kbd key={shortcut} className={KEY}>
                  {describeKeys(shortcut)}
                </kbd>
              ))}
            </dt>
            <dd>{action}</dd>
          </div>
        ))}
      </dl>
      <form method="dialog">
        <button tabIndex={0} type="submit" className={ACTION_BUTTON}>
          {keys.done}
        </button>
      </form>
    </dialog>
  );
}
