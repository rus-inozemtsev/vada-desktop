/**
 * Builds the page of the window.
 *
 * - clears the output folder
 * - compiles the styles with the command line tool of Tailwind CSS
 * - takes the interface from the repository of Vada in the neighboring folder
 * - bundles the scripts and the styles
 *
 * @see https://bun.sh/docs/bundler
 * @see https://bun.sh/docs/bundler/plugins#onload
 * @see https://tailwindcss.com/docs/installation/tailwind-cli
 */
import { $, type BunPlugin } from "bun";
import { sharedInterface } from "./shared-interface";

const OUTPUT_DIR = "dist";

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
