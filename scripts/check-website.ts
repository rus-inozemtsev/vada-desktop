/**
 * Checks that the release takes the published interface of the website.
 *
 * - rejects changes that are not committed
 * - rejects a commit that is not the published one
 *
 * @see https://bun.sh/docs/runtime/shell
 */
import { join } from "node:path";
import { $ } from "bun";

/** Repository of the website. */
const WEBSITE = join(import.meta.dir, "..", "..", "vada");

const git = $.cwd(WEBSITE);
await git`git fetch --quiet origin main`;
const changes = await git`git status --porcelain`.text();
const commit = await git`git rev-parse HEAD`.text();
const published = await git`git rev-parse origin/main`.text();
if (changes || commit !== published) {
  throw new Error(`${WEBSITE} differs from the published website`);
}
