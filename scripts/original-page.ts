/* Writes the original page with this repository's stored layout, for the comparisons that use it as a reference.
   Usage: node scripts/original-page.ts <out.html> */
import { writeFileSync } from "node:fs";
import { originalPageWithStoredLayout } from "./lib/original-page.ts";

const out = process.argv[2];
if (out === undefined) throw new Error("usage: original-page.ts <out.html>");
writeFileSync(out, originalPageWithStoredLayout());
