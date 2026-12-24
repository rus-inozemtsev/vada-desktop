import { describeKeys } from "@/lib/keys";
import type { Texts } from "@/lib/messages";
import { KEY, QUIET_BUTTON } from "@/lib/styles";

/** Properties of the message about a deletion. */
interface UndoNoticeProps {
  texts: Texts;
  onUndo: () => void;
}

/** Message at the bottom of the window with a button that returns the deleted item. */
export function UndoNotice({ texts, onUndo }: UndoNoticeProps) {
  return (
    <div
      role="status"
      className="fixed bottom-4 left-1/2 z-40 flex -translate-x-1/2 items-center gap-2 rounded-panel border border-line bg-surface py-1.5 pr-1.5 pl-4 shadow-lg"
    >
      {texts.deleted}
      <button
        tabIndex={0}
        type="button"
        data-undo
        onClick={onUndo}
        className={`font-semibold text-foreground ${QUIET_BUTTON}`}
      >
        {texts.undo}
        <kbd className={KEY}>{describeKeys("⌘Z")}</kbd>
      </button>
    </div>
  );
}
