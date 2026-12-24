/** Styles of the main button in the bookmark manager. */
export const ACTION_BUTTON =
  "inline-flex h-control shrink-0 items-center gap-1.5 rounded-control bg-foreground px-3.5 font-semibold text-background outline-none hover:bg-foreground/80 focus-visible:ring-3 focus-visible:ring-foreground/30 disabled:cursor-default disabled:opacity-50 pointer-coarse:h-touch";

/** Styles that turn the main button into a button of a deletion. */
export const DANGER_BUTTON = "bg-danger hover:bg-danger/85";

/** Styles of a secondary button in the bookmark manager. */
export const QUIET_BUTTON =
  "inline-flex h-control shrink-0 items-center gap-2 rounded-control px-2.5 text-muted outline-none hover:bg-hover hover:text-foreground focus-visible:ring-3 focus-visible:ring-foreground/30 focus-visible:ring-inset pointer-coarse:h-touch";

/** Styles of a button in a section of the settings. */
export const BORDERED_BUTTON = `border border-line bg-surface text-foreground ${QUIET_BUTTON}`;

/** Styles of an input field in the bookmark manager. */
export const FIELD =
  "h-control w-full rounded-control border border-field bg-surface px-3 outline-none focus-visible:border-foreground pointer-coarse:h-touch pointer-coarse:text-base";

/** Styles of the name of a key. */
export const KEY =
  "rounded-md border border-line bg-surface px-1.5 py-0.5 font-sans text-xs font-medium whitespace-nowrap";
