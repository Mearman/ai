/* Renders the PNG icons in public/ from assets/icon.svg with Playwright's Chromium.
   The maskable icon scales the glyph about the centre so every circle stays inside the
   central 80 percent (a circle of 0.4 times the icon size), which is the safe zone.
   Usage: pnpm icons */
import { copyFileSync, readFileSync } from "node:fs";
import { chromium } from "playwright";

const root = new URL("../", import.meta.url);
const svg = readFileSync(new URL("assets/icon.svg", root), "utf8");

const SIZE = 512;
const SMALL_SIZE = 192;
const HALF = SIZE / 2;
const SAFE_ZONE = 0.4;
const SAFE_RADIUS = SIZE * SAFE_ZONE;
const GLYPH_SCALE = 0.86;
const REACH_DIGITS = 1;

const maskable = svg.replace(
  /(<rect[^>]*\/>)([\s\S]*)<\/svg>/,
  `$1\n  <g transform="translate(${String(HALF)} ${String(HALF)}) scale(${String(GLYPH_SCALE)}) translate(${String(-HALF)} ${String(-HALF)})">$2</g>\n</svg>`,
);

/* Farthest extent of the glyph from the centre, read from the icon itself so the check cannot drift
   from the drawing: each circle's centre plus its radius and half the stroke width of its group. */
const CIRCLE = /<circle\s+cx="([\d.]+)"\s+cy="([\d.]+)"\s+r="([\d.]+)"/g;
const CIRCLE_STROKE = /<g\s+stroke="[^"]*"\s+stroke-width="([\d.]+)">\s*<circle/;
const strokeWidth = Number(CIRCLE_STROKE.exec(svg)?.[1]);
if (Number.isNaN(strokeWidth)) throw new Error("assets/icon.svg has no stroked circle group");
const reaches = [...svg.matchAll(CIRCLE)].map(([, cx, cy, radius]) =>
  Math.hypot(Number(cx) - HALF, Number(cy) - HALF) + Number(radius) + strokeWidth / 2,
);
if (reaches.length === 0) throw new Error("assets/icon.svg has no circles");
const reach = Math.max(...reaches);
const scaledReach = reach * GLYPH_SCALE;
if (scaledReach > SAFE_RADIUS) {
  throw new Error(
    `The maskable glyph reaches ${scaledReach.toFixed(REACH_DIGITS)} from the centre, beyond the safe radius ${String(SAFE_RADIUS)}`,
  );
}

const browser = await chromium.launch();
try {
  const render = async (markup: string, size: number, file: string): Promise<void> => {
    const page = await browser.newPage({ viewport: { width: size, height: size } });
    await page.setContent(`<style>html,body{margin:0}svg{display:block;width:${String(size)}px;height:${String(size)}px}</style>${markup}`);
    await page.screenshot({ path: new URL(`public/${file}`, root).pathname, omitBackground: false });
    await page.close();
  };
  await render(svg, SMALL_SIZE, "icon-192.png");
  await render(svg, SIZE, "icon-512.png");
  await render(maskable, SIZE, "icon-maskable-512.png");
} finally {
  await browser.close();
}
copyFileSync(new URL("assets/icon.svg", root), new URL("public/icon.svg", root));
console.log(`maskable glyph reach ${scaledReach.toFixed(REACH_DIGITS)} of safe radius ${String(SAFE_RADIUS)}`);
