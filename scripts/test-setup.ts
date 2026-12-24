/**
 * Prepares the tests of the window: takes the modules of the website and replaces the page.
 *
 * @see https://bun.sh/docs/runtime/plugins
 * @see https://bun.sh/docs/test/lifecycle
 */
import { plugin } from "bun";
import { sharedInterface } from "./shared-interface";

void plugin(sharedInterface);

const page = new EventTarget();
Object.assign(globalThis, {
  CSS: { escape: (text: string) => text },
  window: page,
  document: {
    activeElement: null,
    getElementById: () => null,
    querySelectorAll: () => [],
  },
});
