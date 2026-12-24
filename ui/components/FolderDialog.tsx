import { Dialog } from "@/components/Dialog";
import { FolderSelect } from "@/components/FolderSelect";
import type { Texts } from "@/lib/messages";
import { FIELD } from "@/lib/styles";
import type { Folder } from "@/lib/native";

/** Values of the folder form. */
export interface FolderValues {
  name: string;
  parentId: string | null;
}

/** Properties of the folder form. */
interface FolderDialogProps {
  texts: Texts;
  folders: Folder[];
  /** Folder to edit. Without it the form creates a folder. */
  folder?: Folder;
  /** Parent of a new folder. */
  parentId: string | null;
  onSave: (values: FolderValues) => Promise<void>;
  onClose: () => void;
}

/** Form that creates, renames or moves a folder. */
export function FolderDialog({
  texts,
  folders,
  folder,
  parentId,
  onSave,
  onClose,
}: FolderDialogProps) {
  return (
    <Dialog
      title={folder ? texts.edit : texts.newFolder}
      texts={texts}
      onClose={onClose}
      onSubmit={(data) =>
        onSave({
          name: String(data.get("name")),
          parentId: String(data.get("parentId")) || null,
        })
      }
    >
      <label className="block space-y-1.5">
        <span className="block font-medium">{texts.name}</span>
        <input
          name="name"
          required
          maxLength={200}
          pattern=".*\S.*"
          defaultValue={folder?.name}
          className={FIELD}
        />
      </label>
      <FolderSelect
        name="parentId"
        label={texts.parent}
        emptyLabel={texts.topLevel}
        folders={folders}
        value={folder ? folder.parentId : parentId}
        excludedId={folder?.id}
      />
    </Dialog>
  );
}
