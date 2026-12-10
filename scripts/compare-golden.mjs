// Renders the built site and reports every difference from the golden fixture.
// Usage: pnpm build && node scripts/compare-golden.mjs
import { readFileSync } from "node:fs";
import { capture } from "./lib/capture.mjs";
import { serveBuild } from "./lib/serve.mjs";

const golden = JSON.parse(readFileSync(new URL("../test/golden.json", import.meta.url), "utf8"));
const { url, close } = await serveBuild();
let actual;
try {
  actual = await capture(url);
} finally {
  await close();
}

const differences = [];
for (const scheme of ["light", "dark"]) {
  for (const arrangement of ["deps", "time"]) {
    const want = golden[scheme][arrangement];
    const got = actual[scheme][arrangement];
    const label = `${scheme}/${arrangement}`;
    if (want.nodes.length !== got.nodes.length) differences.push(`${label}: ${got.nodes.length} nodes, expected ${want.nodes.length}`);
    want.nodes.forEach((node, i) => {
      const other = got.nodes[i];
      if (other === undefined) return;
      for (const key of ["id", "label", "transform", "htmlHash"]) {
        if (node[key] !== other[key]) differences.push(`${label}: node ${node.id} ${key}: ${other[key]} (expected ${node[key]})`);
      }
    });
    for (const key of ["edges", "timelineEdges"]) {
      if (want[key].length !== got[key].length) differences.push(`${label}: ${got[key].length} ${key}, expected ${want[key].length}`);
      want[key].forEach((d, i) => {
        if (d !== got[key][i]) differences.push(`${label}: ${key}[${i}]: ${got[key][i]} (expected ${d})`);
      });
    }
  }
}
for (const line of differences.slice(0, 60)) console.log(line);
console.log(`${differences.length} differences`);
process.exit(differences.length === 0 ? 0 : 1);
