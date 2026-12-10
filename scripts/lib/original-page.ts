import { execFileSync } from "node:child_process";
import { storedLayout } from "../../src/layout/stored.ts";

/** The commit that holds the original single-file page, whose renderer is the reference for the port. */
export const ORIGINAL_COMMIT = "2961972";

/** Largest page the `git show` output may hold. */
const MAX_PAGE_BYTES = 67_108_864;

const STORED_START = "var PRE = ";
/** What follows the stored layout object in the original page: its closing brace and a comment about it. */
const STORED_END = "};   /* baked layout";

/**
 * The original page with the stored layout of this repository in place of the one it shipped with. The original
 * renderer then draws the current layout, which makes it an independent reference for the port: its card positions,
 * routed edges and computed styles are what the built site has to match.
 * @returns The page's HTML.
 * @throws Error - When the page no longer has the stored layout where this function expects it.
 */
export function originalPageWithStoredLayout(): string {
  const html = execFileSync("git", ["show", `${ORIGINAL_COMMIT}:index.html`], { encoding: "utf8", maxBuffer: MAX_PAGE_BYTES });
  const start = html.indexOf(STORED_START);
  const end = html.indexOf(STORED_END, start);
  if (start < 0 || end < 0) throw new Error(`the original page has no stored layout between "${STORED_START}" and "${STORED_END}"`);

  return `${html.slice(0, start + STORED_START.length)}${JSON.stringify(storedLayout)}${html.slice(end + 1)}`;
}
