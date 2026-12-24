/**
 * @see https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Elements/dialog
 * @see https://developer.mozilla.org/en-US/docs/Web/API/KeyboardEvent/code
 */
import { type KeyboardEvent, useEffect, useRef, useState } from "react";
import { ConfirmDialog } from "@/components/ConfirmDialog";
import type { Texts } from "@/lib/messages";
import {
  deleteData,
  runAction,
  setLaunchAtLogin,
  setShortcut,
  type State,
} from "@/lib/native";
import { ACTION_BUTTON, QUIET_BUTTON } from "@/lib/styles";

/** Styles of a button in a section of the settings. */
const BORDERED_BUTTON = `border border-line bg-surface text-foreground ${QUIET_BUTTON}`;

/** Codes of the modifier keys. */
const MODIFIER_CODE = /^(Control|Alt|Shift|Meta)(Left|Right)$/;

/** Properties of the settings. */
interface SettingsDialogProps {
  state: State;
  texts: Texts;
  /** Loads the state again. */
  onChange: () => Promise<void>;
  onClose: () => void;
}

/** Settings: the account, the shortcut, the launch at login and the version. */
export function SettingsDialog({
  state,
  texts,
  onChange,
  onClose,
}: SettingsDialogProps) {
  const ref = useRef<HTMLDialogElement>(null);
  const [isRecording, setIsRecording] = useState(false);
  const [error, setError] = useState("");
  const [isDeleting, setIsDeleting] = useState(false);

  useEffect(() => {
    const dialog = ref.current;
    dialog?.showModal();
    return () => dialog?.close();
  }, []);

  /** Runs a change, shows its error and loads the state again. */
  const change = async (run: () => Promise<void>) => {
    setError("");
    try {
      await run();
    } catch (cause) {
      setError(String(cause));
    }
    await onChange();
  };

  /**
   * Reads a new shortcut from a key press.
   *
   * - waits for a key that is not a modifier
   * - leaves the mode without a change if the key is Escape
   * - sends the shortcut to the app
   */
  const record = (event: KeyboardEvent) => {
    if (!isRecording) {
      return;
    }
    event.preventDefault();
    if (MODIFIER_CODE.test(event.code)) {
      return;
    }
    setIsRecording(false);
    if (event.code === "Escape") {
      return;
    }
    const keys = [
      event.ctrlKey && "Control",
      event.altKey && "Alt",
      event.shiftKey && "Shift",
      event.metaKey && "Super",
      event.code,
    ];
    void change(() => setShortcut(keys.filter(Boolean).join("+")));
  };

  const accountText = state.isWaiting ? texts.waiting : texts.synced;

  return (
    <dialog
      ref={ref}
      onClose={onClose}
      onCancel={(event) => {
        if (isRecording) {
          event.preventDefault();
        }
      }}
      onKeyDown={record}
      aria-label={texts.settings}
      className="m-auto max-h-[calc(100vh-2rem)] w-[calc(100%-2rem)] max-w-dialog-wide rounded-panel bg-background p-6 text-sm text-foreground shadow-xl backdrop:bg-foreground/30"
    >
      <h2 className="text-lg font-semibold">{texts.settings}</h2>
      <div className="mt-4 mb-6 flex flex-col divide-y divide-line *:py-4 *:first:pt-0 *:last:pb-0">
        <section className="flex flex-col items-start gap-2">
          <h3 className="font-semibold">{texts.account}</h3>
          <p className="text-muted">
            {state.isSignedIn ? accountText : texts.localOnly}
          </p>
          <div className="mt-1 flex gap-2">
            <button
              type="button"
              tabIndex={0}
              onClick={() => void runAction("account")}
              className={BORDERED_BUTTON}
            >
              {state.isSignedIn ? texts.signOut : texts.signIn}
            </button>
            <button
              type="button"
              tabIndex={0}
              onClick={() => void runAction("website")}
              className={BORDERED_BUTTON}
            >
              {texts.website}
            </button>
          </div>
        </section>
        <section className="flex flex-col gap-2">
          <h3 className="font-semibold">{texts.shortcut}</h3>
          <div className="flex items-center gap-2">
            <kbd className="rounded-control border border-line bg-surface px-3 py-1.5 font-sans font-semibold">
              {isRecording ? texts.pressShortcut : state.shortcut}
            </kbd>
            <button
              type="button"
              tabIndex={0}
              onClick={() => {
                setError("");
                setIsRecording(true);
              }}
              className={BORDERED_BUTTON}
            >
              {texts.changeShortcut}
            </button>
          </div>
          <p className="text-muted">{texts.menuBar}</p>
        </section>
        <label className="flex items-center gap-2">
          <input
            type="checkbox"
            tabIndex={0}
            checked={state.isLaunchedAtLogin}
            onChange={(event) => {
              const { checked } = event.target;
              void change(() => setLaunchAtLogin(checked));
            }}
            className="size-4 accent-foreground"
          />
          {texts.launchAtLogin}
        </label>
        <section className="flex items-center gap-3">
          <span className="min-w-0 flex-1 text-muted">
            {state.hasUpdate ? texts.updateAvailable : `Vada ${state.version}`}
          </span>
          <button
            type="button"
            tabIndex={0}
            onClick={() => void runAction("update")}
            className={BORDERED_BUTTON}
          >
            {state.hasUpdate ? texts.update : texts.checkUpdates}
          </button>
        </section>
        {error && (
          <p role="alert" className="text-danger">
            {error}
          </p>
        )}
      </div>
      <div className="flex items-center gap-3">
        <button
          type="button"
          tabIndex={0}
          onClick={() => ref.current?.close()}
          className={ACTION_BUTTON}
        >
          {texts.keys.done}
        </button>
        <button
          type="button"
          tabIndex={0}
          onClick={() => setIsDeleting(true)}
          className={`ml-auto text-danger ${QUIET_BUTTON}`}
        >
          {texts.deleteData}
        </button>
      </div>
      {isDeleting && (
        <ConfirmDialog
          title={texts.deleteDataTitle}
          text={texts.deleteDataHint}
          texts={texts}
          onConfirm={async () => {
            await deleteData();
            await onChange();
          }}
          onClose={() => setIsDeleting(false)}
        />
      )}
    </dialog>
  );
}
