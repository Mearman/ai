// Renders the PNG icons in public/ from assets/icon.svg with Playwright's Chromium.
// The maskable icon scales the glyph about the centre so every circle stays inside the
// central 80 percent (a circle of 0.4 times the icon size), which is the safe zone.
// Usage: pnpm icons
import { readFileSync, copyFileSync } from "node:fs";
import { chromium } from "playwright";

const root = new URL("../", import.meta.url);
const svg = readFileSync(new URL("assets/icon.svg", root), "utf8");
const SIZE = 512;
const SAFE_RADIUS = SIZE * 0.4;
const GLYPH_SCALE = 0.86;

const maskable = svg.replace(
  /(<rect[^>]*\/>)([\s\S]*)<\/svg>/,
  `$1\n  <g transform="translate(${SIZE / 2} ${SIZE / 2}) scale(${GLYPH_SCALE}) translate(${-SIZE / 2} ${-SIZE / 2})">$2</g>\n</svg>`,
);

// Farthest extent of the glyph from the centre: circle centres plus radius and half the stroke.
const centres = [[256, 150], [170, 256], [342, 256], [120, 362], [256, 362], [392, 362]];
const CIRCLE_RADIUS = 34;
const HALF_STROKE = 4;
const reach = Math.max(...centres.map(([x, y]) => Math.hypot(x - SIZE / 2, y - SIZE / 2))) + CIRCLE_RADIUS + HALF_STROKE;
if (reach * GLYPH_SCALE > SAFE_RADIUS) throw new Error(`The maskable glyph reaches ${(reach * GLYPH_SCALE).toFixed(1)} from the centre, beyond the safe radius ${SAFE_RADIUS}`);

const browser = await chromium.launch();
try {
  const render = async (markup, size, file) => {
    const page = await browser.newPage({ viewport: { width: size, height: size } });
    await page.setContent(`<style>html,body{margin:0}svg{display:block;width:${size}px;height:${size}px}</style>${markup}`);
    await page.screenshot({ path: new URL(`public/${file}`, root).pathname, omitBackground: false });
    await page.close();
  };
  await render(svg, 192, "icon-192.png");
  await render(svg, 512, "icon-512.png");
  await render(maskable, 512, "icon-maskable-512.png");
} finally {
  await browser.close();
}
copyFileSync(new URL("assets/icon.svg", root), new URL("public/icon.svg", root));
console.log(`maskable glyph reach ${(reach * GLYPH_SCALE).toFixed(1)} of safe radius ${SAFE_RADIUS}`);
