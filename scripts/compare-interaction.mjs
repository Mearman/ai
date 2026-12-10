// Drives the original page and the built site through the same steps and reports every difference in what
// each step leaves behind: the camera, which cards and edges carry which state, the level of detail,
// the filters and the pressed buttons. Screenshots of both go to the directory given as the third argument.
// Usage: node scripts/compare-interaction.mjs <original.html> <screenshot-dir>
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { chromium } from "playwright";
import { serveDebugBuild } from "./lib/serve.mjs";

const [originalPath, shotDir] = process.argv.slice(2);
if (originalPath === undefined || shotDir === undefined) throw new Error("usage: compare-interaction.mjs <original.html> <screenshot-dir>");
mkdirSync(shotDir, { recursive: true });

const STATES = ["pre", "post", "sel", "dim", "hl", "faint"];

/** Reads everything that should be identical between the two pages. */
const record = (page) =>
  page.evaluate((STATES) => {
    // Original class names are the state names; built class names are "<file>_<state>__<hash>".
    const stateOf = (token) => {
      if (STATES.includes(token)) return token;
      const m = /^states_([a-z0-9]+)__/.exec(token);
      return m && STATES.includes(m[1]) ? m[1] : null;
    };
    const statesOf = (el) =>
      [...new Set([...el.classList].map(stateOf).filter((s) => s !== null))].sort().join(",");
    const nodeStates = {};
    for (const n of document.querySelectorAll("#nodes > [data-id]")) {
      const s = statesOf(n);
      if (s) nodeStates[n.getAttribute("data-id")] = s;
    }
    const edgeStates = {};
    [...document.querySelectorAll("#edges > path")].forEach((e, i) => {
      const s = statesOf(e);
      if (s) edgeStates[i] = s;
    });
    const visibleText = (selector) =>
      [...document.querySelectorAll(selector)].filter((e) => getComputedStyle(e).display !== "none").map((e) => e.textContent).sort();
    const pressed = (selector) => [...document.querySelectorAll(selector)].map((b) => b.getAttribute("aria-pressed"));
    const q = document.getElementById("q");
    const panel = document.getElementById("panel");
    return {
      viewport: document.getElementById("vp").getAttribute("transform"),
      level: document.getElementById("lod").textContent,
      nodeStates,
      edgeStates,
      dimmedNodes: Object.values(nodeStates).filter((s) => s.split(",").includes("dim")).length,
      chips: visibleText("#elabs > div"),
      endChips: visibleText("#eends > div"),
      modes: pressed("#modes button"),
      legend: pressed("#legend button"),
      panelOpen: document.getElementById("tog").getAttribute("aria-expanded"),
      panelDisplay: getComputedStyle(panel).display,
      pillHidden: document.getElementById("catpill").hidden,
      search: q instanceof HTMLInputElement ? q.value : null,
      timelineDisplay: getComputedStyle(document.getElementById("tl")).display,
      columnsDisplay: document.getElementById("tlcols")?.style.display ?? null,
      hash: location.hash,
    };
  }, STATES);

const stepsFor = (name) => [
  ["open", async () => {}],
  ["click linalg", async (page) => {
    const box = await page.locator('#nodes > [data-id="linalg"]').boundingBox();
    if (box === null) throw new Error("linalg has no box");
    await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2);
  }],
  ["click a prerequisite link", async (page) => {
    await page.locator('#nodes foreignObject a[href^="#"]').first().click({ force: true });
  }],
  ["zoom in to detail", async (page) => {
    for (let i = 0; i < 14; i += 1) {
      if ((await page.locator("#lod").textContent()) === "Detail") break;
      await page.click("#zin");
    }
  }],
  ["escape", async (page) => { await page.keyboard.press("Escape"); }],
  ["search atten", async (page) => { await page.fill("#q", "atten"); }],
  ["timeline", async (page) => {
    await page.click('#modes button[data-m="time"]');
    await page.waitForTimeout(400);
  }],
  ["areas panel and an area", async (page) => {
    await page.click("#tog");
    await page.locator("#legend button").nth(3).click();
  }],
  ["hover a card", async (page) => {
    const id = await page.evaluate(() => {
      const w = innerWidth, h = innerHeight;
      for (const n of document.querySelectorAll("#nodes > [data-id]")) {
        const r = n.getBoundingClientRect();
        if (r.left > 20 && r.top > 120 && r.right < w - 20 && r.bottom < h - 20) return n.getAttribute("data-id");
      }
      return null;
    });
    if (id === null) throw new Error(`${name}: no card is fully in view to hover`);
    const box = await page.locator(`#nodes > [data-id="${id}"]`).boundingBox();
    await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
  }],
];

const run = async (browser, url, name, scheme) => {
  const context = await browser.newContext({ viewport: { width: 1400, height: 900 }, colorScheme: scheme, reducedMotion: "reduce" });
  const page = await context.newPage();
  const errors = [];
  page.on("pageerror", (e) => errors.push(String(e)));
  await page.goto(url);
  await page.waitForSelector("#nodes > [data-id]");
  await page.waitForTimeout(800);
  const records = [];
  for (const [label, act] of stepsFor(name)) {
    await act(page);
    await page.waitForTimeout(1200);
    records.push([label, await record(page)]);
    await page.screenshot({ path: join(shotDir, `${name}-${scheme}-${records.length}-${label.replaceAll(" ", "-")}.png`) });
  }
  await context.close();
  if (errors.length > 0) throw new Error(`${name} ${scheme}: page errors: ${errors.join("; ")}`);
  return records;
};

const built = await serveDebugBuild();
const browser = await chromium.launch();
let total = 0;
try {
  for (const scheme of ["light", "dark"]) {
    const original = await run(browser, `file://${originalPath}`, "original", scheme);
    const rebuilt = await run(browser, built.url, "built", scheme);
    writeFileSync(join(shotDir, `records-${scheme}.json`), JSON.stringify({ original, rebuilt }, null, 1));
    original.forEach(([label, a], i) => {
      const b = rebuilt[i][1];
      const diffs = Object.keys(a).filter((k) => JSON.stringify(a[k]) !== JSON.stringify(b[k]));
      total += diffs.length;
      console.log(`${scheme} / ${label}: ${diffs.length === 0 ? "same" : `DIFFERENT in ${diffs.join(", ")}`}`);
      for (const k of diffs) console.log(`    ${k}: original ${JSON.stringify(a[k]).slice(0, 300)}\n    ${" ".repeat(k.length)}  built    ${JSON.stringify(b[k]).slice(0, 300)}`);
    });
  }
} finally {
  await browser.close();
  await built.close();
}
console.log(`${total} differing fields`);
process.exit(total === 0 ? 0 : 1);
