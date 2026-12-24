/**
 * @see https://developer.mozilla.org/en-US/docs/Web/API/HTML_Drag_and_Drop_API
 */
import { useState } from "react";
import { Icon, type IconName } from "@/components/Icon";
import { allowDrop, type DroppedItem, readDrop, startDrag } from "@/lib/drag";
import type { Section } from "@/lib/native";

/** Properties of the section button. */
interface SectionButtonProps {
  section: Section;
  isCurrent: boolean;
  onSelect: () => void;
  /** Handles an item that is dropped on the button. Without it nothing can be dropped. */
  onDropItem?: (item: DroppedItem) => void;
  icon: IconName;
  label: string;
  /** Number of bookmarks in the section. */
  count?: number;
}

/** Button that opens a section and accepts dragged bookmarks and folders. */
export function SectionButton({
  section,
  isCurrent,
  onSelect,
  onDropItem,
  icon,
  label,
  count,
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
      className={`flex h-control w-full min-w-0 items-center gap-2 rounded-control border border-transparent px-3 text-left outline-none hover:bg-hover focus-visible:ring-3 focus-visible:ring-foreground/30 focus-visible:ring-inset aria-[current=true]:bg-line/60 aria-[current=true]:font-semibold pointer-coarse:h-touch ${isTarget ? "ring-2 ring-mark ring-inset" : ""}`}
    >
      <Icon
        name={icon}
        className={isCurrent ? "text-foreground" : "text-muted"}
      />
      <span className="truncate">{label}</span>
      {count !== undefined && count > 0 && (
        <span className="ml-auto text-xs font-normal text-muted tabular-nums">
          {count}
        </span>
      )}
    </button>
  );
}
