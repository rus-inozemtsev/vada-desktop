import { Dialog } from "@/components/Dialog";
import { FolderSelect } from "@/components/FolderSelect";
import type { Texts } from "@/lib/messages";
import { FIELD } from "@/lib/styles";
import type { Bookmark, Folder } from "@/lib/native";

/** Values of the bookmark form. */
export interface BookmarkValues {
  url: string;
  title: string;
  folderId: string | null;
}

/** Properties of the bookmark form. */
interface BookmarkDialogProps {
  texts: Texts;
  folders: Folder[];
  /** Bookmark to edit. Without it the form creates a bookmark. */
  bookmark?: Bookmark;
  /** Folder of a new bookmark. */
  folderId: string | null;
  onSave: (values: BookmarkValues) => Promise<void>;
  onClose: () => void;
}

/** Form that creates or edits a bookmark. */
export function BookmarkDialog({
  texts,
  folders,
  bookmark,
  folderId,
  onSave,
  onClose,
}: BookmarkDialogProps) {
  return (
    <Dialog
      title={bookmark ? texts.edit : texts.addBookmark}
      texts={texts}
      onClose={onClose}
      onSubmit={(data) =>
        onSave({
          url: String(data.get("url")),
          title: String(data.get("title")),
          folderId: String(data.get("folderId")) || null,
        })
      }
    >
      <label className="block space-y-1.5">
        <span className="block font-medium">{texts.address}</span>
        <input
          name="url"
          type="url"
          required
          defaultValue={bookmark?.url}
          placeholder="https://"
          className={FIELD}
        />
      </label>
      <label className="block space-y-1.5">
        <span className="block font-medium">{texts.name}</span>
        <input
          name="title"
          maxLength={1000}
          defaultValue={bookmark?.title}
          className={FIELD}
        />
      </label>
      <FolderSelect
        name="folderId"
        label={texts.folder}
        emptyLabel={texts.noFolder}
        folders={folders}
        value={bookmark ? bookmark.folderId : folderId}
      />
    </Dialog>
  );
}
