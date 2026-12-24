/**
 * Builds the page of the window.
 *
 * - clears the output folder
 * - compiles the styles with the command line tool of Tailwind CSS
 * - takes the interface from the repository of Vada in the neighboring folder
 * - bundles the scripts and the styles
 *
 * @see https://bun.sh/docs/bundler
 * @see https://bun.sh/docs/bundler/plugins#onresolve
 * @see https://bun.sh/docs/bundler/plugins#onload
 * @see https://tailwindcss.com/docs/installation/tailwind-cli
 */
import { existsSync } from "node:fs";
import { join } from "node:path";
import { $, type BunPlugin } from "bun";

const ROOT = join(import.meta.dir, "..");
const OUTPUT_DIR = "dist";

/** Folders with the source code. A file of the app takes the place of the file of the website with the same path. */
const SOURCES = [join(ROOT, "ui"), join(ROOT, "..", "vada", "web")];

/** Extensions of the files with the source code. */
const EXTENSIONS = [".ts", ".tsx"];

/** Finds the modules of the app and of the website and gives both the same copy of React. */
const sharedInterface: BunPlugin = {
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

/** Compiles the main style sheet with Tailwind CSS. */
const tailwind: BunPlugin = {
  name: "tailwind",
  setup(build) {
    build.onLoad({ filter: /\/ui\/style\.css$/ }, async ({ path }) => {
      const result = await $`bunx --no-install @tailwindcss/cli --input ${path}`
        .quiet()
        .nothrow();
      if (result.exitCode !== 0) {
        throw new Error(result.stderr.toString());
      }
      return { contents: result.stdout.toString(), loader: "css" };
    });
  },
};

await $`rm -rf ${OUTPUT_DIR}`;
await Bun.build({
  entrypoints: ["ui/index.html"],
  outdir: OUTPUT_DIR,
  minify: true,
  define: { "process.env.NODE_ENV": '"production"' },
  plugins: [sharedInterface, tailwind],
});
