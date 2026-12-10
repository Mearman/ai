// Captures the concept visuals of the original single-file page into test/visuals-original.json.
// The original helper and visual scripts are evaluated in a Node vm with a minimal window and
// document, and each visual's rendered markup and caption are recorded by id.
// Usage: node scripts/capture-visuals.mjs [commit] (default: the original page's commit)
import { execFileSync } from "node:child_process";
import { writeFileSync } from "node:fs";
import vm from "node:vm";

const commit = process.argv[2] ?? "2961972";
const html = execFileSync("git", ["show", `${commit}:index.html`], { encoding: "utf8", maxBuffer: 64 * 1024 * 1024 });
const scripts = [...html.matchAll(/<script[^>]*>([\s\S]*?)<\/script>/g)].map((match) => match[1]);
const [helpers, visuals] = scripts;
if (helpers === undefined || visuals === undefined) throw new Error("the page does not hold the helper and visual scripts");

const element = () => ({ appendChild() {}, style: {} });
const window = { console };
const context = vm.createContext({
  window,
  console,
  document: { createElement: element, head: { appendChild() {} } },
});
vm.runInContext(helpers, context);
vm.runInContext(visuals, context);

const result = {};
for (const id of Object.keys(window.VIS)) {
  result[id] = { render: window.VL.render(id), caption: window.VL.caption(id) };
}
writeFileSync(new URL("../test/visuals-original.json", import.meta.url), `${JSON.stringify(result, null, 1)}\n`);
console.log(`${Object.keys(result).length} visuals`);
