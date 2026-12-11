import { assignInlineVars } from "@vanilla-extract/dynamic";
import { categories } from "../data/categories.ts";
import { prose } from "../data/prose.ts";
import { references } from "../data/references.ts";
import { years } from "../data/years.ts";
import { NODEH, NODEW } from "../layout/constants.ts";
import { LOD_CARDS } from "./constants.ts";
import { caption, renderVisual } from "../visuals/render.ts";
import { detailVisible, fillClass, visualRoot } from "../visuals/visuals.css.ts";
import * as graphStyles from "../styles/graph.css.ts";
import * as states from "../styles/states.css.ts";
import { htmlElement, svgElement } from "./dom.ts";
import { MINIMAP_MINIMISE_PROGRESS, syncMinimap } from "./minimap.ts";
import { CARD_PIN_SCREEN_SIZE, createHeadingPin, followCard, pinReveal, pinScreenSize, placeCardPin, ribbonPinPlace, showsCardPins } from "./cardpin.ts";
import { smoothstep } from "./motion.ts";
import { select } from "./selection.ts";
import type { Shell } from "./shell.ts";
import type { GraphNode } from "../graph/graph.ts";
import type { Box, Ctx, InfoView, NodeView, Rect } from "./types.ts";
import { cachedRect } from "./rect-cache.ts";

/** What a card is to assistive technology: a button that selects it. */
const CARD_ROLE = "button";

/** What a card is while it fills the window: it then holds links and text, which a button must not. */
const MAXIMISED_CARD_ROLE = "group";

/** Height of a card's title bar. */
export const STRIP = 22;
/** The title bar's text and bar stop growing at these sizes as you zoom in. */
export const MAXFONT = 18;
export const MAXBAR = 30;

/** The size of every concept's picture, in the picture's own units. */
const PICTURE_WIDTH = 320;
const PICTURE_HEIGHT = 180;

/** The shape of the picture slot in the maximised layout, as a width to height ratio. */
const SLOT_ASPECT_WIDTH = 16;
const SLOT_ASPECT_HEIGHT = 9;

/** The title's total horizontal padding inside the title bar, and its offset below the bar's centre line. */
const TITLE_SIDE_PADDING = 18;
const TITLE_BASELINE_OFFSET = 1.5;

/** The estimated width of one character at the title's base font size, and that font size in pixels. */
const TITLE_CHAR_WIDTH = 6.3;
const TITLE_FONT_SIZE = 12;

/** The title's baseline sits this fraction of its font size below the bar's centre line while the card is zoomed. */
const TITLE_BASELINE_FACTOR = 0.125;

/** The largest horizontal padding of a zoomed title, and the zoom-independent size that padding shrinks from. */
const TITLE_PADDING_MAX = 10;
const TITLE_PADDING_SCREEN = 26;

/** A zoomed title's padding is at most this fraction (as a divisor) of the visible part of the card. */
const TITLE_PADDING_VISIBLE_DIVISOR = 10;

/** The narrowest visible title width, and the narrowest on screen, below which no title is drawn. */
const TITLE_MIN_AVAILABLE_WIDTH = 10;
const TITLE_MIN_SCREEN_WIDTH = 44;

/** The least room a zoomed title bar keeps above the card's bottom, beyond the bar itself. */
const TITLE_BAR_MARGIN = 4;

/** The height of the accent line along the top of the title bar, and the zoomed height it is capped at on screen. */
const ACCENT_HEIGHT = 2.5;
const ACCENT_SCREEN_HEIGHT = 3;

/** The overview title's line height as a multiple of its font size, and the baseline shift as a fraction of it. */
const OVERVIEW_LINE_HEIGHT = 1.12;
const OVERVIEW_BASELINE_SHIFT = 0.35;

/** A measured picture smaller than this on either axis is not used to fit the picture to its region. */
const MIN_MEASURED_EXTENT = 4;

/** Padding added around a measured picture. */
const MEASURED_PADDING = 6;

/** A picture is never scaled beyond this multiple of the scale that fits its whole canvas to the region. */
const ART_SCALE_LIMIT = 1.5;

/** The text of a maximised card shrinks from full size by this step, down to this scale, to fit the window. */
const FIT_SCALE_STEP = 0.04;
const FIT_SCALE_MIN = 0.5;

/** The card's growth, from this fraction of the window, over this span, brings in the explanation. */
const INFO_START = 0.6;
const INFO_SPAN = 0.25;


/** How the title bar, the heading, the layout text and the picture each progress over the card's growth. */
const BAR_DISSOLVE_START = 0.15;
const BAR_DISSOLVE_SPAN = 0.22;
const HEADING_GLIDE_START = 0.42;
const HEADING_GLIDE_SPAN = 0.43;
const TEXT_FADE_START = 0.68;
const TEXT_FADE_SPAN = 0.27;
const PICTURE_GLIDE_END = 0.75;

/** Above this progress of the layout text's fade-in, the pin button beside the heading takes presses and focus. */
const HEADING_PIN_LIVE = 0.5;

/** Below this growth progress the title text is left as it was. */
const TITLE_SWAP_PROGRESS = 0.02;

/** The corner radius, in the card's units, of the picture slot in the maximised layout. */
const SLOT_RADIUS = 2;

/** Cards this far outside the window, in pixels, have their pictures built ahead of being seen. */
const PICTURE_PREBUILD_MARGIN = 240;

/** Keeps `value` between 0 and 1. */
function clamp01(value: number): number {
  return Math.min(1, Math.max(0, value));
}

/** How far `progress` has got through the span that starts at `start`, from 0 to 1. */
function ramp(progress: number, start: number, span: number): number {
  return clamp01((progress - start) / span);
}


/** Sets a custom property declared with `createVar` on an element's inline style. */
export function setVar(element: HTMLElement | SVGElement, variable: string, value: string): void {
  for (const [name, v] of Object.entries(assignInlineVars({ [variable]: value }))) element.style.setProperty(name, v);
}

/** How the overview titles are drawn: one font size for every title, and each title's wrapped lines. */
export interface OverviewText {
  readonly fontSize: number;
  readonly lines: ReadonlyMap<string, readonly string[]>;
}

/** What a concept card is created from: where it is drawn, and the groups and text it joins. */
interface NodeViewParts {
  readonly shell: Shell;
  readonly overviewGroup: SVGGElement;
  readonly overview: OverviewText;
  readonly node: GraphNode;
  readonly x: number;
  readonly y: number;
}

/** Puts a card's svg root at (`x`, `y`) in the world. The position is a CSS transform, which moves the card without laying anything out. */
export function placeCard(el: SVGSVGElement, x: number, y: number): void {
  el.style.transform = `translate(${String(x)}px,${String(y)}px)`;
}

/** Creates the svg elements of one concept card, its overview title and its minimap block. */
export function createNodeView(
  { shell, overviewGroup, overview, node, x, y }: NodeViewParts,
): NodeView {
  const id = node.id;
  const label = node.label;
  const colour = categories[node.area].colour;
  const g = svgElement(
    "svg",
    {
      width: NODEW,
      height: NODEH,
      tabindex: "0",
      role: CARD_ROLE,
      "aria-label": `${label}, ${categories[node.area].name}`,
      "data-id": id,
    },
    shell.nodes,
  );
  g.setAttribute("class", graphStyles.node);
  placeCard(g, x, y);
  const bodyEl = svgElement("rect", { width: NODEW, height: NODEH, rx: 9 }, g);
  bodyEl.setAttribute("class", graphStyles.nodeBody);
  const artClip = svgElement("g", { "clip-path": "url(#cardclip)" }, g);
  const artBg = svgElement("rect", { width: NODEW, height: NODEH - STRIP }, artClip);
  artBg.setAttribute("class", `${fillClass.bg} ${graphStyles.nodePictureBackground}`);
  const art = svgElement(
    "g",
    {
      transform: `translate(${String((NODEW - (PICTURE_WIDTH * (NODEH - STRIP)) / PICTURE_HEIGHT) / 2)},0) scale(${String((NODEH - STRIP) / PICTURE_HEIGHT)})`,
    },
    artClip,
  );
  art.setAttribute("class", `${graphStyles.nodePicture} ${visualRoot}`);
  setVar(g, graphStyles.accent, colour);
  const stripGroup = svgElement("g", { "clip-path": "url(#cardclip)" }, g);
  stripGroup.setAttribute("class", graphStyles.nodeStripGroup);
  const stripBg = svgElement("rect", { x: 0, y: NODEH - STRIP, width: NODEW, height: STRIP }, stripGroup);
  stripBg.setAttribute("class", graphStyles.nodeStrip);
  const stripAccent = svgElement("rect", { x: 0, y: NODEH - STRIP, width: NODEW, height: ACCENT_HEIGHT, fill: colour }, stripGroup);
  const avail = NODEW - TITLE_SIDE_PADDING;
  const estimate = label.length * TITLE_CHAR_WIDTH;
  const titleEl = svgElement(
    "text",
    { x: 10, y: NODEH - STRIP / 2 + TITLE_BASELINE_OFFSET, "dominant-baseline": "central", "clip-path": "url(#cardclip)" },
    g,
  );
  titleEl.setAttribute("class", graphStyles.nodeTitle);
  if (estimate > avail) {
    titleEl.setAttribute("textLength", String(avail));
    titleEl.setAttribute("lengthAdjust", "spacingAndGlyphs");
  }
  titleEl.textContent = label;
  const lines = overview.lines.get(id);
  if (lines === undefined) throw new Error(`No overview title for ${id}`);
  const overviewLabel = svgElement(
    "text",
    {
      "text-anchor": "middle",
      "font-size": overview.fontSize.toFixed(1),
      transform: `translate(${String(x + NODEW / 2)},${String(y + NODEH / 2)})`,
    },
    overviewGroup,
  );
  overviewLabel.setAttribute("class", graphStyles.overviewLabel);
  const count = lines.length;
  lines.forEach((line, i) => {
    const tspan = svgElement(
      "tspan",
      { x: 0, y: ((i - (count - 1) / 2) * OVERVIEW_LINE_HEIGHT * overview.fontSize + OVERVIEW_BASELINE_SHIFT * overview.fontSize).toFixed(1) },
      overviewLabel,
    );
    tspan.textContent = line;
  });
  const minimapRect = svgElement("rect", { x, y, width: NODEW, height: NODEH, fill: colour }, shell.minimapSvg);

  return {
    node,
    id,
    label,
    area: node.area,
    x,
    y,
    dx: x,
    dy: y,
    tx: 0,
    ty: 0,
    year: 0,
    row: 0,
    el: g,
    bodyEl,
    artClip,
    artBg,
    art,
    artCulled: false,
    stripGroup,
    stripBg,
    stripAccent,
    cardPin: undefined,
    titleEl,
    titleEstimate: estimate,
    overviewLabel,
    minimapRect,
    stuck: false,
    built: false,
    contentBox: undefined,
    artMoved: false,
    info: undefined,
  };
}

/**
 * The drawing's own extent, labels included, so the picture can be centred on both axes and fill its space rather than sit on a fixed 320x180 canvas.
 * The browser sets SVG text with a font scaled by the transforms between the text and its svg root, and rounds the glyph advances at that scale,
 * so the extent depends on the scale it is measured under. The camera's zoom `k` is a CSS transform outside the card's own svg root, which the
 * browser leaves out of that scaling, so it is put back for the measurement as a transform on the picture, where the original page had it.
 */
export function measureArt(n: NodeView, k: number): void {
  const a = n.art;
  const bg = a.firstChild;
  if (!(bg instanceof SVGElement)) throw new Error(`Picture of ${n.id} has no background`);
  bg.style.display = "none";
  a.classList.add(detailVisible);
  const own = a.getAttribute("transform");
  a.setAttribute("transform", `scale(${String(k)}) ${own ?? ""}`);
  const b = a.getBBox();
  if (own === null) a.removeAttribute("transform");
  else a.setAttribute("transform", own);
  if (b.width > MIN_MEASURED_EXTENT && b.height > MIN_MEASURED_EXTENT) {
    n.contentBox = {
      x: b.x - MEASURED_PADDING,
      y: b.y - MEASURED_PADDING,
      w: b.width + 2 * MEASURED_PADDING,
      h: b.height + 2 * MEASURED_PADDING,
    };
  }
  bg.style.display = "none"; /* the card's own backdrop rectangle already fills the region */
  a.classList.remove(detailVisible);
}

/** Transform that centres the drawing's content in a region and scales it to fill, without blowing up sparse drawings. */
export function artTransform(n: NodeView, { x: rx, y: ry, w: rw, h: rh }: Rect): { x: number; y: number; s: number } {
  const c: Box = n.contentBox ?? { x: 0, y: 0, w: PICTURE_WIDTH, h: PICTURE_HEIGHT };
  const ix = 6;
  const iy = 5;
  const aw = rw - 2 * ix;
  const ah2 = rh - 2 * iy;
  const base = Math.min(rw / PICTURE_WIDTH, rh / PICTURE_HEIGHT);
  const sc = Math.min(aw / c.w, ah2 / c.h, base * ART_SCALE_LIMIT);

  return { x: rx + rw / 2 - (c.x + c.w / 2) * sc, y: ry + rh / 2 - (c.y + c.h / 2) * sc, s: sc };
}

function setArtTransform(n: NodeView, region: Rect): void {
  const q = artTransform(n, region);
  n.art.setAttribute("transform", `translate(${String(q.x)},${String(q.y)}) scale(${String(q.s)})`);
}

/** Puts a card's picture and title bar back in the card, and hides its maximised layout. */
export function infoOff(n: NodeView): void {
  if (n.artMoved) {
    n.artClip.appendChild(n.artBg);
    n.artClip.appendChild(n.art);
    n.artMoved = false;
    n.artBg.style.opacity = "";
    n.stripGroup.style.opacity = "";
    n.titleEl.style.opacity = "";
    n.stripGroup.setAttribute("clip-path", "url(#cardclip)");
    n.titleEl.setAttribute("clip-path", "url(#cardclip)");
    n.stripBg.setAttribute("x", "0");
    n.stripBg.setAttribute("width", String(NODEW));
    n.stripAccent.setAttribute("x", "0");
    n.stripAccent.setAttribute("width", String(NODEW));
  }
  const info = n.info;
  if (info) {
    info.background.setAttribute("display", "none");
    info.fo.setAttribute("opacity", "0");
    info.fo.setAttribute("display", "none");
    info.group.setAttribute("display", "none");
    n.el.setAttribute("role", CARD_ROLE);
  }
}

function stripBlank(n: NodeView): void {
  n.artBg.setAttribute("height", String(NODEH - STRIP));
  setArtTransform(n, { x: 0, y: 0, w: NODEW, h: NODEH - STRIP });
  n.stripBg.setAttribute("y", String(NODEH - STRIP));
  n.stripBg.setAttribute("height", String(STRIP));
  n.stripAccent.setAttribute("y", String(NODEH - STRIP));
  n.stripAccent.setAttribute("height", String(ACCENT_HEIGHT));
  n.titleEl.setAttribute("x", "10");
  n.titleEl.setAttribute("y", String(NODEH - STRIP / 2 + TITLE_BASELINE_OFFSET));
  n.titleEl.style.fontSize = "";
  if (n.titleEl.textContent !== n.label) n.titleEl.textContent = n.label;
  n.titleEl.style.display = "";
  if (n.titleEstimate > NODEW - TITLE_SIDE_PADDING) {
    n.titleEl.setAttribute("textLength", String(NODEW - TITLE_SIDE_PADDING));
    n.titleEl.setAttribute("lengthAdjust", "spacingAndGlyphs");
  } else n.titleEl.removeAttribute("textLength");
}

/** Builds a card's maximised layout: the picture's slot, the caption, the area, the year, the heading, the prose and the sources. */
function buildInfo(ctx: Ctx, n: NodeView): InfoView {
  const fo = svgElement("foreignObject", { x: 0, y: 0, width: 100, height: 100, opacity: 0, display: "none" });
  const box = htmlElement("div", { attributes: { xmlns: "http://www.w3.org/1999/xhtml" } });
  box.classList.add(graphStyles.info);
  const inner = htmlElement("div");
  inner.classList.add(graphStyles.infoGrid);
  const left = htmlElement("div");
  left.classList.add(graphStyles.infoLeft);
  const right = htmlElement("div");
  right.classList.add(graphStyles.infoRight);
  const slot = htmlElement("div"); /* the card's own picture glides into this slot, wherever the layout puts it */
  slot.classList.add(graphStyles.infoSlot);
  left.appendChild(slot);
  const captionText = caption(n.id);
  if (captionText !== "") {
    const cap = htmlElement("p", { children: [captionText] });
    cap.classList.add(graphStyles.infoCaption);
    left.appendChild(cap);
  }
  const category = categories[n.area];
  const dot = htmlElement("span");
  dot.classList.add(graphStyles.infoAreaDot);
  dot.style.background = category.colour;
  const cat = htmlElement("div", { children: [dot, category.name] });
  cat.classList.add(graphStyles.infoArea);
  /* when the idea first appeared, with who introduced it on hover; "c." where no single date exists */
  const yr = years[n.id];
  if (yr) {
    const ys = htmlElement("span", { children: [`· ${yr[1] ? "c. " : ""}${String(yr[0])}`] });
    ys.classList.add(graphStyles.infoYear);
    ys.title = yr[2];
    cat.appendChild(ys);
  }
  right.appendChild(cat);
  const heading = htmlElement("h2", { children: [n.node.full] }); /* only holds the title's place: the card's own title glides here */
  heading.classList.add(graphStyles.infoHeading);
  const pinButton = createHeadingPin(ctx, n);
  const headingRow = htmlElement("div", { children: [heading, pinButton] });
  headingRow.classList.add(graphStyles.infoHeadingRow);
  right.appendChild(headingRow);
  /* the description is prose in which each prerequisite and dependant is woven into the argument as a link: [[id|text]] */
  const links = new Map<string, HTMLAnchorElement>();
  const link = (i: string, txt: string): HTMLAnchorElement => {
    const a = htmlElement("a", { attributes: { href: `#${i}` }, children: [txt] });
    a.classList.add(graphStyles.conceptLink, n.node.deps.includes(i) ? states.pre : states.post);
    const target = ctx.nodeById.get(i);
    if (target) setVar(a, graphStyles.accent, categories[target.area].colour);
    a.addEventListener("pointerdown", (ev) => { ev.stopPropagation(); });
    a.addEventListener("click", (ev) => {
      ev.preventDefault();
      ev.stopPropagation();
      select(ctx, i);
    });
    if (!links.has(i)) links.set(i, a);

    return a;
  };
  const src = prose[n.id] ?? n.node.description;
  const pp = htmlElement("p");
  pp.classList.add(graphStyles.infoProse);
  let last = 0;
  const re = /\[\[([a-z0-9_]+)\|([^\]]+)\]\]/g;
  for (let mm = re.exec(src); mm !== null; mm = re.exec(src)) {
    const id = mm[1];
    const txt = mm[2];
    if (id === undefined || txt === undefined) throw new Error(`Malformed link in the prose of ${n.id}`);
    if (mm.index > last) pp.appendChild(document.createTextNode(src.slice(last, mm.index)));
    if (ctx.nodeById.has(id)) pp.appendChild(link(id, txt));
    else pp.appendChild(document.createTextNode(txt));
    last = re.lastIndex;
  }
  if (last < src.length) pp.appendChild(document.createTextNode(src.slice(last)));
  right.appendChild(pp);
  /* where to read more: the original paper, then the two encyclopaedia articles; each is a verified link or is left out */
  const rf = references[n.id];
  const rows: HTMLElement[] = [];
  const ext = (href: string, text: string, title?: string): HTMLAnchorElement => {
    const a = htmlElement("a", { attributes: { href, target: "_blank", rel: "noopener noreferrer" }, children: [text] });
    a.classList.add(graphStyles.externalLink);
    if (title !== undefined && title !== "") a.title = title;
    a.addEventListener("pointerdown", (ev) => { ev.stopPropagation(); });
    a.addEventListener("click", (ev) => { ev.stopPropagation(); });

    return a;
  };
  const row = (label: string, anchor: HTMLAnchorElement): HTMLSpanElement => {
    const b = htmlElement("b", { children: [label] });
    b.classList.add(graphStyles.infoRefLabel);
    const span = htmlElement("span", { children: [b, anchor] });
    span.classList.add(graphStyles.infoRef);

    return span;
  };
  if (rf) {
    if (rf.paper) rows.push(row("Paper", ext(rf.paper.url, `${rf.paper.authors} (${String(rf.paper.year)})`, rf.paper.title)));
    if (rf.wiki !== undefined && rf.wiki !== "") rows.push(row("Wikipedia", ext(`https://en.wikipedia.org/wiki/${encodeURIComponent(rf.wiki.replace(/ /g, "_"))}`, rf.wiki)));
    if (rf.simple !== undefined && rf.simple !== "") rows.push(row("Simple English", ext(`https://simple.wikipedia.org/wiki/${encodeURIComponent(rf.simple.replace(/ /g, "_"))}`, rf.simple)));
  }
  if (rows.length) {
    const rr = htmlElement("p", { children: rows });
    rr.classList.add(graphStyles.infoRefs);
    right.appendChild(rr);
  }
  inner.appendChild(left);
  inner.appendChild(right);
  box.appendChild(inner);
  fo.appendChild(box);
  /* the focused card grows to fill the window: its own background, then the picture, then this text */
  const group = svgElement("g", { display: "none" });
  const background = svgElement("rect", { x: 0, y: 0, width: NODEW, height: NODEH, display: "none" });
  background.setAttribute("class", graphStyles.infoBackground);
  const clip = svgElement("clipPath", { id: `fc-${n.id}` }, ctx.defs);
  const clipRect = svgElement("rect", { x: 0, y: 0, width: NODEW, height: NODEH }, clip); /* the growing card's own outline, so the title bar follows its rounded corners */
  n.el.insertBefore(background, n.artClip); /* under the card's picture and title bar, so they ride on it while it grows */
  group.appendChild(fo);
  n.el.appendChild(group);
  const info: InfoView = {
    fo,
    group,
    background,
    clipRect,
    box: inner,
    slot,
    heading,
    pinButton,
    links,
    fitKey: "",
    padTop: undefined,
    padBottom: undefined,
    width: undefined,
    height: undefined,
  };
  n.info = info;

  return info;
}

/** Shrinks the text until everything fits the window it was laid out in. */
function fitInfo(n: NodeView, info: InfoView, w: number, hgt: number): void {
  const key = `${String(w)}x${String(hgt)}`;
  if (info.fitKey === key) return;
  info.fitKey = key;
  let s = 1;
  setVar(info.box, graphStyles.textScale, "1");
  info.box.classList.toggle(states.portrait, w < hgt);
  while (info.box.scrollHeight > info.box.clientHeight + 1 && s > FIT_SCALE_MIN) {
    s -= FIT_SCALE_STEP;
    setVar(info.box, graphStyles.textScale, s.toFixed(2));
  }
}

/** What every card's title bar is positioned from in one pass: the window, and which card is growing to fill it. */
interface TitleFrame {
  readonly ctx: Ctx;
  readonly r: DOMRect;
  readonly focus: NodeView | null;
  /** How far the focused card has grown towards the window, eased, from 0 to 1. */
  readonly ip: number;
}

/** Where one card's title bar and picture sit while the card is zoomed. */
interface StripGeometry {
  readonly sh: number;
  readonly fs: number;
  readonly pad: number;
  readonly bottom: number;
  readonly ah: number;
  readonly title: SVGTextElement;
  /** The pin button's size in card units, or 0 while the zoom is too small for the button. */
  readonly pinSize: number;
  /** The right edge of the part of the card inside the window. */
  readonly visR: number;
}

/** Finds the card nearest the window's centre that the window is inside, and how far it has grown to fill the window. */
function findFocus(ctx: Ctx, r: Readonly<DOMRect>): { focus: NodeView | null; ip: number } {
  const t = ctx.view;
  const k = t.k;
  let focus: NodeView | null = null;
  if (k <= 1) return { focus, ip: 0 };
  /* the explanation arrives as the card grows from 60% to 85% of the window, in whichever direction it fills first */
  const ip = smoothstep(ramp(Math.max((NODEH * k) / r.height, (NODEW * k) / r.width), INFO_START, INFO_SPAN));
  if (ip > 0) {
    const cx = (r.width / 2 - t.x) / k;
    const cy = (r.height / 2 - t.y) / k;
    let best = 1e18;
    for (const n of ctx.nodes) {
      const dx = cx - (n.x + NODEW / 2);
      const dy = cy - (n.y + NODEH / 2);
      const d = dx * dx + dy * dy;
      if (Math.abs(dx) <= NODEW / 2 && Math.abs(dy) <= NODEH / 2 && d < best) {
        best = d;
        focus = n;
      }
    }
  }

  return { focus, ip };
}

/** Puts a pinned card's pin at the right end of the card's own title bar, and shortens the title to clear it. */
function placeStaticPin(ctx: Ctx, n: NodeView): void {
  const k = ctx.view.k;
  const pinUnits = pinScreenSize(k) / k;
  placeCardPin(ctx, n, ribbonPinPlace(k, { x: NODEW - TITLE_PADDING_MAX - pinUnits / 2, y: NODEH - STRIP / 2 }, true));
  /* the title starts one padding in, and keeps one clear of the pin and one of the card's edge */
  const room = NODEW - TITLE_PADDING_MAX - TITLE_PADDING_MAX - pinUnits - TITLE_PADDING_MAX;
  if (n.titleEstimate > room) {
    n.titleEl.setAttribute("textLength", String(room));
    n.titleEl.setAttribute("lengthAdjust", "spacingAndGlyphs");
  }
}

/** Sizes the card's picture and title bar for the window and sets the title, shortened to what is visible. */
function placeStrip(ctx: Ctx, n: NodeView, r: Readonly<DOMRect>): StripGeometry {
  const t = ctx.view;
  const k = t.k;
  const sx = n.x * k + t.x;
  const sy = n.y * k + t.y;
  const sh = Math.min(STRIP, MAXBAR / k);
  const fs = Math.min(TITLE_FONT_SIZE, MAXFONT / k);
  let pad = Math.min(TITLE_PADDING_MAX, TITLE_PADDING_SCREEN / k);
  const bottom = Math.max(sh + TITLE_BAR_MARGIN, Math.min(NODEH, (r.height - sy) / k));
  /* the title bar sticks to the window bottom; the picture never resizes at the window edge: it keeps its size and runs under the bar */
  const stripY = bottom - sh;
  const ah = NODEH - sh;
  n.artBg.setAttribute("x", "0");
  n.artBg.setAttribute("y", "0");
  n.artBg.setAttribute("width", String(NODEW));
  n.artBg.setAttribute("rx", "0");
  n.artBg.setAttribute("height", String(ah));
  setArtTransform(n, { x: 0, y: 0, w: NODEW, h: ah });
  n.stripBg.setAttribute("y", String(stripY));
  n.stripBg.setAttribute("height", String(sh));
  n.stripAccent.setAttribute("y", String(stripY));
  n.stripAccent.setAttribute("height", String(Math.min(ACCENT_HEIGHT, ACCENT_SCREEN_HEIGHT / k)));
  const visL = Math.max(0, -sx / k);
  const visR = Math.min(NODEW, (r.width - sx) / k);
  pad = Math.min(pad, (visR - visL) / TITLE_PADDING_VISIBLE_DIVISOR);
  const title = n.titleEl;
  /* above the close-up zoom the bar carries a pin button at its right end, and the title keeps clear of it */
  const pinSize = showsCardPins(ctx) ? CARD_PIN_SCREEN_SIZE / k : 0;
  /* the pin is part of the bar: always at its right end, pinned or not, and the title keeps clear of it. A pin that is not pinned fades in there as the zoom grows. */
  const pinned = ctx.pinnedNodes.has(n.id);
  const pinUnits = pinScreenSize(k) / k;
  const pinRoom = (pinUnits + pad) * (pinned ? 1 : pinReveal(k));
  const avail = Math.max(TITLE_MIN_AVAILABLE_WIDTH, visR - visL - 2 * pad - pinRoom);
  placeCardPin(ctx, n, ctx.lod >= LOD_CARDS ? ribbonPinPlace(k, { x: visR - pad - pinUnits / 2, y: stripY + sh / 2 }, pinned) : null);
  title.setAttribute("x", String(visL + pad));
  title.setAttribute("y", String(stripY + sh / 2 + TITLE_BASELINE_FACTOR * fs));
  title.style.fontSize = `${String(fs)}px`;
  /* a title that does not fit the visible part of the card is shortened with an ellipsis, never squashed */
  title.removeAttribute("textLength");
  const wfull = (n.titleEstimate * fs) / TITLE_FONT_SIZE;
  let want = n.label;
  if (wfull > avail) {
    const nc = Math.max(1, Math.floor((n.label.length * avail) / wfull) - 1);
    want = `${n.label.slice(0, nc).replace(/\s+$/, "")}…`;
  }
  if (title.textContent !== want) title.textContent = want;
  /* a sliver of card too narrow to hold even a few letters shows no title at all */
  title.style.display = avail * k < TITLE_MIN_SCREEN_WIDTH ? "none" : "";

  return { sh, fs, pad, bottom, ah, title, pinSize, visR };
}

/** Grows the focused card towards the window: its background, outline, title bar, heading, text and picture. */
function growFocus(frame: TitleFrame, n: NodeView, strip: StripGeometry): void {
  const { ctx, r, ip } = frame;
  const { sh, fs, pad, bottom, ah, title: T, pinSize, visR } = strip;
  const t = ctx.view;
  const k = t.k;
  const fo = n.info ?? buildInfo(ctx, n);
  if (ctx.lastFocus !== n) {
    ctx.lastFocus = n;
    ctx.shell.nodes.appendChild(n.el);
    followCard(n);
  }
  if (!n.artMoved) {
    fo.group.insertBefore(n.artBg, fo.fo);
    fo.group.insertBefore(n.art, fo.fo);
    n.artMoved = true;
  }
  fo.group.removeAttribute("display");
  n.el.setAttribute("role", MAXIMISED_CARD_ROLE);
  /* the card grows until it is the window; its contents are laid out for that window's own shape */
  const vw = r.width / k;
  const vh = r.height / k;
  const lx = -t.x / k - n.x;
  const ly = -t.y / k - n.y;
  const L = (a: number, b: number): number => a + (b - a) * ip;
  fo.background.setAttribute("display", "inline");
  fo.background.setAttribute("x", String(L(0, lx)));
  fo.background.setAttribute("y", String(L(0, ly)));
  fo.background.setAttribute("width", String(L(NODEW, vw)));
  fo.background.setAttribute("height", String(L(NODEH, vh)));
  fo.background.setAttribute("rx", String(ctx.cornerRadius * (1 - ip)));
  fo.background.setAttribute("stroke-opacity", String(1 - ip));
  /* the card's title bar rides on the bottom edge of the growing card, then dissolves into the title of the layout */
  const bx = L(0, lx);
  const bw = L(NODEW, vw);
  const bb = L(bottom, ly + vh);
  let bo = 1 - ramp(ip, BAR_DISSOLVE_START, BAR_DISSOLVE_SPAN);
  bo = smoothstep(bo); /* the bar dissolves; the title itself carries on */
  const bh = L(NODEH, vh);
  const by0 = L(0, ly);
  const sc0 = Math.min(bw / vw, bh / vh);
  const fr = fo.clipRect;
  const cr = ctx.cornerRadius * (1 - ip);
  fr.setAttribute("x", String(bx));
  fr.setAttribute("y", String(L(0, ly)));
  fr.setAttribute("width", String(bw));
  fr.setAttribute("height", String(L(NODEH, vh)));
  fr.setAttribute("rx", String(cr));
  n.stripGroup.setAttribute("clip-path", `url(#fc-${n.id})`);
  n.titleEl.setAttribute("clip-path", `url(#fc-${n.id})`);
  n.stripBg.setAttribute("x", String(bx));
  n.stripBg.setAttribute("width", String(bw));
  n.stripBg.setAttribute("y", String(bb - sh));
  n.stripBg.setAttribute("height", String(sh));
  n.stripAccent.setAttribute("x", String(bx));
  n.stripAccent.setAttribute("width", String(bw));
  n.stripAccent.setAttribute("y", String(bb - sh));
  /* until the card has grown to the window the whole layout is a miniature of it inside the card, so the picture never leaves the card */
  fo.fo.setAttribute("transform", `translate(${String(bx + bw / 2 - (vw / 2) * sc0)},${String(by0 + bh / 2 - (vh / 2) * sc0)}) scale(${String(sc0 / k)})`);
  if (fo.width !== r.width || fo.height !== r.height) {
    fo.width = r.width;
    fo.height = r.height;
    fo.fo.setAttribute("width", String(r.width));
    fo.fo.setAttribute("height", String(r.height));
  }
  const tp = ramp(ip, TEXT_FADE_START, TEXT_FADE_SPAN);
  fo.fo.setAttribute("display", "inline");
  fo.fo.setAttribute("opacity", String(smoothstep(tp)));
  /* one title element: it leaves the title bar and glides to where the layout holds the heading, growing as it goes */
  const hr = fo.heading.getBoundingClientRect();
  const hfs = (parseFloat(getComputedStyle(fo.heading).fontSize) * sc0) / k;
  const hx = (hr.left - r.left - t.x) / k - n.x;
  const hy = (hr.top + hr.height / 2 - r.top - t.y) / k - n.y;
  const qt = smoothstep(ramp(ip, HEADING_GLIDE_START, HEADING_GLIDE_SPAN));
  const tfs = fs + (hfs - fs) * qt;
  T.removeAttribute("textLength");
  const want2 = qt > 0 ? n.node.full : n.label;
  if (ip > TITLE_SWAP_PROGRESS && T.textContent !== want2) T.textContent = want2;
  T.style.display = "";
  T.style.fontSize = `${String(tfs)}px`;
  n.titleEl.setAttribute("x", String(bx + pad + (hx - (bx + pad)) * qt));
  n.titleEl.setAttribute("y", String(bb - sh / 2 + TITLE_BASELINE_FACTOR * fs + (hy + TITLE_BASELINE_FACTOR * tfs - (bb - sh / 2 + TITLE_BASELINE_FACTOR * fs)) * qt));
  n.stripGroup.style.opacity = String(bo);
  n.titleEl.style.opacity = "1";
  /* the pin button rides at the right end of the bar and dissolves with it; the maximised layout has its own beside the heading */
  placeCardPin(ctx, n, pinSize === 0 || bo <= 0 ? null : { x: L(visR, lx + vw) - pad - pinSize / 2, y: bb - sh / 2, opacity: bo, size: CARD_PIN_SCREEN_SIZE, live: true });
  const headingPinLive = tp > HEADING_PIN_LIVE;
  fo.pinButton.style.pointerEvents = headingPinLive ? "auto" : "none";
  fo.pinButton.tabIndex = headingPinLive ? 0 : -1;
  fitInfo(n, fo, r.width, r.height);
  glidePicture(frame, n, fo, ah);
}

/** The one picture glides from filling the card to wherever the layout holds its slot. */
function glidePicture(frame: TitleFrame, n: NodeView, fo: InfoView, ah: number): void {
  const { ctx, r, ip } = frame;
  const t = ctx.view;
  const k = t.k;
  const sr = fo.slot.getBoundingClientRect();
  const FX = (sr.left - r.left - t.x) / k - n.x;
  const FY = (sr.top - r.top - t.y) / k - n.y;
  const FW = sr.width / k;
  const FH = (FW * SLOT_ASPECT_HEIGHT) / SLOT_ASPECT_WIDTH;
  const ap = smoothstep(Math.min(1, ip / PICTURE_GLIDE_END));
  n.artBg.style.opacity = String(1 - ap);
  const LA = (a: number, b: number): number => a + (b - a) * ap;
  n.artBg.setAttribute("x", String(LA(0, FX)));
  n.artBg.setAttribute("y", String(LA(0, FY)));
  n.artBg.setAttribute("width", String(LA(NODEW, FW)));
  n.artBg.setAttribute("height", String(LA(ah, FH)));
  n.artBg.setAttribute("rx", String(LA(0, SLOT_RADIUS)));
  const q0 = artTransform(n, { x: 0, y: 0, w: NODEW, h: ah });
  const q1 = artTransform(n, { x: FX, y: FY, w: FW, h: FH });
  n.art.setAttribute("transform", `translate(${String(LA(q0.x, q1.x))},${String(LA(q0.y, q1.y))}) scale(${String(LA(q0.s, q1.s))})`);
}

/**
 * Leaves the picture of a card that is further than the prebuild margin outside the window out of the drawing, and puts it
 * back as the card comes within that margin. The browser lays out the whole drawing again on every zoom step, so what is
 * out of the drawing costs nothing. Only a change is written.
 */
function cullPicture(ctx: Ctx, n: NodeView, r: Readonly<DOMRect>): void {
  const t = ctx.view;
  const sx = n.x * t.k + t.x;
  const sy = n.y * t.k + t.y;
  const outside = sx + NODEW * t.k < -PICTURE_PREBUILD_MARGIN || sy + NODEH * t.k < -PICTURE_PREBUILD_MARGIN || sx > r.width + PICTURE_PREBUILD_MARGIN || sy > r.height + PICTURE_PREBUILD_MARGIN;
  if (outside === n.artCulled) return;
  n.artCulled = outside;
  if (outside) {
    n.art.setAttribute("display", "none");
    n.art.setAttribute("data-culled", "");
  } else {
    n.art.removeAttribute("display");
    n.art.removeAttribute("data-culled");
  }
}

/** Positions one card's title bar, or puts it back in the card when the card is off screen or not zoomed. */
function stickTitle(frame: TitleFrame, n: NodeView): void {
  const { ctx, r, focus } = frame;
  const t = ctx.view;
  const k = t.k;
  const sx = n.x * k + t.x;
  const sy = n.y * k + t.y;
  const onScreen = sx < r.width && sy < r.height && sx + NODEW * k > 0 && sy + NODEH * k > 0;
  const vis = k > 1 && onScreen;
  if (!vis) {
    /* below the zoom where the bar sticks it stays on the card, but a pinned card still carries its pin on it */
    if (onScreen && ctx.lod >= LOD_CARDS && ctx.pinnedNodes.has(n.id)) {
      n.stuck = true;
      stripBlank(n);
      placeStaticPin(ctx, n);

      return;
    }
    if (n.stuck) {
      n.stuck = false;
      stripBlank(n);
      placeCardPin(ctx, n, null);
    }

    return;
  }
  n.stuck = true;
  const strip = placeStrip(ctx, n, r);
  if (n === focus) growFocus(frame, n, strip);
}

/**
 * The card's own title strip is the only title element. It scales with the card, but its text (18 px) and bar
 * (30 px) stop growing as you zoom in, and it sticks to the bottom of the window when the card runs past the
 * window's bottom edge. The picture fills whatever is left above the strip, so everything changes continuously.
 */
export function stickTitles(ctx: Ctx): void {
  const r = cachedRect(ctx.shell.stage);
  ctx.focusProgress = 0;
  const { focus, ip } = findFocus(ctx, r);
  ctx.focusProgress = focus === null ? 0 : ip;
  ctx.focusNode = focus;
  syncMinimap(ctx, ctx.focusProgress > MINIMAP_MINIMISE_PROGRESS);
  const frame: TitleFrame = { ctx, r, focus, ip };
  for (const n of ctx.nodes) {
    if (n !== focus) infoOff(n);
    cullPicture(ctx, n, r);
    stickTitle(frame, n);
  }
}

/** Builds the pictures of cards that are close to the viewport, at the first level of detail that shows them. */
export function buildNearPictures(ctx: Ctx): void {
  const t = ctx.view;
  const k = t.k;
  const r = cachedRect(ctx.shell.stage);
  for (const n of ctx.nodes) {
    if (n.built) continue;
    const sx = n.x * k + t.x;
    const sy = n.y * k + t.y;
    if (sx + NODEW * k < -PICTURE_PREBUILD_MARGIN || sy + NODEH * k < -PICTURE_PREBUILD_MARGIN || sx > r.width + PICTURE_PREBUILD_MARGIN || sy > r.height + PICTURE_PREBUILD_MARGIN) continue;
    n.built = true;
    n.art.innerHTML = renderVisual(n.id);
    measureArt(n, k);
  }
}
