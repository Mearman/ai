/* Profiles a zoom gesture of 120 wheel events on the built page and prints the browser's own work: layouts, layout time, long frames.
   Usage: node scripts/profile-zoom.ts [query] [--url <published site>] [--gpu] [--detail]. Serves ./dist unless a URL is given.
   `--gpu` uses the full browser with the machine's graphics instead of the headless shell's software drawing; `--detail` also
   prints the trace events that took longest. */
import { z } from "zod";
import { chromium } from "playwright";
import { VIEWPORT } from "./lib/browser.ts";
import { serveBuild } from "./lib/serve.ts";

const WHEEL_EVENTS_EACH_WAY = 60;
const WHEEL_STEP = 40;
const WHEEL_GAP_MS = 16;
/** A frame longer than this is a visible stutter at 60 Hz. */
const LONG_FRAME_MS = 20;
const P95 = 0.95;
const MICROSECONDS_PER_MS = 1000;
const TENTHS = 10;
const DETAIL_ROWS = 22;
const DURATION_COLUMN_WIDTH = 7;
const ROOT_NAME_LENGTH = 60;

const layoutArgs = z.object({ endData: z.object({ layoutRoots: z.array(z.object({ nodeName: z.string() })) }) });
const traceEvent = z.object({ name: z.string(), ph: z.string(), dur: z.number().optional(), args: z.unknown().optional() });
const collected = z.object({ value: z.array(traceEvent) });
const frameDurations = z.array(z.number());

const args = process.argv.slice(2);
const urlFlag = args.indexOf("--url");
const published = urlFlag === -1 ? undefined : args[urlFlag + 1];
const query = args.find((arg, i) => !arg.startsWith("--") && args[i - 1] !== "--url") ?? "";

const site = published === undefined ? await serveBuild() : undefined;
const base = published ?? site?.url;
if (base === undefined) throw new Error("No page to profile");
const browser = await chromium.launch(args.includes("--gpu") ? { channel: "chromium", args: ["--enable-gpu", "--ignore-gpu-blocklist", "--use-angle=metal"] } : {});
const page = await (await browser.newContext({ viewport: VIEWPORT })).newPage();
await page.goto(`${base}${query}`);
console.log(
  "renderer:",
  await page.evaluate(() => {
    const gl = document.createElement("canvas").getContext("webgl");
    const info = gl?.getExtension("WEBGL_debug_renderer_info");

    return gl !== null && info ? String(gl.getParameter(info.UNMASKED_RENDERER_WEBGL)) : "no webgl";
  }),
);
await page.waitForSelector("#nodes > [data-id]");
const box = await page.locator('#nodes > [data-id="stats"]').boundingBox();
if (box === null) throw new Error("The card is not on screen");
await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);

await page.evaluate(() => {
  const frames: number[] = [];
  Reflect.set(window, "frames", frames);
  let last = performance.now();
  const tick = (now: number): void => {
    frames.push(now - last);
    last = now;
    requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
});

const cdp = await page.context().newCDPSession(page);
const events: z.infer<typeof traceEvent>[] = [];
cdp.on("Tracing.dataCollected", (payload) => {
  events.push(...collected.parse(payload).value);
});
await cdp.send("Tracing.start", { categories: "devtools.timeline,disabled-by-default-devtools.timeline,cc,gpu,viz", transferMode: "ReportEvents" });

/** Turns the wheel `remaining` notches in `direction`, one a frame apart. */
async function wheel(direction: number, remaining: number): Promise<void> {
  if (remaining === 0) return;
  await page.mouse.wheel(0, direction * WHEEL_STEP);
  await page.waitForTimeout(WHEEL_GAP_MS);
  await wheel(direction, remaining - 1);
}
await wheel(-1, WHEEL_EVENTS_EACH_WAY);
await wheel(1, WHEEL_EVENTS_EACH_WAY);
const finished = new Promise<void>((resolve) => {
  cdp.on("Tracing.tracingComplete", () => { resolve(); });
});
await cdp.send("Tracing.end");
await finished;

const total = (name: string): { readonly count: number; readonly ms: number } => {
  const matching = events.filter((event) => event.name === name && event.ph === "X");

  return { count: matching.length, ms: Math.round(matching.reduce((sum, event) => sum + (event.dur ?? 0), 0) / MICROSECONDS_PER_MS) };
};
if (args.includes("--detail")) {
  const byName = new Map<string, number>();
  for (const event of events) if (event.ph === "X") byName.set(event.name, (byName.get(event.name) ?? 0) + (event.dur ?? 0));
  for (const [name, dur] of [...byName.entries()].sort((a, b) => b[1] - a[1]).slice(0, DETAIL_ROWS)) console.log(`${String(Math.round(dur / MICROSECONDS_PER_MS)).padStart(DURATION_COLUMN_WIDTH)} ms  ${name}`);
}
if (args.includes("--detail")) {
  const roots = new Map<string, number>();
  for (const event of events) {
    if (event.name !== "Layout" || event.ph !== "X") continue;
    for (const root of layoutArgs.safeParse(event.args).data?.endData.layoutRoots ?? []) {
      const kind = root.nodeName.replace(/data-id='[^']*'|aria-label='[^']*'/g, "").slice(0, ROOT_NAME_LENGTH);
      roots.set(kind, (roots.get(kind) ?? 0) + 1);
    }
  }
  for (const [kind, count] of roots) console.log(`${String(count).padStart(DURATION_COLUMN_WIDTH)} layouts rooted at ${kind}`);
}
const frames = frameDurations.parse(await page.evaluate(() => Reflect.get(window, "frames")));
const sorted = [...frames].sort((a, b) => a - b);
console.log(
  JSON.stringify({
    wheelEvents: 2 * WHEEL_EVENTS_EACH_WAY,
    layout: total("Layout"),
    styleRecalc: total("UpdateLayoutTree"),
    paint: total("Paint"),
    frames: frames.length,
    framesOver20ms: frames.filter((frame) => frame > LONG_FRAME_MS).length,
    p95FrameMs: Math.round((sorted[Math.floor(sorted.length * P95)] ?? 0) * TENTHS) / TENTHS,
  }),
);
await browser.close();
await site?.close();
