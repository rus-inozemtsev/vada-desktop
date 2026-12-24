import { Icon } from "@/components/Icon";
import { flattenTree } from "@/lib/folders";
import { FIELD } from "@/lib/styles";
import type { Folder } from "@/lib/native";

/** Indentation of one level of the tree. */
const INDENT = "\u00a0\u00a0\u00a0";

/** Properties of the folder list. */
interface FolderSelectProps {
  name: string;
  label: string;
  emptyLabel: string;
  folders: Folder[];
  value: string | null;
  /** Folder that is left out of the list with everything inside it. */
  excludedId?: string;
}

/** Drop-down list of the folder tree. */
export function FolderSelect({
  name,
  label,
  emptyLabel,
  folders,
  value,
  excludedId,
}: FolderSelectProps) {
  return (
    <label className="block space-y-1.5">
      <span className="block font-medium">{label}</span>
      <span className="relative block">
        <select
          tabIndex={0}
          name={name}
          defaultValue={value ?? ""}
          className={`appearance-none pr-9 ${FIELD}`}
        >
          <option value="">{emptyLabel}</option>
          {flattenTree(folders, excludedId).map(({ folder, depth }) => (
            <option key={folder.id} value={folder.id}>
              {INDENT.repeat(depth)}
              {folder.name}
            </option>
          ))}
        </select>
        <Icon
          name="chevron"
          className="pointer-events-none absolute top-1/2 right-3 -translate-y-1/2 rotate-90 text-muted"
        />
      </span>
    </label>
  );
}
