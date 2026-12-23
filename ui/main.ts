/**
 * @see https://v2.tauri.app/develop/calling-rust/
 * @see https://v2.tauri.app/develop/calling-frontend/
 * @see https://developer.mozilla.org/en-US/docs/Web/API/KeyboardEvent/code
 */
import { invoke } from "@tauri-apps/api/core";
import { listen } from "@tauri-apps/api/event";

/** Data that the window shows. */
interface State {
  texts: Record<string, string>;
  shortcut: string;
  isSignedIn: boolean;
  isLaunchedAtLogin: boolean;
  hasUpdate: boolean;
  version: string;
}

/** Codes of the modifier keys. */
const MODIFIER_CODE = /^(Control|Alt|Shift|Meta)(Left|Right)$/;

/**
 * Finds an element of the page.
 *
 * - throws an error if there is no such element
 */
function find<T extends HTMLElement>(selector: string): T {
  const element = document.querySelector<T>(selector);
  if (!element) {
    throw new Error(`Element ${selector} is missing`);
  }
  return element;
}

const shortcutLabel = find("#shortcut");
const errorLabel = find("#error");
const launchInput = find<HTMLInputElement>("#launch");

/** Text that the shortcut field shows while it waits for keys. */
let recordingText = "";

/** Whether the window waits for a new shortcut. */
let isRecording = false;

/** Loads the state and shows it. */
async function render(): Promise<void> {
  const state = await invoke<State>("get_state");
  document.documentElement.lang = state.texts.language ?? "en";
  for (const element of document.querySelectorAll<HTMLElement>("[data-text]")) {
    element.textContent = state.texts[element.dataset.text ?? ""] ?? "";
  }
  recordingText = state.texts.pressShortcut ?? "";
  shortcutLabel.textContent = isRecording ? recordingText : state.shortcut;
  shortcutLabel.classList.toggle("recording", isRecording);
  find("#account").textContent =
    (state.isSignedIn ? state.texts.signOut : state.texts.signIn) ?? "";
  find("#version").textContent = `Vada ${state.version}`;
  find("#update").hidden = !state.hasUpdate;
  launchInput.checked = state.isLaunchedAtLogin;
}

/** Runs a change, shows its error and updates the window. */
async function change(command: string, values: Record<string, unknown>) {
  errorLabel.textContent = "";
  try {
    await invoke(command, values);
  } catch (error) {
    errorLabel.textContent = String(error);
  }
  await render();
}

/**
 * Handles a key press.
 *
 * - closes the window on Escape if it does not wait for a shortcut
 * - waits for a key that is not a modifier
 * - leaves the mode without a change if the key is Escape
 * - sends the shortcut to the app
 */
function handleKey(event: KeyboardEvent): void {
  if (!isRecording) {
    if (event.code === "Escape") {
      void invoke("run_action", { action: "close" });
    }
    return;
  }
  event.preventDefault();
  if (MODIFIER_CODE.test(event.code)) {
    return;
  }
  isRecording = false;
  if (event.code === "Escape") {
    void render();
    return;
  }
  const keys = [
    event.ctrlKey && "Control",
    event.altKey && "Alt",
    event.shiftKey && "Shift",
    event.metaKey && "Super",
    event.code,
  ];
  void change("set_shortcut", { shortcut: keys.filter(Boolean).join("+") });
}

find("#change").addEventListener("click", () => {
  isRecording = true;
  errorLabel.textContent = "";
  void render();
});
launchInput.addEventListener("change", () => {
  void change("set_launch_at_login", { isEnabled: launchInput.checked });
});
for (const button of document.querySelectorAll<HTMLElement>("[data-action]")) {
  button.addEventListener("click", () => {
    void invoke("run_action", { action: button.dataset.action });
  });
}
window.addEventListener("keydown", handleKey);
await listen("state-changed", render);
await render();
