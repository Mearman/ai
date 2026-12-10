/* Renders the built site and reports every difference from the golden fixture.
   Usage: pnpm build && node scripts/compare-golden.ts */
import { readFileSync } from "node:fs";
import { ARRANGEMENTS, COLOUR_SCHEMES } from "./lib/browser.ts";
import { capture, captureSchema, type Capture } from "./lib/capture.ts";
import { serveBuild } from "./lib/serve.ts";

/** How many differences are printed before the count. */
const REPORTED_DIFFERENCES = 60;

const golden = captureSchema.parse(JSON.parse(readFileSync(new URL("../test/golden.json", import.meta.url), "utf8")));
/** Renders the production build in `dist`, and stops the server whether or not the capture succeeds. */
const captureBuild = async (): Promise<Capture> => {
  const { url, close } = await serveBuild();
  try {
    return await capture(url);
  } finally {
    await close();
  }
};
const actual = await captureBuild();

const differences: string[] = [];
for (const scheme of COLOUR_SCHEMES) {
  for (const arrangement of ARRANGEMENTS) {
    const want = golden[scheme][arrangement];
    const got = actual[scheme][arrangement];
    const label = `${scheme}/${arrangement}`;
    if (want.nodes.length !== got.nodes.length) differences.push(`${label}: ${String(got.nodes.length)} nodes, expected ${String(want.nodes.length)}`);
    want.nodes.forEach((node, i) => {
      const other = got.nodes[i];
      if (other === undefined) return;
      for (const key of ["id", "label", "transform", "htmlHash"] as const) {
        if (node[key] !== other[key]) differences.push(`${label}: node ${String(node.id)} ${key}: ${String(other[key])} (expected ${String(node[key])})`);
      }
    });
    for (const key of ["edges", "timelineEdges"] as const) {
      if (want[key].length !== got[key].length) differences.push(`${label}: ${String(got[key].length)} ${key}, expected ${String(want[key].length)}`);
      want[key].forEach((d, i) => {
        if (d !== got[key][i]) differences.push(`${label}: ${key}[${String(i)}]: ${String(got[key][i])} (expected ${String(d)})`);
      });
    }
  }
}
for (const line of differences.slice(0, REPORTED_DIFFERENCES)) console.log(line);
console.log(`${String(differences.length)} differences`);
process.exit(differences.length === 0 ? 0 : 1);
