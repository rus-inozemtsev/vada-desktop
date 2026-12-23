/**
 * @see https://developer.mozilla.org/en-US/docs/Web/API/HTML_Drag_and_Drop_API
 */
import { type ReactNode, useState } from "react";
import { allowDrop, type DroppedItem, readDrop, startDrag } from "@/lib/drag";
import type { Section } from "@/lib/native";

/** Properties of the section button. */
interface SectionButtonProps {
  section: Section;
  isCurrent: boolean;
  onSelect: () => void;
  /** Handles an item that is dropped on the button. Without it nothing can be dropped. */
  onDropItem?: (item: DroppedItem) => void;
  children: ReactNode;
}

/** Button that opens a section and accepts dragged bookmarks and folders. */
export function SectionButton({
  section,
  isCurrent,
  onSelect,
  onDropItem,
  children,
}: SectionButtonProps) {
  const [isTarget, setIsTarget] = useState(false);
  const isFolder = section !== "all" && section !== "none";
  return (
    <button
      tabIndex={0}
      type="button"
      data-section={section}
      aria-current={isCurrent ? "true" : undefined}
      onClick={onSelect}
      draggable={isFolder}
      onDragStart={(event) => {
        if (isFolder) {
          startDrag(event, { kind: "folder", id: section });
        }
      }}
      onDragOver={(event) => {
        if (onDropItem) {
          setIsTarget(allowDrop(event));
        }
      }}
      onDragLeave={() => setIsTarget(false)}
      onDrop={(event) => {
        setIsTarget(false);
        const item = readDrop(event);
        if (item) {
          onDropItem?.(item);
        }
      }}
      className={`min-w-0 flex-1 truncate rounded-lg px-2.5 py-1.5 text-left outline-none hover:bg-hover focus-visible:ring-2 focus-visible:ring-foreground/30 aria-[current=true]:bg-line/60 ${isTarget ? "ring-2 ring-danger" : ""}`}
    >
      {children}
    </button>
  );
}
