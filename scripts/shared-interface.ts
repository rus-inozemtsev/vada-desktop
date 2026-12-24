/**
 * @see https://bun.sh/docs/bundler/plugins#onresolve
 */
import { existsSync } from "node:fs";
import { join } from "node:path";
import type { BunPlugin } from "bun";

const ROOT = join(import.meta.dir, "..");

/** Folders with the source code. A file of the app takes the place of the file of the website with the same path. */
const SOURCES = [join(ROOT, "ui"), join(ROOT, "..", "vada", "web")];

/** Extensions of the files with the source code. */
const EXTENSIONS = [".ts", ".tsx"];

/** Finds the modules of the app and of the website and gives both the same copy of React. */
export const sharedInterface: BunPlugin = {
  name: "shared-interface",
  setup(build) {
    build.onResolve({ filter: /^@\// }, ({ path }) => {
      const file = SOURCES.flatMap((folder) =>
        EXTENSIONS.map((extension) => join(folder, path.slice(2) + extension)),
      ).find(existsSync);
      if (!file) {
        throw new Error(`Module ${path} is not found`);
      }
      return { path: file };
    });
    build.onResolve({ filter: /^react(-dom)?(\/|$)/ }, ({ path }) => ({
      path: Bun.resolveSync(path, ROOT),
    }));
  },
};
