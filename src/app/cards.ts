import { assignInlineVars } from "@vanilla-extract/dynamic";
import { categories } from "../data/categories.ts";
import { prose } from "../data/prose.ts";
import { references } from "../data/references.ts";
import { years } from "../data/years.ts";
import { NODEH, NODEW } from "../layout/constants.ts";
import { caption, renderVisual } from "../visuals/render.ts";
import { detailVisible, fillClass, visualRoot } from "../visuals/visuals.css.ts";
import * as graphStyles from "../styles/graph.css.ts";
import * as states from "../styles/states.css.ts";
import { htmlElement, svgElement } from "./dom.ts";
import { select } from "./selection.ts";
import type { Shell } from "./shell.ts";
import type { GraphNode } from "../graph/graph.ts";
import type { Box, Ctx, InfoView, NodeView } from "./types.ts";

/** Height of a card's title bar. */
export const STRIP = 22;
/** The title bar's text and bar stop growing at these sizes as you zoom in. */
export const MAXFONT = 18;
export const MAXBAR = 30;

/** Sets a custom property declared with `createVar` on an element's inline style. */
export function setVar(element: HTMLElement | SVGElement, variable: string, value: string): void {
  for (const [name, v] of Object.entries(assignInlineVars({ [variable]: value }))) element.style.setProperty(name, v);
}

/** How the overview titles are drawn: one font size for every title, and each title's wrapped lines. */
export interface OverviewText {
  readonly fontSize: number;
  readonly lines: ReadonlyMap<string, readonly string[]>;
}

/** Creates the svg elements of one concept card, its overview title and its minimap block. */
export function createNodeView(
  shell: Shell,
  overviewGroup: SVGGElement,
  overview: OverviewText,
  node: GraphNode,
  x: number,
  y: number,
): NodeView {
  const id = node.id;
  const label = node.label;
  const colour = categories[node.area].colour;
  const g = svgElement(
    "g",
    {
      transform: `translate(${x},${y})`,
      tabindex: "0",
      role: "button",
      "aria-label": `${label}, ${categories[node.area].name}`,
      "data-id": id,
    },
    shell.nodes,
  );
  g.setAttribute("class", graphStyles.node);
  const bodyEl = svgElement("rect", { width: NODEW, height: NODEH, rx: 9 }, g);
  bodyEl.setAttribute("class", graphStyles.nodeBody);
  const artClip = svgElement("g", { "clip-path": "url(#cardclip)" }, g);
  const artBg = svgElement("rect", { width: NODEW, height: NODEH - STRIP }, artClip);
  artBg.setAttribute("class", `${fillClass.bg} ${graphStyles.nodePictureBackground}`);
  const art = svgElement(
    "g",
    {
      transform: `translate(${(NODEW - (320 * (NODEH - STRIP)) / 180) / 2},0) scale(${(NODEH - STRIP) / 180})`,
    },
    artClip,
  );
  art.setAttribute("class", `${graphStyles.nodePicture} ${visualRoot}`);
  setVar(g, graphStyles.accent, colour);
  const stripGroup = svgElement("g", { "clip-path": "url(#cardclip)" }, g);
  stripGroup.setAttribute("class", graphStyles.nodeStripGroup);
  const stripBg = svgElement("rect", { x: 0, y: NODEH - STRIP, width: NODEW, height: STRIP }, stripGroup);
  stripBg.setAttribute("class", graphStyles.nodeStrip);
  const stripAccent = svgElement("rect", { x: 0, y: NODEH - STRIP, width: NODEW, height: 2.5, fill: colour }, stripGroup);
  const avail = NODEW - 18;
  const estimate = label.length * 6.3;
  const titleEl = svgElement(
    "text",
    { x: 10, y: NODEH - STRIP / 2 + 1.5, "dominant-baseline": "central", "clip-path": "url(#cardclip)" },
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
      transform: `translate(${x + NODEW / 2},${y + NODEH / 2})`,
    },
    overviewGroup,
  );
  overviewLabel.setAttribute("class", graphStyles.overviewLabel);
  const count = lines.length;
  lines.forEach((line, i) => {
    const tspan = svgElement(
      "tspan",
      { x: 0, y: ((i - (count - 1) / 2) * 1.12 * overview.fontSize + 0.35 * overview.fontSize).toFixed(1) },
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
    stripGroup,
    stripBg,
    stripAccent,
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

/** The drawing's own extent, labels included, so the picture can be centred on both axes and fill its space rather than sit on a fixed 320x180 canvas. */
export function measureArt(n: NodeView): void {
  const a = n.art;
  const bg = a.firstChild;
  if (!(bg instanceof SVGElement)) throw new Error(`Picture of ${n.id} has no background`);
  bg.style.display = "none";
  a.classList.add(detailVisible);
  const b = a.getBBox();
  if (b.width > 4 && b.height > 4) {
    const pd = 6;
    n.contentBox = { x: b.x - pd, y: b.y - pd, w: b.width + 2 * pd, h: b.height + 2 * pd };
  }
  bg.style.display = "none"; /* the card's own backdrop rectangle already fills the region */
  a.classList.remove(detailVisible);
}

/** Transform that centres the drawing's content in a region and scales it to fill, without blowing up sparse drawings. */
export function artTransform(n: NodeView, rx: number, ry: number, rw: number, rh: number): { x: number; y: number; s: number } {
  const c: Box = n.contentBox ?? { x: 0, y: 0, w: 320, h: 180 };
  const ix = 6;
  const iy = 5;
  const aw = rw - 2 * ix;
  const ah2 = rh - 2 * iy;
  const base = Math.min(rw / 320, rh / 180);
  const sc = Math.min(aw / c.w, ah2 / c.h, base * 1.5);
  return { x: rx + rw / 2 - (c.x + c.w / 2) * sc, y: ry + rh / 2 - (c.y + c.h / 2) * sc, s: sc };
}

function setArtTransform(n: NodeView, rx: number, ry: number, rw: number, rh: number): void {
  const q = artTransform(n, rx, ry, rw, rh);
  n.art.setAttribute("transform", `translate(${q.x},${q.y}) scale(${q.s})`);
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
  }
}

function stripBlank(n: NodeView): void {
  n.artBg.setAttribute("height", String(NODEH - STRIP));
  setArtTransform(n, 0, 0, NODEW, NODEH - STRIP);
  n.stripBg.setAttribute("y", String(NODEH - STRIP));
  n.stripBg.setAttribute("height", String(STRIP));
  n.stripAccent.setAttribute("y", String(NODEH - STRIP));
  n.stripAccent.setAttribute("height", "2.5");
  n.titleEl.setAttribute("x", "10");
  n.titleEl.setAttribute("y", String(NODEH - STRIP / 2 + 1.5));
  n.titleEl.style.fontSize = "";
  if (n.titleEl.textContent !== n.label) n.titleEl.textContent = n.label;
  n.titleEl.style.display = "";
  if (n.titleEstimate > NODEW - 18) {
    n.titleEl.setAttribute("textLength", String(NODEW - 18));
    n.titleEl.setAttribute("lengthAdjust", "spacingAndGlyphs");
  } else n.titleEl.removeAttribute("textLength");
}

/** Builds a card's maximised layout: the picture's slot, the caption, the area, the year, the heading, the prose and the sources. */
function buildInfo(ctx: Ctx, n: NodeView): InfoView {
  const fo = svgElement("foreignObject", { x: 0, y: 0, width: 100, height: 100, opacity: 0, display: "none" });
  const box = htmlElement("div", { xmlns: "http://www.w3.org/1999/xhtml" });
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
  const text = caption(n.id);
  if (text) {
    const cap = htmlElement("p", {}, [text]);
    cap.classList.add(graphStyles.infoCaption);
    left.appendChild(cap);
  }
  const category = categories[n.area];
  const dot = htmlElement("span");
  dot.classList.add(graphStyles.infoAreaDot);
  dot.style.background = category.colour;
  const cat = htmlElement("div", {}, [dot, category.name]);
  cat.classList.add(graphStyles.infoArea);
  /* when the idea first appeared, with who introduced it on hover; "c." where no single date exists */
  const yr = years[n.id];
  if (yr) {
    const ys = htmlElement("span", {}, [`· ${yr[1] ? "c. " : ""}${yr[0]}`]);
    ys.classList.add(graphStyles.infoYear);
    ys.title = yr[2];
    cat.appendChild(ys);
  }
  right.appendChild(cat);
  const heading = htmlElement("h2", {}, [n.node.full]); /* only holds the title's place: the card's own title glides here */
  heading.classList.add(graphStyles.infoHeading);
  right.appendChild(heading);
  /* the description is prose in which each prerequisite and dependant is woven into the argument as a link: [[id|text]] */
  const links = new Map<string, HTMLAnchorElement>();
  const link = (i: string, txt: string): HTMLAnchorElement => {
    const a = htmlElement("a", { href: `#${i}` }, [txt]);
    a.classList.add(graphStyles.conceptLink, n.node.deps.includes(i) ? states.pre : states.post);
    const target = ctx.nodeById.get(i);
    if (target) setVar(a, graphStyles.accent, categories[target.area].colour);
    a.addEventListener("pointerdown", (ev) => ev.stopPropagation());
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
    const a = htmlElement("a", { href, target: "_blank", rel: "noopener noreferrer" }, [text]);
    a.classList.add(graphStyles.externalLink);
    if (title) a.title = title;
    a.addEventListener("pointerdown", (ev) => ev.stopPropagation());
    a.addEventListener("click", (ev) => ev.stopPropagation());
    return a;
  };
  const row = (label: string, anchor: HTMLAnchorElement): HTMLSpanElement => {
    const b = htmlElement("b", {}, [label]);
    b.classList.add(graphStyles.infoRefLabel);
    const span = htmlElement("span", {}, [b, anchor]);
    span.classList.add(graphStyles.infoRef);
    return span;
  };
  if (rf) {
    if (rf.paper) rows.push(row("Paper", ext(rf.paper.url, `${rf.paper.authors} (${rf.paper.year})`, rf.paper.title)));
    if (rf.wiki) rows.push(row("Wikipedia", ext(`https://en.wikipedia.org/wiki/${encodeURIComponent(rf.wiki.replace(/ /g, "_"))}`, rf.wiki)));
    if (rf.simple) rows.push(row("Simple English", ext(`https://simple.wikipedia.org/wiki/${encodeURIComponent(rf.simple.replace(/ /g, "_"))}`, rf.simple)));
  }
  if (rows.length) {
    const rr = htmlElement("p", {}, rows);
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
  const key = `${w}x${hgt}`;
  if (info.fitKey === key) return;
  info.fitKey = key;
  let s = 1;
  setVar(info.box, graphStyles.textScale, "1");
  info.box.classList.toggle(states.portrait, w < hgt);
  while (info.box.scrollHeight > info.box.clientHeight + 1 && s > 0.5) {
    s -= 0.04;
    setVar(info.box, graphStyles.textScale, s.toFixed(2));
  }
}

/**
 * The card's own title strip is the only title element. It scales with the card, but its text (18 px) and bar
 * (30 px) stop growing as you zoom in, and it sticks to the bottom of the window when the card runs past the
 * window's bottom edge. The picture fills whatever is left above the strip, so everything changes continuously.
 */
export function stickTitles(ctx: Ctx): void {
  const t = ctx.view;
  const k = t.k;
  const r = ctx.shell.stage.getBoundingClientRect();
  const on = k > 1;
  let focus: NodeView | null = null;
  let ip = 0;
  ctx.focusProgress = 0;
  /* the explanation arrives as the card grows from 60% to 85% of the window, in whichever direction it fills first */
  if (on) {
    ip = Math.min(1, Math.max(0, (Math.max((NODEH * k) / r.height, (NODEW * k) / r.width) - 0.6) / 0.25));
    ip = ip * ip * (3 - 2 * ip);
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
  }
  ctx.focusProgress = focus ? ip : 0;
  ctx.focusNode = focus;
  const miniEl = ctx.shell.minimap;
  miniEl.style.opacity = ctx.focusProgress > 0.5 ? "0" : "";
  miniEl.style.pointerEvents = ctx.focusProgress > 0.5 ? "none" : "";
  for (const n of ctx.nodes) {
    if (n !== focus) infoOff(n);
    const sx = n.x * k + t.x;
    const sy = n.y * k + t.y;
    const vis = on && sx < r.width && sy < r.height && sx + NODEW * k > 0 && sy + NODEH * k > 0;
    if (!vis) {
      if (n.stuck) {
        n.stuck = false;
        stripBlank(n);
      }
      continue;
    }
    n.stuck = true;
    const sh = Math.min(STRIP, MAXBAR / k);
    const fs = Math.min(12, MAXFONT / k);
    let pad = Math.min(10, 26 / k);
    const bottom = Math.max(sh + 4, Math.min(NODEH, (r.height - sy) / k));
    /* the title bar sticks to the window bottom; the picture never resizes at the window edge: it keeps its size and runs under the bar */
    const stripY = bottom - sh;
    const ah = NODEH - sh;
    n.artBg.setAttribute("x", "0");
    n.artBg.setAttribute("y", "0");
    n.artBg.setAttribute("width", String(NODEW));
    n.artBg.setAttribute("rx", "0");
    n.artBg.setAttribute("height", String(ah));
    setArtTransform(n, 0, 0, NODEW, ah);
    n.stripBg.setAttribute("y", String(stripY));
    n.stripBg.setAttribute("height", String(sh));
    n.stripAccent.setAttribute("y", String(stripY));
    n.stripAccent.setAttribute("height", String(Math.min(2.5, 3 / k)));
    const visL = Math.max(0, -sx / k);
    const visR = Math.min(NODEW, (r.width - sx) / k);
    pad = Math.min(pad, (visR - visL) / 10);
    const T = n.titleEl;
    const avail = Math.max(10, visR - visL - 2 * pad);
    T.setAttribute("x", String(visL + pad));
    T.setAttribute("y", String(stripY + sh / 2 + 0.125 * fs));
    T.style.fontSize = `${fs}px`;
    /* a title that does not fit the visible part of the card is shortened with an ellipsis, never squashed */
    T.removeAttribute("textLength");
    const wfull = (n.titleEstimate * fs) / 12;
    let want = n.label;
    if (wfull > avail) {
      const nc = Math.max(1, Math.floor((n.label.length * avail) / wfull) - 1);
      want = `${n.label.slice(0, nc).replace(/\s+$/, "")}…`;
    }
    if (T.textContent !== want) T.textContent = want;
    /* a sliver of card too narrow to hold even a few letters shows no title at all */
    T.style.display = avail * k < 44 ? "none" : "";
    if (n === focus) {
      const fo = n.info ?? buildInfo(ctx, n);
      if (ctx.lastFocus !== n) {
        ctx.lastFocus = n;
        ctx.shell.nodes.appendChild(n.el);
      }
      if (!n.artMoved) {
        fo.group.insertBefore(n.artBg, fo.fo);
        fo.group.insertBefore(n.art, fo.fo);
        n.artMoved = true;
      }
      fo.group.removeAttribute("display");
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
      let bo = 1 - Math.min(1, Math.max(0, (ip - 0.15) / 0.22));
      bo = bo * bo * (3 - 2 * bo); /* the bar dissolves; the title itself carries on */
      const bh = L(NODEH, vh);
      const by0 = L(0, ly);
      const sc0 = Math.min(bw / vw, bh / vh);
      const sc = sc0;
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
      fo.fo.setAttribute("transform", `translate(${bx + bw / 2 - (vw / 2) * sc},${by0 + bh / 2 - (vh / 2) * sc}) scale(${sc / k})`);
      if (fo.width !== r.width || fo.height !== r.height) {
        fo.width = r.width;
        fo.height = r.height;
        fo.fo.setAttribute("width", String(r.width));
        fo.fo.setAttribute("height", String(r.height));
      }
      const tp = Math.min(1, Math.max(0, (ip - 0.68) / 0.27));
      fo.fo.setAttribute("display", "inline");
      fo.fo.setAttribute("opacity", String(tp * tp * (3 - 2 * tp)));
      /* one title element: it leaves the title bar and glides to where the layout holds the heading, growing as it goes */
      const hr = fo.heading.getBoundingClientRect();
      const hfs = (parseFloat(getComputedStyle(fo.heading).fontSize) * sc0) / k;
      const hx = (hr.left - r.left - t.x) / k - n.x;
      const hy = (hr.top + hr.height / 2 - r.top - t.y) / k - n.y;
      let qt = Math.min(1, Math.max(0, (ip - 0.42) / 0.43));
      qt = qt * qt * (3 - 2 * qt);
      const tfs = fs + (hfs - fs) * qt;
      T.removeAttribute("textLength");
      const want2 = qt > 0 ? n.node.full : n.label;
      if (ip > 0.02 && T.textContent !== want2) T.textContent = want2;
      T.style.display = "";
      T.style.fontSize = `${tfs}px`;
      n.titleEl.setAttribute("x", String(bx + pad + (hx - (bx + pad)) * qt));
      n.titleEl.setAttribute("y", String(bb - sh / 2 + 0.125 * fs + (hy + 0.125 * tfs - (bb - sh / 2 + 0.125 * fs)) * qt));
      n.stripGroup.style.opacity = String(bo);
      n.titleEl.style.opacity = "1";
      fitInfo(n, fo, r.width, r.height);
      /* the one picture glides from filling the card to wherever the layout holds its slot */
      const sr = fo.slot.getBoundingClientRect();
      const FX = (sr.left - r.left - t.x) / k - n.x;
      const FY = (sr.top - r.top - t.y) / k - n.y;
      const FW = sr.width / k;
      const FH = (FW * 9) / 16;
      let ap = Math.min(1, ip / 0.75);
      ap = ap * ap * (3 - 2 * ap);
      n.artBg.style.opacity = String(1 - ap);
      const LA = (a: number, b: number): number => a + (b - a) * ap;
      n.artBg.setAttribute("x", String(LA(0, FX)));
      n.artBg.setAttribute("y", String(LA(0, FY)));
      n.artBg.setAttribute("width", String(LA(NODEW, FW)));
      n.artBg.setAttribute("height", String(LA(ah, FH)));
      n.artBg.setAttribute("rx", String(LA(0, 2)));
      const q0 = artTransform(n, 0, 0, NODEW, ah);
      const q1 = artTransform(n, FX, FY, FW, FH);
      n.art.setAttribute("transform", `translate(${LA(q0.x, q1.x)},${LA(q0.y, q1.y)}) scale(${LA(q0.s, q1.s)})`);
    }
  }
}

/** Builds the pictures of cards that are close to the viewport, at the first level of detail that shows them. */
export function buildNearPictures(ctx: Ctx): void {
  const t = ctx.view;
  const k = t.k;
  const r = ctx.shell.stage.getBoundingClientRect();
  const m = 240;
  for (const n of ctx.nodes) {
    if (n.built) continue;
    const sx = n.x * k + t.x;
    const sy = n.y * k + t.y;
    if (sx + NODEW * k < -m || sy + NODEH * k < -m || sx > r.width + m || sy > r.height + m) continue;
    n.built = true;
    n.art.innerHTML = renderVisual(n.id);
    measureArt(n);
  }
}
