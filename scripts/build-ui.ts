/**
 * Builds the page of the window.
 *
 * - clears the output folder
 * - bundles the scripts and the styles
 *
 * @see https://bun.sh/docs/bundler
 * @see https://tailwindcss.com/docs/installation/framework-guides
 */
import { $ } from "bun";
import tailwind from "bun-plugin-tailwind";

const OUTPUT_DIR = "dist";

await $`rm -rf ${OUTPUT_DIR}`;
await Bun.build({
  entrypoints: ["ui/index.html"],
  outdir: OUTPUT_DIR,
  minify: true,
  define: { "process.env.NODE_ENV": '"production"' },
  plugins: [tailwind],
});
