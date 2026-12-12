import { execFileSync } from "node:child_process";
import { concepts } from "../../src/data/concepts.ts";
import { prose } from "../../src/data/prose.ts";
import { references } from "../../src/data/references.ts";
import { years } from "../../src/data/years.ts";
import { storedLayout } from "../../src/layout/stored.ts";

/** The commit that holds the original single-file page, whose renderer is the reference for the port. */
export const ORIGINAL_COMMIT = "2961972";

/** Largest page the `git show` output may hold. */
const MAX_PAGE_BYTES = 67_108_864;

const STORED_START = "var PRE = ";
/** What follows the stored layout object in the original page: the end of its statement and a comment about it. */
const STORED_END = ";   /* baked layout";

const PROSE_START = "var PROSE = ";
/** What follows the explanatory text object in the original page: the end of its statement and the next declaration. */
const PROSE_END = "; var REFS";

const REFS_START = "var REFS = ";
/** What follows the references object in the original page: the end of its statement and the next declaration. */
const REFS_END = "; var YEARS";
const YEARS_START = "var YEARS = ";
/** What follows the years object in the original page: the end of its statement and the next declaration. */
const YEARS_END = ";\nvar PRE";

/**
 * Replaces the text between two markers of the original page, so that the original renderer draws this repository's
 * wording and so a change of wording is never a difference from the reference.
 * @throws Error - When the page no longer has the markers.
 */
function replaceBetween(html: string, startMarker: string, endMarker: string, replacement: string): string {
  const start = html.indexOf(startMarker);
  const end = html.indexOf(endMarker, start);
  if (start < 0 || end < 0) throw new Error(`the original page has nothing between "${startMarker}" and "${endMarker}"`);

  return `${html.slice(0, start + startMarker.length)}${replacement}${html.slice(end)}`;
}

/**
 * The original page with the stored layout and the concept data (wording, sources and dates) of this repository in place of the ones it
 * shipped with. The original renderer then draws the current layout and text, which makes it an independent
 * reference for the port: its card positions, routed edges, computed styles and behaviour are what the built site
 * has to match, whatever the concepts say. The timeline places cards by their dates, so a changed date would otherwise differ from the reference.
 * @returns The page's HTML.
 * @throws Error - When the page no longer has the stored layout, a concept row or the explanatory text where this function expects them.
 */
export function originalPageWithStoredLayout(): string {
  let html = execFileSync("git", ["show", `${ORIGINAL_COMMIT}:index.html`], { encoding: "utf8", maxBuffer: MAX_PAGE_BYTES });
  html = replaceBetween(html, STORED_START, STORED_END, JSON.stringify(storedLayout));
  html = replaceBetween(html, PROSE_START, PROSE_END, JSON.stringify(prose));
  html = replaceBetween(html, REFS_START, REFS_END, JSON.stringify(references));
  html = replaceBetween(html, YEARS_START, YEARS_END, JSON.stringify(years));
  for (const concept of concepts) {
    const row = `${concept.id}|${concept.label}|${concept.area}|${concept.prerequisites.join(",")}|${concept.description}`;
    const start = html.indexOf(`\n"${concept.id}|`) + 1;
    if (start === 0) throw new Error(`the original page has no row for ${concept.id}`);
    const end = html.indexOf("\n", start);
    const comma = html.slice(start, end).endsWith(",") ? "," : "";
    html = `${html.slice(0, start)}${JSON.stringify(row)}${comma}${html.slice(end)}`;
  }

  return html;
}
