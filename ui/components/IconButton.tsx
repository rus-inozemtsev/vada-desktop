import { Icon, type IconName } from "@/components/Icon";

/** Properties of the icon button. */
interface IconButtonProps {
  icon: IconName;
  /** Name of the action for the tooltip and for screen readers. */
  label: string;
  onClick: () => void;
}

/** Small button with an icon. */
export function IconButton({ icon, label, onClick }: IconButtonProps) {
  return (
    <button
      tabIndex={0}
      type="button"
      title={label}
      aria-label={label}
      onClick={onClick}
      className="grid size-8 shrink-0 place-items-center rounded-control text-muted outline-none hover:bg-line/50 hover:text-foreground focus-visible:ring-3 focus-visible:ring-foreground/30 focus-visible:ring-inset pointer-coarse:size-touch"
    >
      <Icon name={icon} />
    </button>
  );
}
