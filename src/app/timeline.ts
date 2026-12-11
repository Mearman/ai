import { categories, categoryKeys } from "../data/categories.ts";
import { years } from "../data/years.ts";
import { compareStrings } from "../graph/compare.ts";
import { NODEH, NODEW, PAD } from "../layout/constants.ts";
import type { Point } from "../layout/types.ts";
import * as graphStyles from "../styles/graph.css.ts";
import * as states from "../styles/states.css.ts";
import { setVar } from "./cards.ts";
import { CONTROLS_INSET } from "./constants.ts";
import { htmlElement, svgElement } from "./dom.ts";
import { elementAt } from "./lists.ts";
import { easeInOutCubic, prefersReducedMotion } from "./motion.ts";
import { keyOfEdge } from "./pinning.ts";
import { render, select } from "./selection.ts";
import type { Ctx, EdgeView, Mode, NodeView } from "./types.ts";
import { apply, flyTo, KMIN } from "./viewport.ts";
import { cachedRect } from "./rect-cache.ts";

/** The timeline's left margin, where the years are written. */
const TLX0 = 190;
/** Vertical gap between two cards in the timeline. */
const GAPV = 84;
/** Horizontal gutter between two area columns. */
const TGUT = 150;
/** Width of an area column. */
const TSL = NODEW + TGUT;
const TLG = { HALF: GAPV / 2, TR: 9, LN: 9, CH: 6 } as const;

/** The year given to a concept with no recorded emergence. */
const DEFAULT_YEAR = 2000;

/** The height of a year's band beyond its cards, and how far below the top margin the first band starts. */
const YEAR_BAND = 96;
const FIRST_BAND_OFFSET = 34;

/** A year's rule is drawn this far above its band and in from the edges, and its label this far below the band's top. */
const RULE_RISE = 22;
const RULE_MARGIN = 8;
const YEAR_LABEL_DROP = 14;

/** Above this zoom the area column headers are as wide as the cards, and below it as wide as the column less a trim, down to a floor. */
const COLUMN_CARD_WIDTH_ZOOM = 0.6;
const COLUMN_MIN_WIDTH = 40;
const COLUMN_WIDTH_TRIM = 6;

/** The area column header's font size in pixels at each zoom: the largest from the first zoom up, then the next, then the smallest. */
const COLUMN_LARGE_ZOOM = 0.5;
const COLUMN_MEDIUM_ZOOM = 0.3;
const COLUMN_LARGE_FONT = 11;
const COLUMN_MEDIUM_FONT = 10;
const COLUMN_SMALL_FONT = 9;

/** A corner whose chamfer would be shorter than this is left square. */
const CHAMFER_MIN = 0.5;

/** The routing search for the order of the lanes in a gutter tries at most this many passes, and ignores cost gains below this. */
const LANE_SEARCH_PASSES = 6;
const COST_EPSILON = 1e-9;

/** Two runs in a gutter whose spans come within this distance take separate lanes. */
const LANE_CLEARANCE = 6;

/** The room a gutter keeps free of lanes at its edges. */
const GUTTER_LANE_MARGIN = 16;

/** Two runs in a gap whose spans come within this distance take separate tracks. */
const TRACK_CLEARANCE = 4;

/** A stub counts as inside a run's span only when it is this far from the run's ends. */
const STUB_MARGIN = 0.5;

/** The room a gap between rows of cards keeps free of tracks at its edges. */
const GAP_TRACK_MARGIN = 14;

/** How long the change between arrangements takes, in milliseconds. */
const MORPH_MS = 800;

/** The dependency edges fade out over the first part of the move to the timeline, at this rate. */
const EDGE_FADE_RATE = 2.2;

/** The dependency edges fade back in after this progress, over this span. */
const EDGE_RETURN_START = 0.55;
const EDGE_RETURN_SPAN = 0.45;

/** The timeline fades in after this progress, over this span. */
const TIMELINE_FADE_START = 0.5;
const TIMELINE_FADE_SPAN = 0.5;

/** The most the camera zooms in to fit the timeline's width. */
const TIMELINE_ZOOM_MAX = 0.9;

/**
 * The timeline: the same cards sorted vertically by the year their idea first appeared.
 * One band per year, oldest at the top; across, one column per area. Dependencies are drawn only for the card you hover or select.
 */
export function buildTimeline(ctx: Ctx): void {
  const byYear = new Map<number, NodeView[]>();
  for (const n of ctx.nodes) {
    const entry = years[n.id];
    const y = entry === undefined ? DEFAULT_YEAR : entry[0];
    n.year = y;
    const list = byYear.get(y);
    if (list === undefined) byYear.set(y, [n]);
    else list.push(n);
  }
  const ys = Array.from(byYear.keys()).sort((a, b) => a - b);
  let y = PAD + FIRST_BAND_OFFSET;
  const axis = ctx.shell.timelineAxis;
  ctx.timelineWidth = TLX0 + categoryKeys.length * TSL + PAD;
  for (const yr of ys) {
    const group = byYear.get(yr);
    if (group === undefined) throw new Error(`No cards for ${String(yr)}`);
    const mx = placeYear(ctx, group, yr, y);
    const rule = svgElement(
      "line",
      { x1: RULE_MARGIN, x2: ctx.timelineWidth - RULE_MARGIN, y1: y - RULE_RISE, y2: y - RULE_RISE },
      axis,
    );
    rule.setAttribute("class", graphStyles.timelineRule);
    const lab = svgElement("text", { x: 10, y: y + YEAR_LABEL_DROP }, axis);
    lab.setAttribute("class", graphStyles.timelineYear);
    lab.textContent = String(yr);
    y += mx * (NODEH + GAPV) - GAPV + YEAR_BAND;
  }
  ctx.timelineHeight = y - YEAR_BAND + PAD;
  categoryKeys.forEach((k, c) => {
    const sp = htmlElement("span", { attributes: { "data-c": c }, children: [categories[k].name] });
    sp.classList.add(graphStyles.timelineColumn);
    setVar(sp, graphStyles.accent, categories[k].colour);
    ctx.shell.timelineColumns.appendChild(sp);
  });
}

/** Orders a year's cards so each follows its prerequisites from that year, so every edge runs strictly downward. */
function orderYear(ctx: Ctx, group: readonly NodeView[], yr: number): NodeView[] {
  const done = new Set<string>();
  const order: NodeView[] = [];
  let left = group.toSorted((a, b) => compareStrings(a.label, b.label));
  while (left.length > 0) {
    const nx = left.filter((n) => n.node.deps.every((d) => nodeOf(ctx, d).year !== yr || done.has(d)));
    if (nx.length === 0) throw new Error(`dependency cycle in ${String(yr)}`);
    for (const n of nx) {
      done.add(n.id);
      order.push(n);
    }
    left = left.filter((n) => !done.has(n.id));
  }

  return order;
}

/** Positions a year's cards in their area columns from the band's top `y`, and returns how many rows the band needs. */
function placeYear(ctx: Ctx, group: readonly NodeView[], yr: number, y: number): number {
  const stack = new Map<number, number>();
  let mx = 0;
  for (const n of orderYear(ctx, group, yr)) {
    const c = categoryKeys.indexOf(n.area);
    let j = stack.get(c) ?? 0;
    for (const d of n.node.deps) {
      const dn = nodeOf(ctx, d);
      if (dn.year === yr) j = Math.max(j, dn.row + 1);
    }
    n.row = j;
    stack.set(c, j + 1);
    if (j + 1 > mx) mx = j + 1;
    n.tx = TLX0 + c * TSL + TGUT / 2;
    n.ty = y + j * (NODEH + GAPV);
  }

  return mx;
}

function nodeOf(ctx: Ctx, id: string): NodeView {
  const n = ctx.nodeById.get(id);
  if (n === undefined) throw new Error(`Unknown concept ${id}`);

  return n;
}

/** The font size of the area column headers at zoom `k`. */
function columnFontSize(k: number): number {
  if (k >= COLUMN_LARGE_ZOOM) return COLUMN_LARGE_FONT;

  return k >= COLUMN_MEDIUM_ZOOM ? COLUMN_MEDIUM_FONT : COLUMN_SMALL_FONT;
}

/** Positions the area column headers over the timeline. */
export function placeColumns(ctx: Ctx): void {
  const tc = ctx.shell.timelineColumns;
  tc.style.display = ctx.mode === "time" && !ctx.morphing ? "block" : "none";
  if (tc.style.display === "none") return;
  const t = ctx.view;
  const k = t.k;
  const w = k >= COLUMN_CARD_WIDTH_ZOOM ? NODEW * k : Math.max(COLUMN_MIN_WIDTH, TSL * k - COLUMN_WIDTH_TRIM);
  const fs = columnFontSize(k);
  for (const sp of Array.from(tc.children)) {
    if (!(sp instanceof HTMLElement)) throw new Error("Timeline column is not an element");
    const c = Number(sp.getAttribute("data-c"));
    sp.style.left = `${String(t.x + (TLX0 + c * TSL + TGUT / 2 + NODEW / 2) * k - w / 2)}px`;
    sp.style.width = `${String(w)}px`;
    sp.style.fontSize = `${String(fs)}px`;
  }
}

/**
 * The timeline has the same structure as the dependency layout in miniature, so its edges are routed the same way: they leave a card
 * downward (or upward if the other card is older), run sideways only in the gaps between rows of cards, and travel up and down only in the
 * gutters between the area columns, so they never cross a card. Parallel runs get their own tracks and lanes; corners are chamfered.
 */
function chamfer(pts: readonly Point[], r: number): string {
  const first = pts[0];
  const last = pts[pts.length - 1];
  if (first === undefined || last === undefined) throw new Error("A route needs points");
  let d = `M${String(first[0])},${String(first[1])}`;
  for (let i = 1; i < pts.length - 1; i++) {
    const p0 = pts[i - 1];
    const p1 = pts[i];
    const p2 = pts[i + 1];
    if (p0 === undefined || p1 === undefined || p2 === undefined) throw new Error("Route point out of range");
    const l1 = Math.hypot(p1[0] - p0[0], p1[1] - p0[1]);
    const l2 = Math.hypot(p2[0] - p1[0], p2[1] - p1[1]);
    const c = Math.min(r, l1 / 2, l2 / 2);
    if (c < CHAMFER_MIN) {
      d += ` L${String(p1[0])},${String(p1[1])}`;
      continue;
    }
    d += ` L${String(p1[0] + ((p0[0] - p1[0]) / l1) * c)},${String(p1[1] + ((p0[1] - p1[1]) / l1) * c)} L${String(p1[0] + ((p2[0] - p1[0]) / l2) * c)},${String(p1[1] + ((p2[1] - p1[1]) / l2) * c)}`;
  }

  return `${d} L${String(last[0])},${String(last[1])}`;
}

type Side = "u" | "d";

interface Seg {
  readonly it: Item;
  readonly which: "A" | "B";
  readonly key: number;
  readonly lo: number;
  readonly hi: number;
  readonly ends: readonly { readonly x: number; readonly side: Side }[];
  readonly pre: Seg[];
  t: number;
}

interface Item {
  readonly i: number;
  readonly e: EdgeView;
  readonly cls: EdgeClass;
  readonly a: NodeView;
  readonly b: NodeView;
  same: boolean;
  down: boolean;
  direct: boolean;
  sa: "b" | "t";
  sb: "b" | "t";
  yA: number;
  yB: number;
  gx: number;
  ax: number;
  bx: number;
  gkey: number;
  lo: number;
  hi: number;
  att: [[number, number], [number, number]];
  lx: number | null;
  ls: number;
  sA: Seg | undefined;
  sB: Seg | undefined;
}

interface PortEntry {
  readonly it: Item;
  readonly end: "a" | "b";
  readonly k: number;
}

function ascending<T>(map: ReadonlyMap<number, T>): [number, T][] {
  return Array.from(map.entries()).sort((p, q) => p[0] - q[0]);
}

/** What the timeline draws edges for: the selected card with its ancestors and descendants, or one hovered edge. */
export interface TimelineSelection {
  readonly focus: string | null;
  readonly ancestors: ReadonlySet<string> | null;
  readonly descendants: ReadonlySet<string> | null;
  readonly focusedEdge: EdgeView | null;
}

type EdgeClass = "all" | "hl" | "dim" | "pre" | "post" | "pinned";

/** Which of the edge classes, if any, an edge is drawn in for the selection. */
function edgeClass(e: EdgeView, selection: TimelineSelection, pinnedEdges: ReadonlySet<string>): EdgeClass | "" {
  const { focus: f, ancestors: A, descendants: D, focusedEdge: fe } = selection;
  if (fe === e) return "hl";
  /* a pinned edge is always drawn, in its own colour, whatever else is selected */
  if (pinnedEdges.has(keyOfEdge(e))) return "pinned";
  if (fe !== null) return "dim";
  if (f === null || A === null || D === null) return "all";
  const inA = (e.edge.to === f || A.has(e.edge.to)) && (e.edge.from === f || A.has(e.edge.from));
  const inD = (e.edge.from === f || D.has(e.edge.from)) && (e.edge.to === f || D.has(e.edge.to));

  return inA ? "pre" : inD ? "post" : "";
}

/** Clears the timeline routes of every edge and returns the edges that are drawn, hiding the others. */
function collectItems(ctx: Ctx, selection: TimelineSelection): Item[] {
  const items: Item[] = [];
  for (const [i, e] of ctx.edges.entries()) {
    const cls = edgeClass(e, selection, ctx.pinnedEdges);
    e.timelinePoints = null;
    e.timelineAnchors = null;
    e.timelinePath = null;
    if (cls === "" || ctx.mode !== "time") {
      const existing = ctx.timelineEdgeEls.get(i);
      if (existing !== undefined) existing.group.style.display = "none";
      continue;
    }
    items.push({
      i,
      e,
      cls,
      a: nodeOf(ctx, e.edge.from),
      b: nodeOf(ctx, e.edge.to),
      same: false,
      down: false,
      direct: false,
      sa: "b",
      sb: "t",
      yA: 0,
      yB: 0,
      gx: 0,
      ax: 0,
      bx: 0,
      gkey: 0,
      lo: 0,
      hi: 0,
      att: [
        [0, 0],
        [0, 0],
      ],
      lx: null,
      ls: 0,
      sA: undefined,
      sB: undefined,
    });
  }

  return items;
}

/** Works out each edge's shape (sideways, straight down a column, or through a gutter) and the gutter nearest it. */
function shapeItems(ctx: Ctx, items: readonly Item[]): void {
  for (const it of items) {
    const a = it.a;
    const b = it.b;
    const same = Math.abs(b.y - a.y) < NODEH / 2;
    it.same = same;
    it.down = b.y > a.y;
    it.direct =
      !same &&
      a.x === b.x &&
      !ctx.nodes.some((o) => o !== a && o !== b && o.x === a.x && o.y > Math.min(a.y, b.y) && o.y < Math.max(a.y, b.y));
    it.sa = same || it.down ? "b" : "t";
    it.sb = same ? "b" : it.down ? "t" : "b";
    it.yA = it.sa === "b" ? a.y + NODEH + TLG.HALF : a.y - TLG.HALF;
    it.yB = same ? it.yA : it.sb === "t" ? b.y - TLG.HALF : b.y + NODEH + TLG.HALF;
    /* the gutter nearest the middle of the two cards, on whichever side leaves the run clear of other columns */
    const ax = a.x + NODEW / 2;
    const bx = b.x + NODEW / 2;
    const mid = (ax + bx) / 2;
    let best: number | null = null;
    const c0 = Math.floor((mid - TLX0) / TSL);
    const ci0 = categoryKeys.length;
    for (const c of [c0, c0 + 1]) {
      const gx0 = TLX0 + Math.max(0, Math.min(ci0, c)) * TSL;
      if (best === null || Math.abs(gx0 - mid) < Math.abs(best - mid)) best = gx0;
    }
    if (best === null) throw new Error("No gutter candidate");
    it.gx = best;
    it.ax = ax;
    it.bx = bx;
  }
}

/** Groups the edges that run through a gutter by that gutter, recording each one's span and where it attaches. */
function groupByGutter(items: readonly Item[]): Map<number, Item[]> {
  const gut = new Map<number, Item[]>();
  for (const it of items) {
    if (it.same || it.direct) {
      it.lx = null;
      continue;
    }
    const key = Math.round(it.gx);
    it.gkey = key;
    it.lo = Math.min(it.yA, it.yB);
    it.hi = Math.max(it.yA, it.yB);
    it.att = [
      [it.yA, it.ax < it.gx ? 0 : 1],
      [it.yB, it.bx < it.gx ? 0 : 1],
    ];
    const list = gut.get(key);
    if (list === undefined) gut.set(key, [it]);
    else list.push(it);
  }

  return gut;
}

/** Whether `y` lies strictly inside the vertical span of a run, a pixel in from each end. */
function insideSpan(y: number, p: Item): boolean {
  return y > p.lo + 1 && y < p.hi - 1;
}

/** The crossings that arise if `left` lies to the left of `right` in a gutter. */
function crossingCost(left: Item, right: Item): number {
  let c = 0;
  for (const q of right.att) if (q[1] === 0 && insideSpan(q[0], left)) c++;
  for (const q of left.att) if (q[1] === 1 && insideSpan(q[0], right)) c++;

  return c;
}

/** The pairwise crossing counts of the runs in a gutter: entry `[i][j]` is the cost if run `i` lies left of run `j`. */
function crossingMatrix(lanes: readonly Item[]): number[][] {
  const n = lanes.length;
  const matrix: number[][] = [];
  for (let i = 0; i < n; i++) {
    const row: number[] = [];
    matrix[i] = row;
    for (let j = 0; j < n; j++) {
      /* cost if L[i] lies to the left of L[j] */
      const left = elementAt(lanes, i);
      const right = elementAt(lanes, j);
      row[j] = i === j ? 0 : crossingCost(left, right);
    }
  }

  return matrix;
}

/** The cost of placing run `it0` at each position among `rest`: the position of least cost and that cost, and the cost at `current`. */
function scanPositions(
  it0: number,
  rest: readonly number[],
  current: number,
  cost: (i: number, j: number) => number,
): { bestP: number; bestC: number; cur: number } {
  let bestP = current;
  let bestC = Infinity;
  let cur = 0;
  for (let pos = 0; pos <= rest.length; pos++) {
    let c = 0;
    for (let v = 0; v < pos; v++) c += cost(elementAt(rest, v), it0);
    for (let v = pos; v < rest.length; v++) c += cost(it0, elementAt(rest, v));
    if (pos === current) cur = c;
    if (c < bestC - COST_EPSILON) {
      bestC = c;
      bestP = pos;
    }
  }

  return { bestP, bestC, cur };
}

/** Searches for the left to right order of the runs in a gutter that crosses the fewest, moving one run at a time to its best place. */
function orderLanes(lanes: readonly Item[]): number[] {
  const n = lanes.length;
  const matrix = crossingMatrix(lanes);
  const cost = (i: number, j: number): number => {
    const v = matrix[i]?.[j];
    if (v === undefined) throw new Error("Lane cost out of range");

    return v;
  };
  const at = (k: number): Item => elementAt(lanes, k);
  let ord = lanes.map((_, k) => k).sort((p, q) => {
    const mp = (at(p).lo + at(p).hi) / 2;
    const mq = (at(q).lo + at(q).hi) / 2;

    return at(p).att[0][1] + at(p).att[1][1] - (at(q).att[0][1] + at(q).att[1][1]) || mp - mq;
  });
  for (let pass = 0; pass < LANE_SEARCH_PASSES; pass++) {
    let moved = false;
    for (let u = 0; u < n; u++) {
      const it0 = elementAt(ord, u);
      const rest = ord.slice(0, u).concat(ord.slice(u + 1));
      /* cost of placing it0 at each position among the rest */
      const { bestP, bestC, cur } = scanPositions(it0, rest, u, cost);
      if (bestC < cur - COST_EPSILON) {
        rest.splice(bestP, 0, it0);
        ord = rest;
        moved = true;
      }
    }
    if (!moved) break;
  }

  return ord;
}

/** Packs the runs of a gutter into lanes in the given order and spaces the lanes across the gutter. */
function packLanes(lanes: readonly Item[], ord: readonly number[]): void {
  const slots: { it: Item; sl: number }[] = [];
  for (const k of ord) {
    const it = elementAt(lanes, k);
    let sl = 0;
    for (const r of slots) if (!(it.hi < r.it.lo - LANE_CLEARANCE || it.lo > r.it.hi + LANE_CLEARANCE)) sl = Math.max(sl, r.sl + 1);
    it.ls = sl;
    slots.push({ it, sl });
  }
  let ns = 0;
  for (const it of lanes) ns = Math.max(ns, it.ls + 1);
  const st = ns > 1 ? Math.min(TLG.LN, (TGUT - GUTTER_LANE_MARGIN) / (ns - 1)) : 0;
  for (const it of lanes) it.lx = it.gx + (it.ls - (ns - 1) / 2) * st;
}

/** Anchors along each card's side, ordered by where their lane is, so neighbouring edges do not cross at the card. */
function spreadPorts(items: readonly Item[]): void {
  const ports = new Map<string, PortEntry[]>();
  const addPort = (key: string, entry: PortEntry): void => {
    const list = ports.get(key);
    if (list === undefined) ports.set(key, [entry]);
    else list.push(entry);
  };
  for (const it of items) {
    addPort(it.a.id + it.sa, { it, end: "a", k: it.same || it.direct ? it.bx : lane(it) });
    addPort(it.b.id + it.sb, { it, end: "b", k: it.same || it.direct ? it.ax : lane(it) });
  }
  for (const entries of ports.values()) {
    const L = entries.sort((p, q) => p.k - q.k || p.it.i - q.it.i);
    const m = L.length;
    const head = L[0];
    if (head === undefined) throw new Error("Empty port group");
    const n = head.end === "a" ? head.it.a : head.it.b;
    for (const [j, q] of L.entries()) {
      const x = n.x + ((j + 1) * NODEW) / (m + 1);
      if (q.end === "a") q.it.ax = x;
      else q.it.bx = x;
    }
  }
}

/** The horizontal run of an edge in a gap between rows of cards, and which edge end it belongs to. */
interface SegmentSpec {
  readonly it: Item;
  readonly which: "A" | "B";
  readonly y: number;
  readonly x0: number;
  readonly x1: number;
  readonly ends: Seg["ends"];
}

/** Makes the horizontal runs of every edge and files them by gap. */
function makeSegments(items: readonly Item[]): Map<number, Seg[]> {
  const chans = new Map<number, Seg[]>();
  const seg = ({ it, which, y, x0, x1, ends }: SegmentSpec): Seg => {
    const key = Math.round(y);
    const s: Seg = { it, which, key, lo: Math.min(x0, x1), hi: Math.max(x0, x1), ends, pre: [], t: -1 };
    const list = chans.get(key);
    if (list === undefined) chans.set(key, [s]);
    else list.push(s);

    return s;
  };
  for (const it of items) {
    const cardA: Side = it.sa === "b" ? "u" : "d";
    const cardB: Side = it.sb === "t" ? "d" : "u";
    if (it.direct) continue;
    if (it.same)
      it.sA = seg({
        it,
        which: "A",
        y: it.yA,
        x0: it.ax,
        x1: it.bx,
        ends: [
          { x: it.ax, side: cardA },
          { x: it.bx, side: cardB },
        ],
      });
    else {
      const dirA: Side = it.yB > it.yA ? "d" : "u";
      const dirB: Side = it.yB > it.yA ? "u" : "d";
      const lx = lane(it);
      it.sA = seg({
        it,
        which: "A",
        y: it.yA,
        x0: it.ax,
        x1: lx,
        ends: [
          { x: it.ax, side: cardA },
          { x: lx, side: dirA },
        ],
      });
      it.sB = seg({
        it,
        which: "B",
        y: it.yB,
        x0: lx,
        x1: it.bx,
        ends: [
          { x: it.bx, side: cardB },
          { x: lx, side: dirB },
        ],
      });
    }
  }

  return chans;
}

/** Records that run `S` must lie on the far side of `T` from where any of `T`'s stubs that lie within `S`'s span head. */
function orderAgainst(S: Seg, T: Seg): void {
  for (const e of T.ends) {
    if (e.x > S.lo + STUB_MARGIN && e.x < S.hi - STUB_MARGIN) {
      /* S must lie on the far side of T from where the stub heads */
      if (e.side === "u") S.pre.push(T);
      else T.pre.push(S);
    }
  }
}

/** Whether `S` fits on a track whose runs are `row`, with room to spare either side. */
function fitsTrack(S: Seg, row: readonly Seg[]): boolean {
  for (const r of row) if (!(S.hi < r.lo - TRACK_CLEARANCE || S.lo > r.hi + TRACK_CLEARANCE)) return false;

  return true;
}

/** Puts each run of a gap on the first track beyond every run it must lie after that has no clash, and returns how many tracks the gap needs. */
function assignTracks(L: readonly Seg[]): number {
  for (const S of L) {
    for (const T of L) {
      if (S !== T) orderAgainst(S, T);
    }
  }
  const state = new Map<Seg, number>();
  const order: Seg[] = [];
  const visit = (S: Seg): void => {
    if (state.has(S)) return;
    state.set(S, 1);
    S.pre.forEach(visit);
    order.push(S);
  };
  L.forEach(visit);
  const rows: Seg[][] = [];
  for (const S of order) {
    let t0 = 0;
    for (const P of S.pre) if (P.t >= t0 && state.get(P) === 1) t0 = P.t + 1;
    for (let t = t0; ; t++) {
      const row = rows[t] ?? [];
      if (fitsTrack(S, row)) {
        row.push(S);
        rows[t] = row;
        S.t = t;
        break;
      }
    }
  }

  return rows.length;
}

/** The corner points of an edge's route, from the lower or upper side of its first card to its second. */
function routePoints(it: Item, yA: number, yB: number): Point[] {
  const a = it.a;
  const b = it.b;
  const y0 = it.sa === "b" ? a.y + NODEH : a.y;
  const y1 = it.sb === "t" ? b.y : b.y + NODEH;
  if (it.direct)
    return [
      [it.ax, y0],
      [it.ax, (y0 + y1) / 2],
      [it.bx, (y0 + y1) / 2],
      [it.bx, y1],
    ];
  if (it.same)
    return [
      [it.ax, y0],
      [it.ax, yA],
      [it.bx, yA],
      [it.bx, y1],
    ];
  const lx = lane(it);

  return [
    [it.ax, y0],
    [it.ax, yA],
    [lx, yA],
    [lx, yB],
    [it.bx, yB],
    [it.bx, y1],
  ];
}

/** Draws one edge's route, creating its path elements the first time. */
function drawItem(ctx: Ctx, it: Item, d: string): void {
  let el = ctx.timelineEdgeEls.get(it.i);
  if (el === undefined) {
    const group = svgElement("g", {}, ctx.shell.timelineEdges);
    const halo = svgElement("path", {}, group);
    halo.setAttribute("class", graphStyles.timelineHalo);
    const line = svgElement("path", {}, group);
    el = { group, halo, line };
    ctx.timelineEdgeEls.set(it.i, el);
  }
  if (it.cls === "hl" || it.cls === "pinned") el.group.parentNode?.appendChild(el.group);
  el.halo.setAttribute("d", d);
  el.line.setAttribute("d", d);
  el.line.setAttribute("class", `${graphStyles.timelineEdge} ${states[it.cls]}`);
  el.group.style.display = "";
}

/** Draws the timeline edges for the current selection and records their routes on the edges. */
export function tlLines(ctx: Ctx, selection: TimelineSelection): void {
  const items = collectItems(ctx, selection);
  if (items.length === 0) return;
  shapeItems(ctx, items);
  /* vertical lanes inside each gutter. The order of the lanes decides which runs cross: a run that arrives from the left crosses every
     lane to its left that spans its height. So the order is searched (insertion moves on the pairwise crossing counts), then lanes are
     packed: a run takes the first lane beyond every earlier run whose span overlaps its own. */
  for (const [, L] of ascending(groupByGutter(items))) packLanes(L, orderLanes(L));
  spreadPorts(items);
  /* tracks inside each horizontal gap. Each run has a short stub at either end that goes up or down to a card or a gutter lane; a run
     crosses a stub if it lies between the stub's track and the side the stub heads for. Those crossings are avoided by ordering the
     tracks: a stub inside another run's span must sit nearer the side it heads for. Runs that do not conflict share a track. */
  const trackCount = new Map<number, number>();
  for (const [key, L] of ascending(makeSegments(items))) trackCount.set(key, assignTracks(L));
  const yOf = (S: Seg, base: number): number => {
    const n = trackCount.get(S.key);
    if (n === undefined) throw new Error("Unknown channel");
    const st = n > 1 ? Math.min(TLG.TR, (GAPV - GAP_TRACK_MARGIN) / (n - 1)) : 0;

    return base + (S.t - (n - 1) / 2) * st;
  };
  for (const it of items) {
    const sA = it.sA;
    const sB = it.sB;
    const yA = it.direct ? 0 : sA === undefined ? 0 : yOf(sA, it.yA);
    const yB = it.direct ? 0 : it.same ? yA : sB === undefined ? 0 : yOf(sB, it.yB);
    const pts = routePoints(it, yA, yB);
    const d = chamfer(pts, TLG.CH);
    it.e.timelinePoints = pts;
    it.e.timelineAnchors = [it.ax, it.bx];
    it.e.timelinePath = d;
    drawItem(ctx, it, d);
  }
}

function lane(it: Item): number {
  if (it.lx === null) throw new Error(`Edge ${String(it.i)} has no lane`);

  return it.lx;
}

/** How opaque the dependency edges are at progress `e` of the change to the arrangement `m`. */
function edgesOpacity(m: Mode, e: number): number {
  return m === "time" ? Math.max(0, 1 - e * EDGE_FADE_RATE) : Math.max(0, (e - EDGE_RETURN_START) / EDGE_RETURN_SPAN);
}

/** How opaque the timeline is at progress `e` of the change to the arrangement `m`. */
function timelineOpacity(m: Mode, e: number): number {
  return m === "time" ? Math.max(0, (e - TIMELINE_FADE_START) / TIMELINE_FADE_SPAN) : Math.max(0, 1 - e * EDGE_FADE_RATE);
}

/** Flies the camera to where the arrangement `m` is fitted to the window. */
function flyToArrangement(ctx: Ctx, m: Mode, r: Readonly<DOMRect>, ms: number): void {
  /* the camera travels with the cards */
  
  if (m === "time") {
    const k2 = Math.max(KMIN, Math.min(TIMELINE_ZOOM_MAX, r.width / ctx.timelineWidth));
    const wy2 = (r.height / 2 - CONTROLS_INSET) / k2;
    flyTo(ctx, { x: ctx.timelineWidth / 2, y: wy2, k: k2 }, ms);
  } else {
    const k2 = Math.min(r.width / ctx.dependencyWidth, (r.height - CONTROLS_INSET) / ctx.dependencyHeight);
    const ty2 = CONTROLS_INSET + (r.height - CONTROLS_INSET - ctx.dependencyHeight * k2) / 2;
    flyTo(ctx, { x: ctx.dependencyWidth / 2, y: (r.height / 2 - ty2) / k2, k: k2 }, ms);
  }
}

/** Switches between the dependency layout and the timeline, moving the cards and the camera together. */
export function setMode(ctx: Ctx, m: Mode): void {
  if (m === ctx.mode || ctx.morphing) return;
  if (ctx.selected !== null) select(ctx, null);
  for (const b of ctx.shell.modeButtons) b.setAttribute("aria-pressed", b.getAttribute("data-m") === m ? "true" : "false");
  const to = m === "time" ? "t" : "d";
  const from = ctx.nodes.map((n): [number, number] => [n.x, n.y]);
  const r = cachedRect(ctx.shell.stage);
  let t0: number | null = null;
  const ms = prefersReducedMotion() ? 0 : MORPH_MS;
  ctx.morphing = true;
  ctx.hovered = null;
  const tl = ctx.shell.timeline;
  const mw = m === "time" ? ctx.timelineWidth : ctx.dependencyWidth;
  const mh = m === "time" ? ctx.timelineHeight : ctx.dependencyHeight;
  ctx.shell.minimapSvg.setAttribute("viewBox", `0 0 ${String(mw)} ${String(mh)}`);
  ctx.shell.minimapSvg.style.height = m === "time" ? "30vh" : "";
  const gE = ctx.shell.edges;
  const place = (e: number): void => {
    for (const [i, n] of ctx.nodes.entries()) {
      const f = elementAt(from, i);
      const tx = to === "t" ? n.tx : n.dx;
      const ty = to === "t" ? n.ty : n.dy;
      n.x = f[0] + (tx - f[0]) * e;
      n.y = f[1] + (ty - f[1]) * e;
      n.el.setAttribute("transform", `translate(${String(n.x)},${String(n.y)})`);
      n.minimapRect.setAttribute("x", String(n.x));
      n.minimapRect.setAttribute("y", String(n.y));
      n.overviewLabel.setAttribute("transform", `translate(${String(n.x + NODEW / 2)},${String(n.y + NODEH / 2)})`);
    }
    gE.style.opacity = String(edgesOpacity(m, e));
  };
  ctx.width = mw;
  ctx.height = mh;
  flyToArrangement(ctx, m, r, ms);
  const done = (): void => {
    place(1);
    ctx.mode = m;
    ctx.morphing = false;
    gE.style.display = m === "time" ? "none" : "";
    gE.style.opacity = "";
    tl.style.display = m === "time" ? "" : "none";
    render(ctx);
    apply(ctx);
  };
  tl.style.display = "";
  tl.style.opacity = m === "time" ? "0" : "1";
  gE.style.display = "";
  if (ms === 0) {
    done();

    return;
  }
  const step = (now: number): void => {
    t0 ??= now;
    const u = Math.min(1, (now - t0) / ms);
    const e = easeInOutCubic(u);
    place(e);
    tl.style.opacity = String(timelineOpacity(m, e));
    apply(ctx);
    if (u < 1) requestAnimationFrame(step);
    else {
      tl.style.opacity = "";
      done();
    }
  };
  requestAnimationFrame(step);
}
