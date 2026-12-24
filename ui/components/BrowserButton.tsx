import type { Browser } from "@/lib/native";

/** Properties of the browser button. */
interface BrowserButtonProps {
  browser: Browser;
  /** Name of the action for the tooltip and for screen readers. */
  label: string;
  /** Keys that run the same action. */
  shortcut?: string;
  onClick: () => void;
}

/** Button with the icon of a browser that opens a bookmark in it. */
export function BrowserButton({
  browser,
  label,
  shortcut,
  onClick,
}: BrowserButtonProps) {
  return (
    <button
      tabIndex={0}
      type="button"
      title={shortcut ? `${label} ${shortcut}` : label}
      aria-label={label}
      onClick={onClick}
      className="grid size-8 shrink-0 place-items-center rounded-control outline-none hover:bg-line/50 focus-visible:ring-3 focus-visible:ring-foreground/30 focus-visible:ring-inset"
    >
      <img src={browser.icon} alt="" draggable={false} className="size-5" />
    </button>
  );
}
