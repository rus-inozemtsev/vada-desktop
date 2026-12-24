/**
 * @see https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Intl/DateTimeFormat
 * @see https://tailwindcss.com/docs/hover-focus-and-other-states#styling-based-on-parent-state
 */
import { BrowserButton } from "@/components/BrowserButton";
import { IconButton } from "@/components/IconButton";
import { startDrag } from "@/lib/drag";
import type { Language, Texts } from "@/lib/messages";
import { type Bookmark, type Browser, openBookmark } from "@/lib/native";

/** Properties of the bookmark row. */
interface BookmarkRowProps {
  bookmark: Bookmark;
  /** Name of the folder to show next to the address. */
  folderName?: string;
  language: Language;
  texts: Texts;
  /** Installed browsers. */
  browsers: Browser[];
  onOpenIn: (browser: Browser) => void;
  onEdit: () => void;
  onRemove: () => void;
}

/** Formats a date without the year if it is the current one. */
function formatDate(value: string | number, language: Language): string {
  const date = new Date(value);
  const isCurrentYear = date.getFullYear() === new Date().getFullYear();
  return date.toLocaleDateString(language, {
    day: "numeric",
    month: "short",
    year: isCurrentYear ? undefined : "numeric",
  });
}

/** Bookmark with its address and actions. It can be dragged to a folder. */
export function BookmarkRow({
  bookmark,
  folderName,
  language,
  texts,
  browsers,
  onOpenIn,
  onEdit,
  onRemove,
}: BookmarkRowProps) {
  const host = new URL(bookmark.url).hostname.replace(/^www\./, "");
  return (
    <li
      draggable
      onDragStart={(event) =>
        startDrag(event, { kind: "bookmark", id: bookmark.id })
      }
      className="group relative flex items-center gap-3 rounded-control px-3 py-2 focus-within:bg-hover/70 hover:bg-hover/70"
    >
      <span
        aria-hidden="true"
        className="grid size-9 shrink-0 place-items-center rounded-control border border-line bg-surface font-semibold text-mark uppercase"
      >
        {host[0]}
      </span>
      <div className="min-w-0 flex-1">
        <a
          tabIndex={0}
          href={bookmark.url}
          data-bookmark={bookmark.id}
          onClick={(event) => {
            event.preventDefault();
            void openBookmark(bookmark.id);
          }}
          draggable={false}
          className="block truncate font-medium outline-none after:absolute after:inset-0 after:rounded-control focus-visible:after:ring-3 focus-visible:after:ring-foreground/30 focus-visible:after:ring-inset"
        >
          {bookmark.title}
        </a>
        <p className="truncate text-muted">
          {host}
          {folderName && ` · ${folderName}`}
        </p>
      </div>
      <div className="relative grid shrink-0 items-center justify-items-end *:[grid-area:1/1]">
        <time className="text-xs text-muted tabular-nums group-focus-within:invisible group-hover:invisible max-sm:hidden pointer-coarse:hidden">
          {formatDate(bookmark.createdAt, language)}
        </time>
        <div className="flex opacity-0 group-focus-within:opacity-100 group-hover:opacity-100 pointer-coarse:opacity-100">
          {browsers.map((browser, index) => (
            <BrowserButton
              key={browser.id}
              browser={browser}
              label={`${texts.openIn} ${browser.name}`}
              shortcut={index < 9 ? `⌘${index + 1}` : undefined}
              onClick={() => onOpenIn(browser)}
            />
          ))}
          <IconButton icon="edit" label={texts.edit} onClick={onEdit} />
          <IconButton icon="remove" label={texts.remove} onClick={onRemove} />
        </div>
      </div>
    </li>
  );
}
