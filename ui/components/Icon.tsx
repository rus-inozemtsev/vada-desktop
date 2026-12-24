/**
 * @see https://developer.mozilla.org/en-US/docs/Web/SVG/Reference/Attribute/d
 */

/** Paths of the icons on a square with a side of 16 units. */
const ICONS = {
  add: "M8 3v10M3 8h10",
  all: "M3 4h10M3 8h10M3 12h10",
  bookmark: "M4.5 2.5h7v11L8 10.8l-3.5 2.7z",
  chevron: "M6 3.5 10.5 8 6 12.5",
  clear: "M4 4l8 8M12 4l-8 8",
  download: "M8 2.5v7.5M4.8 7 8 10.2 11.2 7M3 13.5h10",
  edit: "M10.8 2.7l2.5 2.5L5.5 13H3v-2.5z",
  folder:
    "M2 4.2c0-.6.4-1 1-1h3.2l1.5 1.6H13c.6 0 1 .4 1 1V12c0 .6-.4 1-1 1H3c-.6 0-1-.4-1-1z",
  keyboard: "M2 4.5h12v7H2zM4.5 7h.01M7 7h.01M9.5 7h.01M12 7h.01M5.5 9.5h5",
  remove: "M3 4.5h10M6.5 4.5v-2h3v2M4.5 4.5l.5 9h6l.5-9M7 7v4M9 7v4",
  search: "M7 11.5a4.5 4.5 0 1 0 0-9 4.5 4.5 0 0 0 0 9zM10.3 10.3l3.2 3.2",
  settings:
    "M2.5 5h6M12 5h1.5M2.5 11H4M7.5 11h6M10.2 3.3a1.7 1.7 0 1 1 0 3.4 1.7 1.7 0 0 1 0-3.4zM5.8 9.3a1.7 1.7 0 1 1 0 3.4 1.7 1.7 0 0 1 0-3.4z",
} as const;

/** Name of an icon. */
export type IconName = keyof typeof ICONS;

/** Decorative line icon in the color of the text. */
export function Icon({
  name,
  className = "",
}: {
  name: IconName;
  className?: string;
}) {
  return (
    <svg
      viewBox="0 0 16 16"
      aria-hidden="true"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={`size-4 shrink-0 fill-none stroke-current stroke-[1.4] ${className}`}
    >
      <path d={ICONS[name]} />
    </svg>
  );
}
