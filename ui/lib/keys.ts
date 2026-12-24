/**
 * @see https://developer.mozilla.org/en-US/docs/Web/API/Navigator/platform
 */

/** Names of the keys on keyboards without the signs of macOS. */
const KEY_NAMES: [string, string][] = [
  ["⌃", "Ctrl+"],
  ["⌥", "Alt+"],
  ["⇧", "Shift+"],
  ["⌘", "Ctrl+"],
  ["⌫", "Backspace"],
  ["↩", "Enter"],
];

/** Returns true if the page is open on a device of Apple. */
function isApple(): boolean {
  return /Mac|iP(hone|ad)/.test(navigator.platform);
}

/** Returns true if the main modifier of the platform is pressed without the others. */
export function isCommand(event: {
  altKey: boolean;
  ctrlKey: boolean;
  metaKey: boolean;
}): boolean {
  const { altKey, ctrlKey, metaKey } = event;
  return !altKey && (isApple() ? metaKey && !ctrlKey : ctrlKey && !metaKey);
}

/** Writes a shortcut with the names of the keys on the platform of the user. */
export function describeKeys(shortcut: string): string {
  return isApple()
    ? shortcut
    : KEY_NAMES.reduce(
        (text, [sign, name]) => text.replaceAll(sign, name),
        shortcut,
      );
}
