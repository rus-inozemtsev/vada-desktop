import { useState } from "react";
import { Icon } from "@/components/Icon";
import { SectionButton } from "@/components/SectionButton";
import type { DroppedItem } from "@/lib/drag";
import type { Folder, Section } from "@/lib/native";

/** Properties of the folder tree. */
interface FolderTreeProps {
  folders: Folder[];
  /** Numbers of bookmarks by the identifier of the folder. */
  counts: Map<string | null, number>;
  parentId?: string | null;
  section: Section;
  onSelect: (section: Section) => void;
  onDropItem: (item: DroppedItem, folderId: string) => void;
}

/** Properties of one folder of the tree. */
interface FolderNodeProps extends Omit<FolderTreeProps, "parentId"> {
  folder: Folder;
}

/** Folder with a button that shows or hides its subfolders. */
function FolderNode({ folder, ...tree }: FolderNodeProps) {
  const [isOpen, setIsOpen] = useState(true);
  const hasChildren = tree.folders.some(
    ({ parentId }) => parentId === folder.id,
  );
  return (
    <li className="flex flex-col gap-px">
      <div className="flex items-center gap-px">
        <SectionButton
          section={folder.id}
          icon="folder"
          label={folder.name}
          count={tree.counts.get(folder.id)}
          isCurrent={tree.section === folder.id}
          onSelect={() => tree.onSelect(folder.id)}
          onDropItem={(item) => tree.onDropItem(item, folder.id)}
        />
        {hasChildren && (
          <button
            tabIndex={0}
            type="button"
            aria-expanded={isOpen}
            aria-label={folder.name}
            onClick={() => setIsOpen(!isOpen)}
            className="grid size-8 shrink-0 place-items-center rounded-control text-muted outline-none hover:bg-line/40 hover:text-foreground focus-visible:ring-3 focus-visible:ring-foreground/30 focus-visible:ring-inset pointer-coarse:size-touch"
          >
            <Icon name="chevron" className={isOpen ? "rotate-90" : ""} />
          </button>
        )}
      </div>
      {hasChildren && isOpen && (
        <div className="ml-4 border-l border-line pl-1.5">
          <FolderTree {...tree} parentId={folder.id} />
        </div>
      )}
    </li>
  );
}

/** List of the folders of one parent with their subfolders. */
export function FolderTree({ parentId = null, ...tree }: FolderTreeProps) {
  return (
    <ul className="flex flex-col gap-px">
      {tree.folders
        .filter((folder) => folder.parentId === parentId)
        .map((folder) => (
          <FolderNode key={folder.id} folder={folder} {...tree} />
        ))}
    </ul>
  );
}
