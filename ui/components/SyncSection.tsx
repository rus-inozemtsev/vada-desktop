/**
 * @see https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Intl/DateTimeFormat
 * @see https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Intl/RelativeTimeFormat
 */
import type { Language, Texts } from "@/lib/messages";
import { runAction, type State } from "@/lib/native";
import {
  ACTION_BUTTON,
  BORDERED_BUTTON,
  KEY,
  QUIET_BUTTON,
} from "@/lib/styles";

/** Properties of the section about the synchronization. */
interface SyncSectionProps {
  state: State;
  texts: Texts;
}

/** Writes the date and the time, with a word instead of the date if it is today. */
function formatTime(value: number, language: Language): string {
  const date = new Date(value);
  const time = date.toLocaleTimeString(language, { timeStyle: "short" });
  const isToday = date.toDateString() === new Date().toDateString();
  const day = isToday
    ? new Intl.RelativeTimeFormat(language, { numeric: "auto" }).format(
        0,
        "day",
      )
    : date.toLocaleDateString(language, { dateStyle: "medium" });
  return `${day}, ${time}`;
}

/** Account, server and state of the synchronization with its actions. */
export function SyncSection({ state, texts }: SyncSectionProps) {
  const { sync: words } = texts;

  if (!state.isSignedIn) {
    return (
      <section className="flex flex-col items-start gap-2">
        <h3 className="font-semibold">{words.title}</h3>
        <p className="text-muted">{words.local}</p>
        <button
          type="button"
          tabIndex={0}
          onClick={() => void runAction("account")}
          className={ACTION_BUTTON}
        >
          {texts.signIn}
        </button>
      </section>
    );
  }

  const { sync: status, name, email, syncedAt } = state;
  const hasFailed = status === "failed" || status === "offline";
  const rows = [
    {
      label: texts.account,
      value: (
        <>
          {name && <span className="block">{name}</span>}
          <span className={`block ${name ? "text-muted" : ""}`}>
            {email ?? (name ? "" : "…")}
          </span>
        </>
      ),
    },
    { label: words.server, value: state.server },
    {
      label: words.last,
      value: syncedAt ? formatTime(syncedAt, state.language) : words.never,
    },
  ];

  return (
    <section className="flex flex-col gap-3">
      <div className="flex items-baseline justify-between gap-3">
        <h3 className="font-semibold">{words.title}</h3>
        <span
          role="status"
          className={hasFailed ? "text-danger" : "text-muted"}
        >
          {words[status]}
        </span>
      </div>
      <dl className="flex flex-col gap-2">
        {rows.map(({ label, value }) => (
          <div key={label} className="flex justify-between gap-4">
            <dt className="shrink-0 text-muted">{label}</dt>
            <dd className="min-w-0 text-right break-words select-text">
              {value}
            </dd>
          </div>
        ))}
      </dl>
      {hasFailed && (
        <p role="alert" className="text-danger">
          {status === "offline" ? words.offlineReason : words.failedReason}
        </p>
      )}
      <div className="flex gap-2">
        <button
          type="button"
          tabIndex={0}
          aria-disabled={status === "syncing"}
          onClick={() => {
            if (status !== "syncing") {
              void runAction("sync");
            }
          }}
          className={`aria-disabled:opacity-50 ${BORDERED_BUTTON}`}
        >
          {hasFailed ? words.retry : words.now}
        </button>
        <button
          type="button"
          tabIndex={0}
          onClick={() => void runAction("account")}
          className={QUIET_BUTTON}
        >
          {texts.signOut}
          <kbd className={KEY}>⇧⌘L</kbd>
        </button>
      </div>
    </section>
  );
}
