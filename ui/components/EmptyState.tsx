import type { ReactNode } from "react";

/** Properties of the empty state. */
interface EmptyStateProps {
  /** Picture above the title. */
  picture: ReactNode;
  title: string;
  text: ReactNode;
  /** Buttons under the text. */
  children?: ReactNode;
}

/** Message in place of an empty list. */
export function EmptyState({
  picture,
  title,
  text,
  children,
}: EmptyStateProps) {
  return (
    <div className="m-auto flex max-w-sm flex-col items-center gap-2 px-4 py-12 text-center">
      <div className="mb-3 text-muted">{picture}</div>
      <p className="text-lg font-semibold">{title}</p>
      <p className="text-pretty text-muted">{text}</p>
      {children && (
        <div className="mt-4 flex flex-wrap items-center justify-center gap-x-5 gap-y-3">
          {children}
        </div>
      )}
    </div>
  );
}
