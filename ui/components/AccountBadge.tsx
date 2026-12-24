import { initials } from "@/lib/initials";

/** Properties of the account. */
interface AccountBadgeProps {
  name: string | null;
  email: string | null;
  /** Text about the synchronization. */
  status: string;
}

/** Circle with the letters of the signed-in user, the name and the state of the synchronization. */
export function AccountBadge({ name, email, status }: AccountBadgeProps) {
  const letters = initials(name, email);
  const title = name?.trim() || email;
  return (
    <div className="flex items-center gap-2 px-3 pt-2">
      {letters && (
        <span
          aria-hidden="true"
          title={title ?? undefined}
          className="ui-avatar ui-avatar-own"
        >
          {letters}
        </span>
      )}
      <div className="min-w-0">
        <p className="truncate">{title}</p>
        <p className="truncate text-xs text-muted">{status}</p>
      </div>
    </div>
  );
}
