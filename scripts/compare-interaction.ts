/* Drives the original page and the built site through the same steps and reports every difference in what
   each step leaves behind: the camera, which cards and edges carry which state, the level of detail,
   the filters and the pressed buttons. Screenshots of both go to the directory given as the second argument.
   Usage: node scripts/compare-interaction.ts <original.html> <screenshot-dir> */
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { chromium, type Browser, type Page } from "playwright";
import { FIXTURE_INDENT, VIEWPORT, type ColourScheme } from "./lib/browser.ts";
import { serveDebugBuild } from "./lib/serve.ts";

/** Time the page gets to finish loading before the first step. */
const LOAD_SETTLE_MS = 800;

/** Time each step gets to finish animating before it is recorded. */
const STEP_SETTLE_MS = 1200;

/** Time the timeline arrangement needs after the switch. */
const TIMELINE_SWITCH_MS = 400;

/** Zoom steps tried before giving up on reaching the detail level. */
const MAX_ZOOM_STEPS = 14;

/** Index of the area in the legend that the area step picks. */
const AREA_INDEX = 3;

/** Characters of a differing value that are printed. */
const SHOWN_CHARACTERS = 300;

/** Cards closer than this to a window edge are not hovered. */
const HOVER_MARGIN = 20;

/** Cards closer than this to the top are under the controls and are not hovered. */
const HOVER_TOP_MARGIN = 120;

const STATES = ["pre", "post", "sel", "dim", "hl", "faint"];

/** Everything that should be identical between the two pages after a step. */
interface PageState {
  readonly viewport: string | null;
  readonly level: string | null;
  readonly nodeStates: Readonly<Record<string, string>>;
  readonly edgeStates: Readonly<Record<string, string>>;
  readonly dimmedNodes: number;
  readonly chips: readonly (string | null)[];
  readonly endChips: readonly (string | null)[];
  readonly modes: readonly (string | null)[];
  readonly legend: readonly (string | null)[];
  readonly panelOpen: string | null;
  readonly panelDisplay: string;
  readonly pillHidden: boolean | string;
  readonly search: string | null;
  readonly timelineDisplay: string;
  readonly columnsDisplay: string | null;
  readonly hash: string;
}

type StateRecord = readonly [label: string, state: PageState];

interface Step {
  readonly label: string;
  readonly act: (page: Page) => Promise<void>;
}

/** Reads everything that should be identical between the two pages. Runs in the page. */
const readState = (states: readonly string[]): PageState => {
  const element = (id: string): HTMLElement => {
    const found = document.getElementById(id);
    if (found === null) throw new Error(`the page has no #${id}`);

    return found;
  };
  // Original class names are the state names; built class names are "<file>_<state>__<hash>".
  const stateOf = (token: string): string | null => {
    if (states.includes(token)) return token;
    const state = /^states_([a-z0-9]+)__/.exec(token)?.[1];

    return state !== undefined && states.includes(state) ? state : null;
  };
  const statesOf = (el: Element): string =>
    [...new Set([...el.classList].map(stateOf).filter((state) => state !== null))].sort().join(",");
  const nodeStates: Record<string, string> = {};
  for (const node of document.querySelectorAll("#nodes > [data-id]")) {
    const nodeState = statesOf(node);
    const id = node.getAttribute("data-id");
    if (nodeState !== "" && id !== null) nodeStates[id] = nodeState;
  }
  const edgeStates: Record<string, string> = {};
  [...document.querySelectorAll("#edges > path")].forEach((edge, i) => {
    const edgeState = statesOf(edge);
    if (edgeState !== "") edgeStates[String(i)] = edgeState;
  });
  const visibleText = (selector: string): (string | null)[] =>
    [...document.querySelectorAll(selector)].filter((e) => getComputedStyle(e).display !== "none").map((e) => e.textContent).sort();
  const pressed = (selector: string): (string | null)[] => [...document.querySelectorAll(selector)].map((b) => b.getAttribute("aria-pressed"));
  const query = element("q");
  const pill = element("catpill");

  return {
    viewport: element("vp").getAttribute("transform"),
    level: element("lod").textContent,
    nodeStates,
    edgeStates,
    dimmedNodes: Object.values(nodeStates).filter((nodeState) => nodeState.split(",").includes("dim")).length,
    chips: visibleText("#elabs > div"),
    endChips: visibleText("#eends > div"),
    modes: pressed("#modes button"),
    legend: pressed("#legend button"),
    panelOpen: element("tog").getAttribute("aria-expanded"),
    panelDisplay: getComputedStyle(element("panel")).display,
    pillHidden: pill.hidden,
    search: query instanceof HTMLInputElement ? query.value : null,
    timelineDisplay: getComputedStyle(element("tl")).display,
    columnsDisplay: document.getElementById("tlcols")?.style.display ?? null,
    hash: location.hash,
  };
};

/** Ids of the toolbar controls this build adds to the original page. */
const ADDED_CONTROL_IDS: readonly string[] = ["pin", "theme"];

/** Removes the controls this build adds to the toolbar and lets the page lay itself out again. Runs in the page. */
const removeAddedControls = (ids: readonly string[]): void => {
  for (const id of ids) document.getElementById(id)?.remove();
  window.dispatchEvent(new Event("resize"));
};

const record = async (page: Page): Promise<PageState> => page.evaluate(readState, STATES);

/** The centre of a card, in page coordinates. */
async function centreOf(page: Page, id: string): Promise<{ readonly x: number; readonly y: number }> {
  const box = await page.locator(`#nodes > [data-id="${id}"]`).boundingBox();
  if (box === null) throw new Error(`${id} has no box`);

  return { x: box.x + box.width / 2, y: box.y + box.height / 2 };
}

/** The first card that is fully in view and clear of the controls. Runs in the page. */
const firstCardInView = ({ margin, topMargin }: { readonly margin: number; readonly topMargin: number }): string | null => {
  for (const node of document.querySelectorAll("#nodes > [data-id]")) {
    const r = node.getBoundingClientRect();
    if (r.left > margin && r.top > topMargin && r.right < innerWidth - margin && r.bottom < innerHeight - margin) return node.getAttribute("data-id");
  }

  return null;
};

const stepsFor = (name: string): readonly Step[] => [
  { label: "open", act: async () => Promise.resolve() },
  {
    label: "click a card in view",
    act: async (page) => {
      const id = await page.evaluate(firstCardInView, { margin: HOVER_MARGIN, topMargin: HOVER_TOP_MARGIN });
      if (id === null) throw new Error(`${name}: no card is fully in view to click`);
      const { x, y } = await centreOf(page, id);
      await page.mouse.click(x, y);
    },
  },
  {
    label: "click a prerequisite link",
    act: async (page) => {
      await page.locator('#nodes foreignObject a[href^="#"]').first().click({ force: true });
    },
  },
  {
    label: "zoom in to detail",
    act: async (page) => {
      const zoomIn = async (remaining: number): Promise<void> => {
        if (remaining === 0 || (await page.locator("#lod").textContent()) === "Detail") return;
        await page.click("#zin");
        await zoomIn(remaining - 1);
      };
      await zoomIn(MAX_ZOOM_STEPS);
    },
  },
  {
    label: "escape",
    act: async (page) => {
      await page.keyboard.press("Escape");
    },
  },
  {
    label: "search atten",
    act: async (page) => {
      await page.fill("#q", "atten");
    },
  },
  {
    label: "timeline",
    act: async (page) => {
      await page.click('#modes button[data-m="time"]');
      await page.waitForTimeout(TIMELINE_SWITCH_MS);
    },
  },
  {
    label: "areas panel and an area",
    act: async (page) => {
      await page.click("#tog");
      await page.locator("#legend button").nth(AREA_INDEX).click();
    },
  },
  {
    label: "hover a card",
    act: async (page) => {
      const id = await page.evaluate(firstCardInView, { margin: HOVER_MARGIN, topMargin: HOVER_TOP_MARGIN });
      if (id === null) throw new Error(`${name}: no card is fully in view to hover`);
      const { x, y } = await centreOf(page, id);
      await page.mouse.move(x, y);
    },
  },
];

/** Runs the steps in order, each one starting after the previous one has finished. `position` counts from 1. */
async function runSteps(page: Page, steps: readonly Step[], position: number, shot: (position: number, label: string) => Promise<void>): Promise<readonly StateRecord[]> {
  const [step, ...rest] = steps;
  if (step === undefined) return [];
  await step.act(page);
  await page.waitForTimeout(STEP_SETTLE_MS);
  const state = await record(page);
  await shot(position, step.label);
  const remaining = await runSteps(page, rest, position + 1, shot);

  return [[step.label, state], ...remaining];
}

/** Everything one page leaves behind in one colour scheme, one record per step. */
async function run(browser: Readonly<Browser>, target: { readonly url: string; readonly name: string }, scheme: ColourScheme, shotDir: string): Promise<readonly StateRecord[]> {
  const context = await browser.newContext({ viewport: VIEWPORT, colorScheme: scheme, reducedMotion: "reduce" });
  try {
    const page = await context.newPage();
    const errors: string[] = [];
    page.on("pageerror", (error) => {
      errors.push(String(error));
    });
    await page.goto(target.url);
    await page.waitForSelector("#nodes > [data-id]");
    /* The added controls widen the toolbar, which moves where edge chips fit, so they are taken out to
       compare everything else like for like. */
    if (target.name === "built") await page.evaluate(removeAddedControls, ADDED_CONTROL_IDS);
    await page.waitForTimeout(LOAD_SETTLE_MS);
    const records = await runSteps(page, stepsFor(target.name), 1, async (position, label) => {
      await page.screenshot({ path: join(shotDir, `${target.name}-${scheme}-${String(position)}-${label.replaceAll(" ", "-")}.png`) });
    });
    if (errors.length > 0) throw new Error(`${target.name} ${scheme}: page errors: ${errors.join("; ")}`);

    return records;
  } finally {
    await context.close();
  }
}

/** The names of the fields whose values differ between two states, in the order the state lists them. */
const differingFields = (a: PageState, b: PageState): string[] =>
  Object.entries(a)
    .filter(([key, value]) => JSON.stringify(value) !== JSON.stringify(Reflect.get(b, key)))
    .map(([key]) => key);

/** A value as it is printed in a report, cut to a readable length. */
const shown = (state: PageState, key: string): string => JSON.stringify(Reflect.get(state, key)).slice(0, SHOWN_CHARACTERS);

const [originalPath, shotDir] = process.argv.slice(2);
if (originalPath === undefined || shotDir === undefined) throw new Error("usage: compare-interaction.ts <original.html> <screenshot-dir>");
mkdirSync(shotDir, { recursive: true });

const built = await serveDebugBuild();
const browser = await chromium.launch();

/** Compares the original page with the build in one colour scheme and returns the number of differing fields. */
const compareScheme = async (scheme: ColourScheme): Promise<number> => {
  const original = await run(browser, { url: `file://${originalPath}`, name: "original" }, scheme, shotDir);
  const rebuilt = await run(browser, { url: built.url, name: "built" }, scheme, shotDir);
  writeFileSync(join(shotDir, `records-${scheme}.json`), JSON.stringify({ original, rebuilt }, null, FIXTURE_INDENT));

  return original.reduce((count, [label, a], i) => {
    const b = rebuilt[i]?.[1];
    if (b === undefined) throw new Error(`${scheme} / ${label}: the build has no record for this step`);
    const diffs = differingFields(a, b);
    console.log(`${scheme} / ${label}: ${diffs.length === 0 ? "same" : `DIFFERENT in ${diffs.join(", ")}`}`);
    for (const key of diffs) console.log(`    ${key}: original ${shown(a, key)}\n    ${" ".repeat(key.length)}  built    ${shown(b, key)}`);

    return count + diffs.length;
  }, 0);
};

/** Compares both colour schemes and stops the browser and the server whether or not the comparison succeeds. */
const compareAll = async (): Promise<number> => {
  try {
    const light = await compareScheme("light");
    const dark = await compareScheme("dark");

    return light + dark;
  } finally {
    await browser.close();
    await built.close();
  }
};

const total = await compareAll();
console.log(`${String(total)} differing fields`);
process.exit(total === 0 ? 0 : 1);
