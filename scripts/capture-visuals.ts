/* Captures the concept visuals of the original single-file page into test/visuals-original.json.
   The original helper and visual scripts are evaluated in a Node vm with a minimal window and
   document, and each visual's rendered markup and caption are recorded by id.
   Usage: node scripts/capture-visuals.ts [commit] (default: the original page's commit) */
import { execFileSync } from "node:child_process";
import { writeFileSync } from "node:fs";
import vm from "node:vm";
import { FIXTURE_INDENT } from "./lib/browser.ts";

/** Largest page the `git show` output may hold. */
const MAX_PAGE_BYTES = 67_108_864;

/** What the original scripts leave on their `window`: the visuals by id and the renderer over them. */
interface OriginalWindow {
  readonly console: Console;
  VIS?: Readonly<Record<string, unknown>>;
  VL?: { readonly render: (id: string) => string; readonly caption: (id: string) => string };
}

const commit = process.argv[2] ?? "2961972";
const html = execFileSync("git", ["show", `${commit}:index.html`], { encoding: "utf8", maxBuffer: MAX_PAGE_BYTES });
const scripts = [...html.matchAll(/<script[^>]*>([\s\S]*?)<\/script>/g)].map((match) => match[1]);
const [helpers, visuals] = scripts;
if (helpers === undefined || visuals === undefined) throw new Error("the page does not hold the helper and visual scripts");

const element = (): { readonly appendChild: () => undefined; readonly style: object } => ({ appendChild: () => undefined, style: {} });
const window: OriginalWindow = { console };
const context = vm.createContext({
  window,
  console,
  document: { createElement: element, head: { appendChild: () => undefined } },
});
vm.runInContext(helpers, context);
vm.runInContext(visuals, context);

const { VIS, VL } = window;
if (VIS === undefined || VL === undefined) throw new Error("the original scripts did not define the visuals");
const result: Record<string, { readonly render: string; readonly caption: string }> = {};
for (const id of Object.keys(VIS)) {
  result[id] = { render: VL.render(id), caption: VL.caption(id) };
}
writeFileSync(new URL("../test/visuals-original.json", import.meta.url), `${JSON.stringify(result, null, FIXTURE_INDENT)}\n`);
console.log(`${String(Object.keys(result).length)} visuals`);
