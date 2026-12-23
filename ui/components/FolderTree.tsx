import { useState } from "react";
import { SectionButton } from "@/components/SectionButton";
import type { DroppedItem } from "@/lib/drag";
import type { Folder, Section } from "@/lib/native";

/** Properties of the folder tree. */
interface FolderTreeProps {
  folders: Folder[];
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
    <li>
      <div className="flex items-center">
        {hasChildren ? (
          <button
            tabIndex={0}
            type="button"
            aria-expanded={isOpen}
            aria-label={folder.name}
            onClick={() => setIsOpen(!isOpen)}
            className="grid size-6 shrink-0 place-items-center rounded text-muted hover:text-foreground"
          >
            <svg
              viewBox="0 0 10 10"
              aria-hidden="true"
              className={`size-2.5 fill-none stroke-current stroke-2 ${isOpen ? "rotate-90" : ""}`}
            >
              <path d="M3 1l4 4-4 4" />
            </svg>
          </button>
        ) : (
          <span className="w-6 shrink-0" />
        )}
        <SectionButton
          section={folder.id}
          isCurrent={tree.section === folder.id}
          onSelect={() => tree.onSelect(folder.id)}
          onDropItem={(item) => tree.onDropItem(item, folder.id)}
        >
          {folder.name}
        </SectionButton>
      </div>
      {hasChildren && isOpen && (
        <div className="pl-4">
          <FolderTree {...tree} parentId={folder.id} />
        </div>
      )}
    </li>
  );
}

/** List of the folders of one parent with their subfolders. */
export function FolderTree({ parentId = null, ...tree }: FolderTreeProps) {
  return (
    <ul>
      {tree.folders
        .filter((folder) => folder.parentId === parentId)
        .map((folder) => (
          <FolderNode key={folder.id} folder={folder} {...tree} />
        ))}
    </ul>
  );
}
