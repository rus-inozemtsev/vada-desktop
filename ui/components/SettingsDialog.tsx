/**
 * @see https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Elements/dialog
 * @see https://developer.mozilla.org/en-US/docs/Web/API/KeyboardEvent/code
 */
import { type KeyboardEvent, useRef, useState } from "react";
import { ConfirmDialog } from "@/components/ConfirmDialog";
import { SyncSection } from "@/components/SyncSection";
import { ThemeField } from "@/components/ThemeField";
import { isCommand } from "@/lib/keys";
import type { Texts } from "@/lib/app-messages";
import {
  deleteData,
  runAction,
  setLaunchAtLogin,
  setShortcut,
  type State,
} from "@/lib/native";

/** Codes of the modifier keys. */
const MODIFIER_CODE = /^(Control|Alt|Shift|Meta)(Left|Right)$/;

/** Properties of the settings. */
interface SettingsDialogProps {
  state: State;
  texts: Texts;
  /** Loads the state again. */
  onChange: () => Promise<void>;
}

/** Settings: the synchronization, the shortcut, the theme, the launch at login and the version. */
export function SettingsDialog({
  state,
  texts,
  onChange,
}: SettingsDialogProps) {
  const ref = useRef<HTMLDialogElement>(null);
  const [isRecording, setIsRecording] = useState(false);
  const [error, setError] = useState("");
  const [isDeleting, setIsDeleting] = useState(false);

  /** Forgets the unfinished input. */
  const reset = () => {
    setError("");
    setIsRecording(false);
    setIsDeleting(false);
  };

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
   * - outside the mode handles only the keys of the sign-in
   * - waits for a key that is not a modifier
   * - leaves the mode without a change if the key is Escape
   * - sends the shortcut to the app
   */
  const record = (event: KeyboardEvent) => {
    if (!isRecording) {
      if (event.code === "KeyL" && event.shiftKey && isCommand(event)) {
        event.preventDefault();
        void runAction("account");
      }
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

  return (
    <dialog
      id="settings"
      ref={ref}
      onClose={reset}
      onCancel={(event) => {
        if (isRecording) {
          event.preventDefault();
        }
      }}
      onKeyDown={record}
      aria-label={texts.settings}
      className="ui-dialog ui-dialog-wide"
    >
      <h2 className="ui-dialog-title">{texts.settings}</h2>
      <div className="ui-settings">
        <SyncSection state={state} texts={texts} />
        <section>
          <h3>{texts.shortcut}</h3>
          <div className="flex items-center gap-2">
            <kbd className="ui-key">
              {isRecording ? texts.pressShortcut : state.shortcut}
            </kbd>
            <button
              type="button"
              tabIndex={0}
              onClick={() => {
                setError("");
                setIsRecording(true);
              }}
              className="ui-button ui-button-secondary"
            >
              {texts.changeShortcut}
            </button>
          </div>
          <p className="text-muted">{texts.menuBar}</p>
        </section>
        <ThemeField texts={texts.theme} />
        <label className="flex-row items-center gap-2">
          <input
            type="checkbox"
            tabIndex={0}
            checked={state.isLaunchedAtLogin}
            onChange={(event) => {
              const { checked } = event.target;
              void change(() => setLaunchAtLogin(checked));
            }}
            className="ui-checkbox"
          />
          {texts.launchAtLogin}
        </label>
        <section className="w-full flex-row items-center">
          <span className="min-w-0 flex-1 text-muted">
            {`Vada ${state.version}`}
          </span>
          <button
            type="button"
            tabIndex={0}
            onClick={() => void runAction("docs")}
            className="ui-button ui-button-quiet"
          >
            {texts.docs}
          </button>
          <button
            type="button"
            tabIndex={0}
            onClick={() => void runAction("update")}
            className="ui-button ui-button-secondary"
          >
            {texts.checkUpdates}
          </button>
        </section>
      </div>
      {error && (
        <p role="alert" className="ui-error mt-4">
          {error}
        </p>
      )}
      <div className="ui-dialog-buttons">
        <button
          type="button"
          tabIndex={0}
          onClick={() => ref.current?.close()}
          className="ui-button ui-button-secondary"
        >
          {texts.keys.done}
        </button>
        <button
          type="button"
          tabIndex={0}
          onClick={() => setIsDeleting(true)}
          className="ui-button ui-button-quiet ml-auto text-danger"
        >
          {texts.deleteData}
        </button>
      </div>
      {isDeleting && (
        <ConfirmDialog
          title={texts.deleteDataTitle}
          text={
            state.isSignedIn ? texts.deleteDataHint : texts.deleteLocalDataHint
          }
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
