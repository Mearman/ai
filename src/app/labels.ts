import { categories } from "../data/categories.ts";
import { NODEH, NODEW } from "../layout/constants.ts";
import type { Point } from "../layout/types.ts";
import * as graphStyles from "../styles/graph.css.ts";
import * as states from "../styles/states.css.ts";
import { setVar } from "./cards.ts";
import { htmlElement } from "./dom.ts";
import { elementAt } from "./lists.ts";
import { smoothstep } from "./motion.ts";
import { select } from "./selection.ts";
import type { Chip, Ctx, Dock, EdgeView, Exit, NodeView, Rect } from "./types.ts";
import { cachedRect } from "./rect-cache.ts";

/** The height of a chip. */
const EH = 24;

/** The gap between two chips in a row. */
const GAP = 5;

/** How long a chip takes to glide to a new position, and to morph between its card and its chip shape, in milliseconds. */
const GLIDE = 280;
const MORPH = 260;

/** A chip that has to move further than this in one step glides instead of jumping. */
const GLIDE_DISTANCE = 80;

/** A chip morphing in becomes fully opaque after the first third of the morph, and a dimmed chip is this opaque. */
const CHIP_FADE_IN_RATE = 3;
const DIMMED_CHIP_OPACITY = 0.2;

/** The chip's text fades in from this morph progress, at this rate. */
const CHIP_CONTENT_START = 0.55;
const CHIP_CONTENT_RATE = 2.5;

/** Chips appear only above this zoom, and the ones for every edge only above the second. */
const CHIPS_MIN_ZOOM = 0.6;
const ALL_CHIPS_MIN_ZOOM = 1.3;

/** A maximised card docks the chips into its text between these fractions of its growth, and has no chips beyond the second. */
const DOCK_START = 0.5;
const DOCK_SPAN = 0.4;
const DOCKED_PROGRESS = 0.9;

/** The widest a chip against a side of the window is, and the widest and default width of a chip that appears at a card's edge. */
const SIDE_CHIP_MAX_WIDTH = 230;
const ARRIVAL_CHIP_MAX_WIDTH = 170;
const ARRIVAL_CHIP_DEFAULT_WIDTH = 120;

/** How fast an arriving chip's own opacity rises with the dock's progress. */
const ARRIVAL_RATE = 5;

/** What is added to a chip's measured width for its padding. */
const CHIP_WIDTH_ALLOWANCE = 8;

/** Chips against a side of the window keep this far apart beyond their height. */
const SIDE_CHIP_SPACING = 4;

/** The room chips keep from the window's edges, and from each other in a column. */
const CHIP_EDGE_MARGIN = 8;
const CHIP_STACK_GAP = 3;

/** Chips in a row keep this far from the top and bottom of the window, and a second row sits this far inside the first. */
const ROW_MARGIN = 10;
const ROW_GAP = 4;

/** A chip's centre is kept this far from the window's left and right edges. */
const CHIP_CENTRE_MARGIN = 12;

/** Chips against the sides keep this far from the window's edge, and this far below the floating controls. */
const SIDE_CHIP_INSET = 4;
const HUD_CLEARANCE = 12;
const HUD_VERTICAL_CLEARANCE = 4;

/** Below this many pixels from the top, a chip on the right side clears the zoom buttons, which it keeps this far in from the edge. */
const ZOOM_CONTROLS_BOTTOM = 182;
const ZOOM_CONTROLS_CLEARANCE = 72;

/** A window with less than this much room beside the floating title bar puts the top row below it, with this much room. */
const TITLE_BAR_MIN_ROOM = 380;
const TITLE_BAR_ROW_GAP = 8;

/** The top row stops this far from the window's right edge, which the zoom buttons cover. */
const TOP_ROW_RIGHT_RESERVE = 70;

/** The least width a chip is narrowed to when it is cramped, and the width below which a chip is dropped as unreadable. */
const MIN_CHIP_WIDTH = 60;
const READABLE_CHIP_WIDTH = 96;

/** A chip's edge crossing is treated as covered by a chip when it lies within this many pixels of the chip's own edge. */
const LABELLED_EDGE_TOLERANCE = 3;

/** Another edge within this many pixels of a chip's own edge does not limit its width. */
const OWN_EDGE_TOLERANCE = 2.5;

/** The parameter along a line beyond which a crossing with the window is not on the line's segment, so it is never taken first. */
const FIRST_CROSSING_LIMIT = 2;

/** Larger than any pixel distance in the window. */
const FAR = 1e9;

/** A chip further than this from its edge's centre is narrowed, and not below this width, instead of being slid. */
const OFF_CENTRE_TOLERANCE = 10;
const NARROWED_MIN_WIDTH = 110;

/** The layout of a focused card keeps at least this many pixels clear at the top and bottom, and this many more beyond the chip rows. */
const FOCUS_PAD_MIN = 76;
const FOCUS_PAD_EXTRA = 14;

/** Chips are set in this many rows along the top or the bottom of the window. */
const ROW_COUNT = 2;

type Group = "up" | "down";

type ChipClass = "pre" | "post" | "";

interface Candidate {
  readonly id: string;
  cls: ChipClass;
  lit: boolean;
  readonly pts: Exit[];
  readonly pr: number;
}

interface Placed {
  readonly id: string;
  readonly cls: ChipClass;
  readonly lit: boolean;
  readonly pr: number;
  readonly grp: Group;
  readonly X: Exit;
  readonly chip: Chip;
  w: number;
  xm: number;
  row: number;
  room: number;
}

/** The window one pass of the edge labels is placed in, and the selection they follow. */
interface LabelFrame {
  readonly ctx: Ctx;
  /** The selected concept: hovering never moves the labels, only a selection changes which are shown. */
  readonly selected: string | null;
  readonly ancestors: ReadonlySet<string> | null;
  readonly descendants: ReadonlySet<string> | null;
  readonly width: number;
  readonly height: number;
  readonly stage: DOMRect;
  /** The keys of the chips shown in this pass. */
  readonly shown: Set<string>;
}

/** The floating controls' box, relative to the stage. */
interface HudBox {
  readonly top: number;
  readonly bottom: number;
  readonly right: number;
}

/** Where a chip is placed: its left edge and top, and its width. */
interface ChipPlacement {
  readonly x: number;
  readonly y: number;
  readonly w: number;
}

/** Gives a chip its state classes. */
function setChipClasses(chip: Chip, cls: ChipClass): void {
  chip.el.className = cls === "" ? graphStyles.label : `${graphStyles.label} ${cls === "pre" ? states.pre : states.post}`;
}

/** The chip for a concept in the up (needed) or down (needed by) group, created the first time it is wanted. */
function chipFor(ctx: Ctx, group: Group, id: string): Chip {
  const key = group + id;
  const existing = ctx.chips.get(key);
  if (existing !== undefined) return existing;
  const m = ctx.nodeById.get(id);
  if (m === undefined) throw new Error(`Unknown concept ${id}`);
  const d = htmlElement("div");
  d.className = graphStyles.label;
  const dot = htmlElement("span");
  dot.classList.add(graphStyles.labelDot);
  dot.style.background = categories[m.area].colour;
  const ar = htmlElement("i", { children: [group === "up" ? "↑" : "↓"] });
  const tx = htmlElement("span", { children: [m.label] });
  tx.classList.add(graphStyles.labelText);
  d.append(ar, dot, tx);
  d.title = m.label;
  d.onclick = (ev) => {
    ev.stopPropagation();
    select(ctx, id);
  };
  d.addEventListener("pointerdown", (ev) => {
    ev.stopPropagation();
  });
  ctx.shell.labels.appendChild(d);
  d.style.display = "flex";
  const naturalWidth = Math.ceil(d.offsetWidth) + CHIP_WIDTH_ALLOWANCE;
  d.style.display = "none";
  const chip: Chip = {
    el: d,
    id,
    naturalWidth,
    morph: undefined,
    time: undefined,
    want: false,
    dim: false,
    animating: false,
    targetX: undefined,
    targetY: undefined,
    targetWidth: undefined,
    offsetX: undefined,
    offsetY: undefined,
    offsetWidth: undefined,
    glideStart: undefined,
    placedX: 0,
    placedY: 0,
    placedWidth: 0,
    drawnWidth: undefined,
  };
  ctx.chips.set(key, chip);

  return chip;
}

/** Where the line from `inner` (inside a `W` by `H` window) to `outer` leaves the window, or null if it does not. */
function exitPoint(inner: Point, outer: Point, W: number, H: number): Exit | null {
  const [ix, iy] = inner;
  const [ox, oy] = outer;
  const dx = ox - ix;
  const dy = oy - iy;
  const crossings: (readonly [number, Exit["side"]])[] = [];
  if (dx < 0) crossings.push([(0 - ix) / dx, "left"]);
  if (dx > 0) crossings.push([(W - ix) / dx, "right"]);
  if (dy < 0) crossings.push([(0 - iy) / dy, "top"]);
  if (dy > 0) crossings.push([(H - iy) / dy, "bottom"]);
  let best: { readonly t: number; readonly side: Exit["side"] } | null = null;
  for (const [tt, side] of crossings) if (tt >= 0 && tt < (best?.t ?? FIRST_CROSSING_LIMIT)) best = { t: tt, side };
  if (best === null || best.t > 1) return null;

  return { x: ix + dx * best.t, y: iy + dy * best.t, side: best.side };
}

/**
 * A chip is the concept's own card, shrunk into a label: it grows out of the card's rectangle as the card leaves the
 * window and shrinks back into it as the card returns (m runs 0 = the card, 1 = the chip). While m is below 1 the
 * card's rectangle is read live, so the chip stays attached to the card as it moves.
 */
function chipDraw(ctx: Ctx, d: Chip, now: number): void {
  const t = ctx.view;
  const k = t.k;
  const n = ctx.nodeById.get(d.id);
  if (n === undefined) throw new Error(`Unknown concept ${d.id}`);
  const st = now - (d.time ?? now);
  d.time = now;
  let m = d.morph ?? 0;
  m = Math.max(0, Math.min(1, m + (d.want ? st : -st) / MORPH));
  d.morph = m;
  const style = d.el.style;
  if (m <= 0 && !d.want) {
    style.display = "none";
    d.targetX = undefined;
    d.time = undefined;
    d.animating = false;

    return;
  }
  let e = smoothstep(m);
  const nw = NODEW * k;
  const nh = NODEH * k;
  let nx = n.x * k + t.x;
  let ny = n.y * k + t.y;
  const r0 = cachedRect(ctx.shell.stage);
  nx = Math.max(-r0.width - nw, Math.min(2 * r0.width, nx));
  ny = Math.max(-r0.height - nh, Math.min(2 * r0.height, ny));
  const px = d.placedX;
  const pw = d.placedWidth;
  /* a chip only morphs into / out of its card when that card is in view; otherwise it simply fades where it stands */
  const nsx = n.x * k + t.x;
  const nsy = n.y * k + t.y;
  if (!(nsx < r0.width && nsy < r0.height && nsx + nw > 0 && nsy + nh > 0)) e = 1;
  let X = nx + (px - nx) * e;
  let Y = ny + (d.placedY - ny) * e;
  let Wd = nw + (pw - nw) * e;
  let Hd = nh + (EH - nh) * e;
  style.display = "flex";
  style.transform = `translate(${X.toFixed(1)}px,${Y.toFixed(1)}px)`;
  d.drawnWidth = pw;
  style.width = `${Wd.toFixed(1)}px`;
  style.height = `${Hd.toFixed(1)}px`;
  let op = Math.min(1, m * CHIP_FADE_IN_RATE) * (d.dim ? DIMMED_CHIP_OPACITY : 1);
  /* a maximised card's neighbours are links inside its text: the chips travel to where those links will appear and dissolve there */
  const dock = ctx.dock;
  if (dock !== null) {
    const rc = dock.rects.get(d.id);
    const pe = smoothstep(dock.p);
    const arrival = dock.arrival?.get(d.id);
    if (arrival !== undefined) op *= arrival;
    if (rc === undefined) op *= 1 - dock.p;
    else {
      X += (rc.x - X) * pe;
      Y += (rc.y - Y) * pe;
      Wd += (rc.w - Wd) * pe;
      Hd += (rc.h - Hd) * pe;
      op *= 1 - pe * pe;
    }
    style.transform = `translate(${X.toFixed(1)}px,${Y.toFixed(1)}px)`;
    style.width = `${Wd.toFixed(1)}px`;
    style.height = `${Hd.toFixed(1)}px`;
  }
  style.opacity = op.toFixed(2);
  setVar(d.el, graphStyles.labelContent, (e >= 1 ? 1 : Math.max(0, Math.min(1, (m - CHIP_CONTENT_START) * CHIP_CONTENT_RATE))).toFixed(2));
  d.animating = d.want ? m < 1 : m > 0;
}

/**
 * A chip follows its edge exactly; when the edge's exit point jumps (a run of the edge crosses the window border),
 * the chip glides from where it was to where it now belongs instead of popping.
 */
function placeChip(ctx: Ctx, d: Chip, { x, y, w }: ChipPlacement): void {
  const now = performance.now();
  let f0 = d.glideStart === undefined ? 0 : Math.max(0, 1 - (now - d.glideStart) / GLIDE);
  if (
    d.targetX !== undefined &&
    d.targetY !== undefined &&
    (Math.hypot(x - d.targetX, y - d.targetY) > GLIDE_DISTANCE ||
      (ctx.glideAll && (Math.hypot(x - d.targetX, y - d.targetY) > 1 || Math.abs(w - (d.targetWidth ?? w)) > 1)))
  ) {
    const e0 = smoothstep(f0);
    d.offsetX = d.targetX + (d.offsetX ?? 0) * e0 - x;
    d.offsetY = d.targetY + (d.offsetY ?? 0) * e0 - y;
    d.offsetWidth = (d.drawnWidth ?? w) - w;
    d.glideStart = now;
    f0 = 1;
  }
  d.targetWidth = w;
  d.targetX = x;
  d.targetY = y;
  const e = smoothstep(f0);
  d.placedX = x + (d.offsetX ?? 0) * e;
  d.placedY = y + (d.offsetY ?? 0) * e;
  d.placedWidth = w + (d.offsetWidth ?? 0) * e;
  d.want = true;
  chipDraw(ctx, d, now);
  if (f0 > 0) d.animating = true;
}

function edgePoints(ctx: Ctx, e: EdgeView): readonly Point[] | null {
  return ctx.mode === "time" ? e.timelinePoints : e.route.points;
}

/** Whether `e` lies inside the selection's ancestors (`inA`) or descendants (`inD`). */
function selectionRelation(
  e: EdgeView,
  f: string,
  A: ReadonlySet<string>,
  D: ReadonlySet<string>,
): { inA: boolean; inD: boolean } {
  const inA = (e.edge.to === f || A.has(e.edge.to)) && (e.edge.from === f || A.has(e.edge.from));
  const inD = (e.edge.from === f || D.has(e.edge.from)) && (e.edge.to === f || D.has(e.edge.to));

  return { inA, inD };
}

/** The class an edge's chips take from the selection, and whether the edge belongs to it. */
function litState(frame: LabelFrame, e: EdgeView): { cls: ChipClass; lit: boolean } {
  const { selected: f, ancestors: A, descendants: D } = frame;
  if (f === null || A === null || D === null) return { cls: "", lit: true };
  const { inA, inD } = selectionRelation(e, f, A, D);

  return { cls: inA ? "pre" : inD ? "post" : "", lit: inA || inD };
}

/** Whether a card is at least partly inside the window. */
function isOnScreen(frame: LabelFrame, n: NodeView): boolean {
  const t = frame.ctx.view;
  const k = t.k;
  const sx = n.x * k + t.x;
  const sy = n.y * k + t.y;

  return sx < frame.width && sy < frame.height && sx + NODEW * k > 0 && sy + NODEH * k > 0;
}

/** The point `j` of a route, in window pixels. */
function screenPoint(ctx: Ctx, route: readonly Point[], j: number): Point {
  const p = elementAt(route, j);
  const t = ctx.view;

  return [p[0] * t.k + t.x, p[1] * t.k + t.y];
}

/** The indices of the route points inside the window. */
function visiblePoints(frame: LabelFrame, route: readonly Point[]): number[] {
  const vis: number[] = [];
  for (let j = 0; j < route.length; j++) {
    const [x, y] = screenPoint(frame.ctx, route, j);
    if (x >= 0 && x <= frame.width && y >= 0 && y <= frame.height) vis.push(j);
  }

  return vis;
}

/** The centre line of the chip row of a group, in window pixels. */
function rowCentre(frame: LabelFrame, grp: Group): number {
  return grp === "up" ? ROW_MARGIN + EH / 2 : frame.height - ROW_MARGIN - EH / 2;
}

/** The leg of an edge route that leaves the window: the route, the chip group it names and the route points the leg runs between. */
interface ExitLeg {
  readonly route: readonly Point[];
  readonly grp: Group;
  readonly span: readonly [number, number];
}

/**
 * The chip row is EH tall, so the chip belongs where the edge crosses the middle of the row, not at the window border:
 * the exit point `X` moved to that crossing along route points `from` to `to`, when it leaves through the top or bottom.
 */
function onRow(frame: LabelFrame, X: Exit, leg: ExitLeg): Exit {
  const { route, grp, span } = leg;
  if (X.side === "left" || X.side === "right") return X;
  const yc = rowCentre(frame, grp);
  let hit: number | null = null;
  for (let j = span[0]; j < span[1]; j++) {
    const p0 = screenPoint(frame.ctx, route, j);
    const p1 = screenPoint(frame.ctx, route, j + 1);
    if ((p0[1] - yc) * (p1[1] - yc) < 0) {
      hit = p0[0] + ((p1[0] - p0[0]) * (yc - p0[1])) / (p1[1] - p0[1]);
      if (grp === "up") break;
    }
  }

  return hit === null ? X : { x: hit, y: yc, side: X.side };
}

/** Files an exit point of edge `e` under the concept it leads to, creating the concept's candidate the first time. */
function addCandidate(
  frame: LabelFrame,
  groups: Record<Group, Map<string, Candidate>>,
  e: EdgeView,
  entry: { readonly grp: Group; readonly id: string; readonly X: Exit },
): void {
  const { ctx, selected: f } = frame;
  const { cls, lit: isLit } = litState(frame, e);
  let g = groups[entry.grp].get(entry.id);
  if (g === undefined) {
    g = {
      id: entry.id,
      cls: "",
      lit: false,
      pts: [],
      pr: ctx.selected !== null && (e.edge.from === ctx.selected || e.edge.to === ctx.selected) ? 0 : 1,
    };
    groups[entry.grp].set(entry.id, g);
  }
  if (isLit) {
    g.cls = cls;
    g.lit = true;
  }
  if (isLit && f !== null) g.pts.unshift(entry.X);
  else g.pts.push(entry.X);
}

/** Adds the candidate chips of one edge that runs off the window towards a card that is out of view. */
function edgeCandidates(frame: LabelFrame, e: EdgeView, groups: Record<Group, Map<string, Candidate>>): void {
  const { ctx } = frame;
  const from = ctx.nodeById.get(e.edge.from);
  const to = ctx.nodeById.get(e.edge.to);
  if (from === undefined || to === undefined) throw new Error(`Edge ${String(e.edge.index)} names an unknown concept`);
  const offA = !isOnScreen(frame, from);
  const offB = !isOnScreen(frame, to);
  if (!offA && !offB) return;
  const P = edgePoints(ctx, e);
  if (P === null) return;
  const n = P.length;
  const vis = visiblePoints(frame, P);
  const first = vis[0];
  const lv = vis[vis.length - 1];
  if (first === undefined || lv === undefined) return;
  const { width: W, height: H } = frame;
  if (offA && first > 0) {
    const X = exitPoint(screenPoint(ctx, P, first), screenPoint(ctx, P, first - 1), W, H);
    if (X !== null) addCandidate(frame, groups, e, { grp: "up", id: e.edge.from, X: onRow(frame, X, { route: P, grp: "up", span: [first - 1, lv] }) });
  }
  if (offB && lv < n - 1) {
    const X2 = exitPoint(screenPoint(ctx, P, lv), screenPoint(ctx, P, lv + 1), W, H);
    if (X2 !== null) addCandidate(frame, groups, e, { grp: "down", id: e.edge.to, X: onRow(frame, X2, { route: P, grp: "down", span: [first, lv + 1] }) });
  }
}

/** Where a card is docked: the chips of a card that fills the window are links inside its own text. */
function isDocked(frame: LabelFrame): boolean {
  const { ctx, selected: f } = frame;
  const focusNode = ctx.focusNode;

  return f !== null && focusNode !== null && focusNode.id === f && ctx.focusProgress > DOCKED_PROGRESS;
}

/** One chip placed against its exit point, with its natural width. */
function placeAtExit(ctx: Ctx, grp: Group, g: Candidate): Placed {
  const X = g.pts[0];
  if (X === undefined) throw new Error("Candidate has no exit point");
  const chip = chipFor(ctx, grp, g.id);

  return { id: g.id, cls: g.cls, lit: g.lit, pr: g.pr, grp, X, chip, w: chip.naturalWidth, xm: 0, row: 0, room: 0 };
}

/** Places the chips against a side of the window, avoiding each other and the floating controls, and returns whether any is still moving. */
function placeSideChips(
  frame: LabelFrame,
  sd: "left" | "right",
  chips: readonly Placed[],
  context: { readonly hudB: HudBox; readonly band: { y: number; w: number }[] },
): boolean {
  const { ctx, selected: f, width: W, height: H, shown } = frame;
  const { hudB, band } = context;
  let again = false;
  let L = chips.toSorted((a, b) => a.pr - b.pr || a.X.y - b.X.y);
  const ys: number[] = [];
  for (const g of L) {
    g.w = Math.min(g.chip.naturalWidth, SIDE_CHIP_MAX_WIDTH);
    g.chip.el.style.width = `${String(g.w)}px`;
  }
  L.sort((a, b) => a.X.y - b.X.y);
  /* nothing selected: only chips that fit exactly on their own edge are shown; a pile of displaced ones is unreadable */
  let lastY = -FAR;
  const Ln = L.filter((g) => {
    if (g.X.y - lastY < EH + SIDE_CHIP_SPACING) return false;
    lastY = g.X.y;

    return true;
  });
  /* selecting only dims the chips that are not part of the selection; the others stay exactly where they are */
  L = f === null ? Ln : L.filter((g) => g.lit || Ln.includes(g));
  L.forEach((g, i) => {
    ys[i] = Math.min(H - CHIP_EDGE_MARGIN - EH, Math.max(CHIP_EDGE_MARGIN, g.X.y - EH / 2));
  });
  for (let i = 1; i < L.length; i++) ys[i] = Math.max(elementAt(ys, i), elementAt(ys, i - 1) + EH + CHIP_STACK_GAP);
  let lim = H - CHIP_EDGE_MARGIN;
  for (let i = L.length - 1; i >= 0; i--) {
    ys[i] = Math.min(elementAt(ys, i), lim - EH);
    lim = elementAt(ys, i) - CHIP_STACK_GAP;
  }
  L.forEach((g, i) => {
    const yi = elementAt(ys, i);
    /* beside the floating controls a chip slides inward along its edge rather than moving up or down off it */
    const x =
      sd === "left"
        ? yi < hudB.bottom + HUD_VERTICAL_CLEARANCE
          ? hudB.right + HUD_CLEARANCE
          : SIDE_CHIP_INSET
        : yi < ZOOM_CONTROLS_BOTTOM
          ? W - ZOOM_CONTROLS_CLEARANCE - g.w
          : W - SIDE_CHIP_INSET - g.w;
    const d = g.chip;
    setChipClasses(d, g.cls);
    d.el.style.display = "flex";
    d.dim = f !== null && !g.lit;
    placeChip(ctx, d, { x, y: yi, w: g.w });
    shown.add(g.grp + g.id);
    if (d.animating) again = true;
    band.push({ y: yi, w: g.w + (x > CHIP_EDGE_MARGIN && x < W / 2 ? x : 0) });
  });

  return again;
}

/** The x of every edge crossing the centre lines `ycs` of a chip row, in window pixels. */
function edgeCrossings(ctx: Ctx, e: EdgeView, ycs: readonly number[]): number[] {
  const P = edgePoints(ctx, e);
  if (P === null) return [];
  const t = ctx.view;
  const k = t.k;
  const xs: number[] = [];
  for (let j = 1; j < P.length; j++) {
    const pa = elementAt(P, j - 1);
    const pb = elementAt(P, j);
    for (const yc of ycs) {
      const y0 = pa[1] * k + t.y;
      const y1 = pb[1] * k + t.y;
      if ((y0 - yc) * (y1 - yc) < 0) xs.push((pa[0] + ((pb[0] - pa[0]) * (yc - y0)) / (y1 - y0)) * k + t.x);
      else if (y0 === yc) xs.push(pa[0] * k + t.x);
    }
  }

  return xs;
}

/** The x of every edge (every edge of the selection when `litOnly`) crossing the row, except where an edge already has a chip. */
function crossingXs(frame: LabelFrame, ycs: readonly number[], lx: readonly number[], litOnly: boolean): number[] {
  const { ctx, selected: f, ancestors: A, descendants: D } = frame;
  const ex: number[] = [];
  for (const e of ctx.edges) {
    if (litOnly) {
      if (f === null || A === null || D === null) throw new Error("A lit-only crossing pass needs a selection");
      const { inA, inD } = selectionRelation(e, f, A, D);
      if (!inA && !inD) continue;
    }
    /* labelled edges are covered on purpose */
    for (const xv of edgeCrossings(ctx, e, ycs)) if (!lx.some((q) => Math.abs(q - xv) < LABELLED_EDGE_TOLERANCE)) ex.push(xv);
  }

  return ex;
}

/** The width a chip may take without hiding another edge: twice the distance to the nearest edge crossing either side of its own. */
function roomOf(g: Placed, ex: readonly number[]): number {
  let gl = FAR;
  let gr = FAR;
  for (const x of ex) {
    const dd = x - g.X.x;
    if (dd > OWN_EDGE_TOLERANCE && dd < gr) gr = dd;
    else if (dd < -OWN_EDGE_TOLERANCE && -dd < gl) gl = -dd;
  }

  return Math.max(MIN_CHIP_WIDTH, 2 * Math.min(gl, gr) - GAP);
}

/** Puts each chip of a group in the first of two rows that has room for it, in order along the window, and returns the rows. */
function assignRows(list: readonly Placed[], left: number, exAll: readonly number[]): Placed[][] {
  const order = list.slice().sort((a, b) => a.xm - b.xm);
  const ends = [left - GAP, left - GAP];
  for (const g of order) {
    const w0 = Math.min(g.chip.naturalWidth, roomOf(g, exAll));
    const x0 = g.xm - w0 / 2;
    let rr = -1;
    for (let q = 0; q < ROW_COUNT && rr < 0; q++) if (x0 >= elementAt(ends, q) + GAP) rr = q;
    if (rr < 0) rr = elementAt(ends, 0) <= elementAt(ends, 1) ? 0 : 1;
    g.row = rr;
    ends[rr] = Math.max(elementAt(ends, rr) + GAP, x0) + w0;
  }

  return [list.filter((g) => g.row === 0), list.filter((g) => g.row === 1)];
}

/** The room a chip may take beside its neighbours in a row: the gap to the nearer one, less the gap between chips. */
function neighbourRoom(xs: readonly number[], j: number): number {
  const xj = elementAt(xs, j);
  const gl = j > 0 ? xj - elementAt(xs, j - 1) : FAR;
  const gr = j < xs.length - 1 ? elementAt(xs, j + 1) - xj : FAR;

  return Math.min(gl, gr);
}

/** Drops, one at a time, the chip with least room until every remaining chip can be read, and returns those that remain. */
function keepReadable(rowList: readonly Placed[], span: { readonly lft: number; readonly av: number }): Placed[] {
  const keep = rowList.slice();
  while (keep.length > 0) {
    const xs = keep.map((g) => g.xm);
    let worst = -1;
    let wv = FAR;
    keep.forEach((g, j) => {
      const xj = elementAt(xs, j);
      const m = Math.min(neighbourRoom(xs, j), g.room) - GAP;
      const ww = Math.max(MIN_CHIP_WIDTH, Math.min(g.chip.naturalWidth, m));
      const out = xj - ww / 2 < span.lft || xj + ww / 2 > span.av;
      if ((m < Math.min(g.chip.naturalWidth, READABLE_CHIP_WIDTH) || out) && (out ? -FAR : m) < wv) {
        wv = out ? -FAR : m;
        worst = j;
      }
    });
    if (worst < 0) break;
    keep.splice(worst, 1);
  }

  return keep;
}

/** Sets the width of each chip of a row to the room it has, and returns the left edge each would take centred on its edge. */
function rowPositions(keep: readonly Placed[]): number[] {
  const xs = keep.map((g) => g.xm);
  const pos: number[] = [];
  for (const [i, g] of keep.entries()) {
    const xi = elementAt(xs, i);
    g.w = Math.max(MIN_CHIP_WIDTH, Math.min(g.chip.naturalWidth, neighbourRoom(xs, i) - GAP, g.room));
    g.chip.el.style.width = `${String(g.w)}px`;
    pos[i] = xi - g.w / 2;
  }

  return pos;
}

/** Where the chip `i` of a row may start at the earliest: after the chip before it, or at the row's left limit. */
function earliestStart(keep: readonly Placed[], pos: readonly number[], i: number, lft: number): number {
  const prev = keep[i - 1];

  return i > 0 && prev !== undefined ? elementAt(pos, i - 1) + prev.w + GAP : lft;
}

/** Pushes the chips of a row apart from the left, then back in from the right, so that none overlaps and all lie within the row. */
function packRow(keep: readonly Placed[], start: readonly number[], span: { readonly lft: number; readonly av: number }): number[] {
  const pos = start.slice();
  for (let i = 0; i < keep.length; i++) pos[i] = Math.max(earliestStart(keep, pos, i, span.lft), elementAt(pos, i));
  let lim = span.av;
  for (let i = keep.length - 1; i >= 0; i--) {
    const gi = elementAt(keep, i);
    pos[i] = Math.min(elementAt(pos, i), lim - gi.w);
    lim = elementAt(pos, i) - GAP;
  }

  return pos;
}

/**
 * A chip is read as belonging to the edge it sits on, so it stays centred on it: where clamping would push it
 * sideways it is narrowed instead (never below a readable width) rather than slid off its edge.
 */
function narrowOffCentre(keep: readonly Placed[], start: readonly number[], span: { readonly lft: number; readonly av: number }): number[] {
  const pos = start.slice();
  for (const [i, g] of keep.entries()) {
    const off = elementAt(pos, i) + g.w / 2 - g.xm;
    const ao = Math.abs(off);
    if (ao <= OFF_CENTRE_TOLERANCE) continue;
    const nw = Math.max(Math.min(g.w, NARROWED_MIN_WIDTH), g.w - 2 * (ao - OFF_CENTRE_TOLERANCE));
    if (nw < g.w) {
      g.w = nw;
      g.chip.el.style.width = `${String(nw)}px`;
      pos[i] = Math.min(Math.max(g.xm - nw / 2, earliestStart(keep, pos, i, span.lft)), span.av - nw);
    }
  }

  return pos;
}

/** One row of chips: its top, and the left and right limits the chips keep within. */
interface RowSpan {
  readonly yy: number;
  readonly lft: number;
  readonly av: number;
}

/** Places one row of chips along the top or bottom of the window and returns how many were placed and whether any is still moving. */
function placeRow(
  frame: LabelFrame,
  rowList: readonly Placed[],
  context: { readonly span: RowSpan; readonly docked: boolean },
): { placed: number; again: boolean } {
  const { ctx, selected: f, shown } = frame;
  const { span, docked } = context;
  const { yy } = span;
  /* with nothing selected a chip too cramped to be read is dropped, not shown as a bare dot */
  const readable = keepReadable(rowList, span);
  const keep = f === null ? readable : rowList.filter((g) => g.lit || readable.includes(g));
  const packed = packRow(keep, rowPositions(keep), span);
  const pos = docked ? packed : narrowOffCentre(keep, packed, span);
  let again = false;
  keep.forEach((g, i) => {
    const d = g.chip;
    setChipClasses(d, g.cls);
    d.el.style.display = "flex";
    d.dim = f !== null && !g.lit;
    placeChip(ctx, d, { x: elementAt(pos, i), y: yy, w: g.w });
    shown.add(g.grp + g.id);
    if (d.animating) again = true;
  });

  return { placed: keep.length, again };
}

/** The chips already placed against the sides, as bands of the window the rows must keep clear of. */
interface SideBands {
  readonly left: readonly { y: number; w: number }[];
  readonly right: readonly { y: number; w: number }[];
}

/** Places the chips of one group in up to two rows along the top or bottom of the window. */
function placeRows(
  frame: LabelFrame,
  grp: Group,
  list: readonly Placed[],
  context: { readonly hudB: HudBox; readonly bands: SideBands; readonly docked: boolean },
): { again: boolean; reach: number | null } {
  const { selected: f, width: W, height: H } = frame;
  const { hudB, bands, docked } = context;
  const y = grp === "up" ? (W - (hudB.right + HUD_CLEARANCE) < TITLE_BAR_MIN_ROOM ? hudB.bottom + TITLE_BAR_ROW_GAP : ROW_MARGIN) : H - ROW_MARGIN - EH;
  let avail = grp === "up" ? W - TOP_ROW_RIGHT_RESERVE : W - ROW_MARGIN;
  let left = ROW_MARGIN;
  for (const q of bands.left) if (q.y < y + EH && q.y + EH > y) left = Math.max(left, SIDE_CHIP_INSET + q.w + GAP);
  for (const q of bands.right) if (q.y < y + EH && q.y + EH > y) avail = Math.min(avail, W - SIDE_CHIP_INSET - q.w - GAP);
  for (const g of list) g.xm = Math.min(W - CHIP_CENTRE_MARGIN, Math.max(CHIP_CENTRE_MARGIN, g.X.x));
  /* a chip must not hide any other drawn edge, or it is unclear which one it names: its width is limited to the
     clear space around its own edge in this row, and a chip that cannot then be read is not shown */
  /* up to two rows (the second just inside the first) so chips keep their full names where they can.
     Rows are decided from every candidate chip, lit or not, so a chip never changes row when a node is selected. */
  const y2 = grp === "up" ? y + EH + ROW_GAP : y - EH - ROW_GAP;
  const ycs = [y + EH / 2, y2 + EH / 2];
  const lx = list.map((g) => g.X.x);
  /* its edges are hidden behind the card, so nothing limits a chip */
  const exAll = docked ? [] : crossingXs(frame, ycs, lx, false);
  const exLit = docked ? [] : f === null ? exAll : crossingXs(frame, ycs, lx, true);
  const rowL = assignRows(list, left, exAll);
  /* a lit chip only has to clear the other lit edges: dimmed ones are barely visible, so they do not cut its name short */
  for (const g of list) g.room = roomOf(g, f !== null && g.lit ? exLit : exAll);
  for (const rw of rowL) rw.sort((a, b) => a.xm - b.xm);
  let again = false;
  let reach: number | null = null;
  rowL.forEach((rowList, ri) => {
    const yy = ri === 0 ? y : y2;
    const lft = hudB.top < yy + EH && hudB.bottom > yy ? Math.max(left, hudB.right + HUD_CLEARANCE) : left;
    const placed = placeRow(frame, rowList, { span: { yy, lft, av: avail }, docked });
    if (placed.again) again = true;
    if (placed.placed > 0) reach = grp === "up" ? Math.max(reach ?? 0, yy + EH) : Math.min(reach ?? H, yy);
  });

  return { again, reach };
}

/** Pads the focused card's layout so its contents stay clear of the chip rows. */
function updateFocusPadding(frame: LabelFrame, topEdge: number, botEdge: number): void {
  const { ctx } = frame;
  const info = ctx.focusNode?.info;
  if (info === undefined || !isDocked(frame)) return;
  const pt = Math.max(FOCUS_PAD_MIN, Math.ceil(topEdge + FOCUS_PAD_EXTRA));
  const pb = Math.max(FOCUS_PAD_MIN, Math.ceil(frame.height - botEdge + FOCUS_PAD_EXTRA));
  if (info.padTop !== pt || info.padBottom !== pb) {
    info.padTop = pt;
    info.padBottom = pb;
    setVar(info.box, graphStyles.padTop, `${String(pt)}px`);
    setVar(info.box, graphStyles.padBottom, `${String(pb)}px`);
    info.fitKey = "";
  }
}

/** Names, in chips, the concepts that edges run off the window towards, and returns whether any chip is still moving. */
function placeEdgeChips(frame: LabelFrame): boolean {
  const { ctx, selected: f, stage: r, height: H } = frame;
  const groups: Record<Group, Map<string, Candidate>> = { up: new Map(), down: new Map() };
  for (const e of ctx.edges) edgeCandidates(frame, e, groups);
  /* a card that fills the window needs no chips: its prerequisites and dependants are links inside its own text */
  const docked = isDocked(frame);
  if (docked) {
    groups.up.clear();
    groups.down.clear();
  }
  /* every chip sits on its own edge, at the point where that edge leaves the view, with no connecting lines.
     Edges leaving through the top or bottom are labelled in a row there; edges leaving through a side are
     labelled against that side, at the height they cross it. Chips only move to avoid overlapping each other. */
  const side: Record<"left" | "right", Placed[]> = { left: [], right: [] };
  const rows: Record<Group, Placed[]> = { up: [], down: [] };
  for (const grp of ["up", "down"] as const) {
    for (const g of groups[grp].values()) {
      const placed = placeAtExit(ctx, grp, g);
      if (placed.X.side === "left" || placed.X.side === "right") side[placed.X.side].push(placed);
      else rows[grp].push(placed);
    }
  }
  const bandL: { y: number; w: number }[] = [];
  const bandR: { y: number; w: number }[] = [];
  const hudRc = cachedRect(ctx.shell.hud);
  const hudB: HudBox = { top: hudRc.top - r.top, bottom: hudRc.bottom - r.top, right: hudRc.right - r.left };
  let again = false;
  for (const sd of ["left", "right"] as const) {
    if (placeSideChips(frame, sd, side[sd], { hudB, band: sd === "left" ? bandL : bandR })) again = true;
  }
  const context = { hudB, bands: { left: bandL, right: bandR }, docked };
  const up = placeRows(frame, "up", rows.up, context);
  const down = placeRows(frame, "down", rows.down, context);
  if (up.again || down.again) again = true;
  /* a focused card keeps its contents clear of the chips: the layout's top and bottom margins follow the rows in use */
  if (f !== null) updateFocusPadding(frame, up.reach ?? 0, down.reach ?? H);

  return again;
}

/** Brings a chip for every link in a maximising card's text, and returns whether any is still moving. */
function arriveDocked(frame: LabelFrame, dock: Dock, f: string): boolean {
  const { ctx, width: W, height: H, shown } = frame;
  const k = ctx.view.k;
  const t = ctx.view;
  let again = false;
  dock.arrival = new Map();
  for (const e of ctx.edges) {
    const grp: Group | null = e.edge.to === f ? "up" : e.edge.from === f ? "down" : null;
    if (grp === null) continue;
    const id = grp === "up" ? e.edge.from : e.edge.to;
    const key = grp + id;
    if (shown.has(key) || !dock.rects.has(id)) continue;
    const d = chipFor(ctx, grp, id);
    const w = Math.min(d.naturalWidth || ARRIVAL_CHIP_DEFAULT_WIDTH, ARRIVAL_CHIP_MAX_WIDTH);
    const focusCard = ctx.nodeById.get(f);
    if (focusCard === undefined) throw new Error(`Unknown concept ${f}`);
    const anchor =
      ctx.mode === "time"
        ? e.timelineAnchors === null
          ? focusCard.x + NODEW / 2
          : grp === "up"
            ? e.timelineAnchors[1]
            : e.timelineAnchors[0]
        : grp === "up"
          ? e.route.targetAnchor
          : e.route.sourceAnchor;
    const px = anchor * k + t.x;
    setChipClasses(d, grp === "up" ? "pre" : "post");
    d.el.style.display = "flex";
    d.dim = false;
    d.want = true;
    d.morph = 1;
    d.targetX = undefined;
    d.time = performance.now();
    d.placedX = Math.max(CHIP_EDGE_MARGIN, Math.min(W - CHIP_EDGE_MARGIN - w, px - w / 2));
    d.placedY = grp === "up" ? ROW_MARGIN : H - ROW_MARGIN - EH;
    d.placedWidth = w;
    dock.arrival.set(id, Math.min(1, dock.p * ARRIVAL_RATE));
    chipDraw(ctx, d, performance.now());
    shown.add(key);
    again = true;
  }

  return again;
}

/** Fades out the chips that were not shown this pass, and returns whether any is still moving. */
function fadeUnshown(ctx: Ctx, shown: ReadonlySet<string>): boolean {
  const tnow = performance.now();
  let again = false;
  for (const [key, ch] of ctx.chips) {
    if (!shown.has(key) && ch.el.style.display !== "none") {
      ch.want = false;
      chipDraw(ctx, ch, tnow);
      if (ch.animating) again = true;
    }
  }

  return again;
}

/** Hides every chip, for as long as the cards are moving between arrangements. */
function hideChips(ctx: Ctx): void {
  for (const cd of ctx.chips.values()) {
    cd.el.style.display = "none";
    cd.morph = 0;
    cd.want = false;
    cd.targetX = undefined;
    cd.time = undefined;
    cd.animating = false;
  }
  ctx.dock = null;
}

/** Where the links in a maximising card's text are, for the chips to travel to. */
function dockLinks(ctx: Ctx, frame: LabelFrame): Dock | null {
  const f = frame.selected;
  const focusNode = ctx.focusNode;
  const focusInfo = focusNode?.info;
  if (f === null || focusNode === null || focusInfo === undefined || focusNode.id !== f) return null;
  if (focusInfo.links.size === 0 || ctx.focusProgress <= DOCK_START) return null;
  const dock: Dock = { p: Math.min(1, (ctx.focusProgress - DOCK_START) / DOCK_SPAN), rects: new Map(), arrival: undefined };
  for (const [li, link] of focusInfo.links) {
    const lr = link.getBoundingClientRect();
    const rect: Rect = { x: lr.left - frame.stage.left, y: lr.top - frame.stage.top, w: lr.width, h: lr.height };
    dock.rects.set(li, rect);
  }

  return dock;
}

/**
 * Edge labels: wherever an edge runs off the view toward a concept that is out of view, that concept is named in
 * a chip. Every chip sits on its own edge, at the point where that edge leaves the view.
 */
export function updateEdgeLabels(ctx: Ctx): void {
  if (ctx.morphing) {
    hideChips(ctx);

    return;
  }
  const f = ctx.selected; /* hovering never moves the labels; only a selection changes which are shown */
  if (f !== ctx.labelFocus) {
    ctx.labelFocus = f;
    ctx.glideAll = true;
  }
  const stage = cachedRect(ctx.shell.stage);
  const frame: LabelFrame = {
    ctx,
    selected: f,
    ancestors: f === null ? null : ctx.graph.ancestors(f),
    descendants: f === null ? null : ctx.graph.descendants(f),
    width: stage.width,
    height: stage.height,
    stage,
    shown: new Set<string>(),
  };
  const k = ctx.view.k;
  let again = false;
  ctx.dock = dockLinks(ctx, frame);
  if (k > CHIPS_MIN_ZOOM && (f !== null || (k > ALL_CHIPS_MIN_ZOOM && ctx.mode === "deps"))) again = placeEdgeChips(frame);
  ctx.glideAll = false;
  /* every link in a maximising card's text has a chip that travels to it. Where the layout showed none (the neighbour's card is
     still on screen, or its chip would not fit), one appears at the card's own edge, at the port of that very edge, and joins the rest */
  const curDock = ctx.dock;
  if (curDock !== null && f !== null && arriveDocked(frame, curDock, f)) again = true;
  if (fadeUnshown(ctx, frame.shown)) again = true;
  if (again && ctx.chipFrame === 0) {
    ctx.chipFrame = requestAnimationFrame(() => {
      ctx.chipFrame = 0;
      updateEdgeLabels(ctx);
    });
  }
}
