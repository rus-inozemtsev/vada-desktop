import { describeKeys } from "@/lib/keys";
import type { Texts } from "@/lib/messages";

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
      className="ui-notice fixed bottom-4 left-1/2 z-40 -translate-x-1/2"
    >
      {texts.deleted}
      <button
        tabIndex={0}
        type="button"
        data-undo
        onClick={onUndo}
        className="ui-button ui-button-quiet"
      >
        {texts.undo}
        <kbd className="ui-key">{describeKeys("⌘Z")}</kbd>
      </button>
    </div>
  );
}
