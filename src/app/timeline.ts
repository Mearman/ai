import { categories, categoryKeys } from "../data/categories.ts";
import { years } from "../data/years.ts";
import { compareStrings } from "../graph/compare.ts";
import { NODEH, NODEW, PAD } from "../layout/constants.ts";
import type { Point } from "../layout/types.ts";
import * as graphStyles from "../styles/graph.css.ts";
import * as states from "../styles/states.css.ts";
import { setVar } from "./cards.ts";
import { htmlElement, svgElement } from "./dom.ts";
import { render, select } from "./selection.ts";
import type { Ctx, EdgeView, Mode, NodeView } from "./types.ts";
import { apply, flyTo, KMIN } from "./viewport.ts";

/** The timeline's left margin, where the years are written. */
const TLX0 = 190;
/** Vertical gap between two cards in the timeline. */
const GAPV = 84;
/** Horizontal gutter between two area columns. */
const TGUT = 150;
/** Width of an area column. */
const TSL = NODEW + TGUT;
const TLG = { HALF: GAPV / 2, TR: 9, LN: 9, CH: 6 } as const;

/**
 * The timeline: the same cards sorted vertically by the year their idea first appeared.
 * One band per year, oldest at the top; across, one column per area. Dependencies are drawn only for the card you hover or select.
 */
export function buildTimeline(ctx: Ctx): void {
  const LM = TLX0;
  const BAND = 96;
  const byYear = new Map<number, NodeView[]>();
  for (const n of ctx.nodes) {
    const entry = years[n.id];
    const y = entry ? entry[0] : 2000;
    n.year = y;
    const list = byYear.get(y);
    if (list) list.push(n);
    else byYear.set(y, [n]);
  }
  const ys = Array.from(byYear.keys()).sort((a, b) => a - b);
  let y = PAD + 34;
  const axis = ctx.shell.timelineAxis;
  ctx.timelineWidth = LM + categoryKeys.length * TSL + PAD;
  for (const yr of ys) {
    const stack = new Map<number, number>();
    let mx = 0;
    const group = byYear.get(yr);
    if (group === undefined) throw new Error(`No cards for ${yr}`);
    group.sort((a, b) => compareStrings(a.label, b.label));
    const done = new Set<string>();
    const order: NodeView[] = [];
    let left = group.slice();
    /* inside a year a card is placed after every prerequisite from the same year, so every edge runs strictly downward */
    while (left.length) {
      const nx = left.filter((n) => n.node.deps.every((d) => nodeOf(ctx, d).year !== yr || done.has(d)));
      if (!nx.length) throw new Error(`dependency cycle in ${yr}`);
      for (const n of nx) {
        done.add(n.id);
        order.push(n);
      }
      left = left.filter((n) => !done.has(n.id));
    }
    for (const n of order) {
      const c = categoryKeys.indexOf(n.area);
      let j = stack.get(c) ?? 0;
      for (const d of n.node.deps) {
        const dn = nodeOf(ctx, d);
        if (dn.year === yr) j = Math.max(j, dn.row + 1);
      }
      n.row = j;
      stack.set(c, j + 1);
      if (j + 1 > mx) mx = j + 1;
      n.tx = LM + c * TSL + TGUT / 2;
      n.ty = y + j * (NODEH + GAPV);
    }
    const rule = svgElement("line", { x1: 8, x2: ctx.timelineWidth - 8, y1: y - 22, y2: y - 22 }, axis);
    rule.setAttribute("class", graphStyles.timelineRule);
    const lab = svgElement("text", { x: 10, y: y + 14 }, axis);
    lab.setAttribute("class", graphStyles.timelineYear);
    lab.textContent = String(yr);
    y += mx * (NODEH + GAPV) - GAPV + BAND;
  }
  ctx.timelineHeight = y - BAND + PAD;
  categoryKeys.forEach((k, c) => {
    const sp = htmlElement("span", { "data-c": c }, [categories[k].name]);
    sp.classList.add(graphStyles.timelineColumn);
    setVar(sp, graphStyles.accent, categories[k].colour);
    ctx.shell.timelineColumns.appendChild(sp);
  });
}

function nodeOf(ctx: Ctx, id: string): NodeView {
  const n = ctx.nodeById.get(id);
  if (!n) throw new Error(`Unknown concept ${id}`);
  return n;
}

/** Positions the area column headers over the timeline. */
export function placeColumns(ctx: Ctx): void {
  const tc = ctx.shell.timelineColumns;
  tc.style.display = ctx.mode === "time" && !ctx.morphing ? "block" : "none";
  if (tc.style.display === "none") return;
  const t = ctx.view;
  const k = t.k;
  const w = k >= 0.6 ? NODEW * k : Math.max(40, TSL * k - 6);
  const fs = k >= 0.5 ? 11 : k >= 0.3 ? 10 : 9;
  for (const sp of Array.from(tc.children)) {
    if (!(sp instanceof HTMLElement)) throw new Error("Timeline column is not an element");
    const c = Number(sp.getAttribute("data-c"));
    sp.style.left = `${t.x + (TLX0 + c * TSL + TGUT / 2 + NODEW / 2) * k - w / 2}px`;
    sp.style.width = `${w}px`;
    sp.style.fontSize = `${fs}px`;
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
  let d = `M${first[0]},${first[1]}`;
  for (let i = 1; i < pts.length - 1; i++) {
    const p0 = pts[i - 1];
    const p1 = pts[i];
    const p2 = pts[i + 1];
    if (p0 === undefined || p1 === undefined || p2 === undefined) throw new Error("Route point out of range");
    const l1 = Math.hypot(p1[0] - p0[0], p1[1] - p0[1]);
    const l2 = Math.hypot(p2[0] - p1[0], p2[1] - p1[1]);
    const c = Math.min(r, l1 / 2, l2 / 2);
    if (c < 0.5) {
      d += ` L${p1[0]},${p1[1]}`;
      continue;
    }
    d += ` L${p1[0] + ((p0[0] - p1[0]) / l1) * c},${p1[1] + ((p0[1] - p1[1]) / l1) * c} L${p1[0] + ((p2[0] - p1[0]) / l2) * c},${p1[1] + ((p2[1] - p1[1]) / l2) * c}`;
  }
  return `${d} L${last[0]},${last[1]}`;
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
  readonly cls: "all" | "hl" | "dim" | "pre" | "post";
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

/** Draws the timeline edges for the current selection and records their routes on the edges. */
export function tlLines(
  ctx: Ctx,
  f: string | null,
  A: ReadonlySet<string> | null,
  D: ReadonlySet<string> | null,
  fe: EdgeView | null,
): void {
  const g = ctx.shell.timelineEdges;
  const items: Item[] = [];
  ctx.edges.forEach((e, i) => {
    let cls: "all" | "hl" | "dim" | "pre" | "post" | "" = "all";
    if (fe) cls = e === fe ? "hl" : "dim";
    else if (f && A && D) {
      const inA = (e.edge.to === f || A.has(e.edge.to)) && (e.edge.from === f || A.has(e.edge.from));
      const inD = (e.edge.from === f || D.has(e.edge.from)) && (e.edge.to === f || D.has(e.edge.to));
      cls = inA ? "pre" : inD ? "post" : "";
    }
    e.timelinePoints = null;
    e.timelineAnchors = null;
    e.timelinePath = null;
    if (!cls || ctx.mode !== "time") {
      const existing = ctx.timelineEdgeEls.get(i);
      if (existing) existing.group.style.display = "none";
      return;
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
  });
  if (!items.length) return;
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
  /* vertical lanes inside each gutter. The order of the lanes decides which runs cross: a run that arrives from the left crosses every
     lane to its left that spans its height. So the order is searched (insertion moves on the pairwise crossing counts), then lanes are
     packed: a run takes the first lane beyond every earlier run whose span overlaps its own. */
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
    if (list) list.push(it);
    else gut.set(key, [it]);
  }
  for (const [, L] of ascending(gut)) {
    const n = L.length;
    const M: number[][] = [];
    const inside = (y: number, p: Item): boolean => y > p.lo + 1 && y < p.hi - 1;
    for (let i = 0; i < n; i++) {
      const row: number[] = [];
      M[i] = row;
      for (let j = 0; j < n; j++) {
        /* cost if L[i] lies to the left of L[j] */
        let c = 0;
        const Li = L[i];
        const Lj = L[j];
        if (Li === undefined || Lj === undefined) throw new Error("Lane index out of range");
        if (i !== j) {
          for (const q of Lj.att) if (q[1] === 0 && inside(q[0], Li)) c++;
          for (const q of Li.att) if (q[1] === 1 && inside(q[0], Lj)) c++;
        }
        row[j] = c;
      }
    }
    const cost = (i: number, j: number): number => {
      const v = M[i]?.[j];
      if (v === undefined) throw new Error("Lane cost out of range");
      return v;
    };
    const at = (k: number): Item => {
      const v = L[k];
      if (v === undefined) throw new Error("Lane index out of range");
      return v;
    };
    let ord = L.map((_, k) => k).sort((p, q) => {
      const mp = (at(p).lo + at(p).hi) / 2;
      const mq = (at(q).lo + at(q).hi) / 2;
      return at(p).att[0][1] + at(p).att[1][1] - (at(q).att[0][1] + at(q).att[1][1]) || mp - mq;
    });
    for (let pass = 0; pass < 6; pass++) {
      let moved = false;
      for (let u = 0; u < n; u++) {
        const it0 = ord[u];
        if (it0 === undefined) throw new Error("Lane order out of range");
        const rest = ord.slice(0, u).concat(ord.slice(u + 1));
        let bestP = u;
        let bestC = Infinity;
        let cur = 0;
        /* cost of placing it0 at each position among the rest */
        for (let pos = 0; pos <= rest.length; pos++) {
          let c = 0;
          for (let v = 0; v < pos; v++) c += cost(rest[v] ?? 0, it0);
          for (let v = pos; v < rest.length; v++) c += cost(it0, rest[v] ?? 0);
          if (pos === u) cur = c;
          if (c < bestC - 1e-9) {
            bestC = c;
            bestP = pos;
          }
        }
        if (bestC < cur - 1e-9) {
          rest.splice(bestP, 0, it0);
          ord = rest;
          moved = true;
        }
      }
      if (!moved) break;
    }
    const slots: { it: Item; sl: number }[] = [];
    for (const k of ord) {
      const it = at(k);
      let sl = 0;
      for (const r of slots) if (!(it.hi < r.it.lo - 6 || it.lo > r.it.hi + 6)) sl = Math.max(sl, r.sl + 1);
      it.ls = sl;
      slots.push({ it, sl });
    }
    let ns = 0;
    for (const it of L) ns = Math.max(ns, it.ls + 1);
    const st = ns > 1 ? Math.min(TLG.LN, (TGUT - 16) / (ns - 1)) : 0;
    for (const it of L) it.lx = it.gx + (it.ls - (ns - 1) / 2) * st;
  }
  /* anchors along each card's side, ordered by where their lane is, so neighbouring edges do not cross at the card */
  const ports = new Map<string, PortEntry[]>();
  const addPort = (key: string, entry: PortEntry): void => {
    const list = ports.get(key);
    if (list) list.push(entry);
    else ports.set(key, [entry]);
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
    L.forEach((q, j) => {
      const x = n.x + ((j + 1) * NODEW) / (m + 1);
      if (q.end === "a") q.it.ax = x;
      else q.it.bx = x;
    });
  }
  /* tracks inside each horizontal gap. Each run has a short stub at either end that goes up or down to a card or a gutter lane; a run
     crosses a stub if it lies between the stub's track and the side the stub heads for. Those crossings are avoided by ordering the
     tracks: a stub inside another run's span must sit nearer the side it heads for. Runs that do not conflict share a track. */
  const chans = new Map<number, Seg[]>();
  const trackCount = new Map<number, number>();
  const seg = (it: Item, which: "A" | "B", y: number, x0: number, x1: number, ends: Seg["ends"]): void => {
    const key = Math.round(y);
    const s: Seg = { it, which, key, lo: Math.min(x0, x1), hi: Math.max(x0, x1), ends, pre: [], t: -1 };
    const list = chans.get(key);
    if (list) list.push(s);
    else chans.set(key, [s]);
    if (which === "A") it.sA = s;
    else it.sB = s;
  };
  for (const it of items) {
    const cardA: Side = it.sa === "b" ? "u" : "d";
    const cardB: Side = it.sb === "t" ? "d" : "u";
    if (it.direct) continue;
    if (it.same)
      seg(it, "A", it.yA, it.ax, it.bx, [
        { x: it.ax, side: cardA },
        { x: it.bx, side: cardB },
      ]);
    else {
      const dirA: Side = it.yB > it.yA ? "d" : "u";
      const dirB: Side = it.yB > it.yA ? "u" : "d";
      const lx = lane(it);
      seg(it, "A", it.yA, it.ax, lx, [
        { x: it.ax, side: cardA },
        { x: lx, side: dirA },
      ]);
      seg(it, "B", it.yB, lx, it.bx, [
        { x: it.bx, side: cardB },
        { x: lx, side: dirB },
      ]);
    }
  }
  for (const [key, L] of ascending(chans)) {
    for (const S of L) {
      for (const T of L) {
        if (S === T) continue;
        for (const e of T.ends) {
          if (e.x > S.lo + 0.5 && e.x < S.hi - 0.5) {
            /* S must lie on the far side of T from where the stub heads */
            if (e.side === "u") S.pre.push(T);
            else T.pre.push(S);
          }
        }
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
        let ok = true;
        for (const r of rows[t] ?? []) if (!(S.hi < r.lo - 4 || S.lo > r.hi + 4)) ok = false;
        if (ok) {
          const row = rows[t] ?? [];
          row.push(S);
          rows[t] = row;
          S.t = t;
          break;
        }
      }
    }
    trackCount.set(key, rows.length);
  }
  const yOf = (S: Seg, base: number): number => {
    const n = trackCount.get(S.key);
    if (n === undefined) throw new Error("Unknown channel");
    const st = n > 1 ? Math.min(TLG.TR, (GAPV - 14) / (n - 1)) : 0;
    return base + (S.t - (n - 1) / 2) * st;
  };
  for (const it of items) {
    const sA = it.sA;
    const sB = it.sB;
    const yA = it.direct ? 0 : sA === undefined ? 0 : yOf(sA, it.yA);
    const yB = it.direct ? 0 : it.same ? yA : sB === undefined ? 0 : yOf(sB, it.yB);
    const a = it.a;
    const b = it.b;
    const y0 = it.sa === "b" ? a.y + NODEH : a.y;
    const y1 = it.sb === "t" ? b.y : b.y + NODEH;
    let pts: Point[];
    if (it.direct)
      pts = [
        [it.ax, y0],
        [it.ax, (y0 + y1) / 2],
        [it.bx, (y0 + y1) / 2],
        [it.bx, y1],
      ];
    else if (it.same)
      pts = [
        [it.ax, y0],
        [it.ax, yA],
        [it.bx, yA],
        [it.bx, y1],
      ];
    else {
      const lx = lane(it);
      pts = [
        [it.ax, y0],
        [it.ax, yA],
        [lx, yA],
        [lx, yB],
        [it.bx, yB],
        [it.bx, y1],
      ];
    }
    let el = ctx.timelineEdgeEls.get(it.i);
    if (!el) {
      const group = svgElement("g", {}, g);
      const halo = svgElement("path", {}, group);
      halo.setAttribute("class", graphStyles.timelineHalo);
      const line = svgElement("path", {}, group);
      el = { group, halo, line };
      ctx.timelineEdgeEls.set(it.i, el);
    }
    it.e.timelinePoints = pts;
    it.e.timelineAnchors = [it.ax, it.bx];
    const d = chamfer(pts, 6);
    it.e.timelinePath = d;
    if (it.cls === "hl") el.group.parentNode?.appendChild(el.group);
    el.halo.setAttribute("d", d);
    el.line.setAttribute("d", d);
    el.line.setAttribute("class", `${graphStyles.timelineEdge} ${states[it.cls]}`);
    el.group.style.display = "";
  }
}

function lane(it: Item): number {
  if (it.lx === null) throw new Error(`Edge ${it.i} has no lane`);
  return it.lx;
}

/** Switches between the dependency layout and the timeline, moving the cards and the camera together. */
export function setMode(ctx: Ctx, m: Mode): void {
  if (m === ctx.mode || ctx.morphing) return;
  if (ctx.selected) select(ctx, null);
  for (const b of ctx.shell.modeButtons) b.setAttribute("aria-pressed", b.getAttribute("data-m") === m ? "true" : "false");
  const to = m === "time" ? "t" : "d";
  const from = ctx.nodes.map((n): [number, number] => [n.x, n.y]);
  const r = ctx.shell.stage.getBoundingClientRect();
  let t0: number | null = null;
  let ms = 800;
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) ms = 0;
  ctx.morphing = true;
  ctx.hovered = null;
  const tl = ctx.shell.timeline;
  const mw = m === "time" ? ctx.timelineWidth : ctx.dependencyWidth;
  const mh = m === "time" ? ctx.timelineHeight : ctx.dependencyHeight;
  ctx.shell.minimapSvg.setAttribute("viewBox", `0 0 ${mw} ${mh}`);
  ctx.shell.minimapSvg.style.height = m === "time" ? "30vh" : "";
  const gE = ctx.shell.edges;
  const place = (e: number): void => {
    ctx.nodes.forEach((n, i) => {
      const f = from[i];
      if (f === undefined) throw new Error("Missing start position");
      const tx = to === "t" ? n.tx : n.dx;
      const ty = to === "t" ? n.ty : n.dy;
      n.x = f[0] + (tx - f[0]) * e;
      n.y = f[1] + (ty - f[1]) * e;
      n.el.setAttribute("transform", `translate(${n.x},${n.y})`);
      n.minimapRect.setAttribute("x", String(n.x));
      n.minimapRect.setAttribute("y", String(n.y));
      n.overviewLabel.setAttribute("transform", `translate(${n.x + NODEW / 2},${n.y + NODEH / 2})`);
    });
    gE.style.opacity = String(m === "time" ? Math.max(0, 1 - e * 2.2) : Math.max(0, (e - 0.55) / 0.45));
  };
  ctx.width = mw;
  ctx.height = mh;
  /* the camera travels with the cards */
  const top = 64;
  if (m === "time") {
    const k2 = Math.max(KMIN, Math.min(0.9, r.width / ctx.timelineWidth));
    const wy2 = (r.height / 2 - top) / k2;
    flyTo(ctx, ctx.timelineWidth / 2, wy2, k2, ms);
  } else {
    const k2 = Math.min(r.width / ctx.dependencyWidth, (r.height - top) / ctx.dependencyHeight);
    const ty2 = top + (r.height - top - ctx.dependencyHeight * k2) / 2;
    flyTo(ctx, ctx.dependencyWidth / 2, (r.height / 2 - ty2) / k2, k2, ms);
  }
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
  if (!ms) {
    done();
    return;
  }
  const step = (now: number): void => {
    if (t0 === null) t0 = now;
    const u = Math.min(1, (now - t0) / ms);
    const e = u < 0.5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2;
    place(e);
    tl.style.opacity = String(m === "time" ? Math.max(0, (e - 0.5) / 0.5) : Math.max(0, 1 - e * 2.2));
    apply(ctx);
    if (u < 1) requestAnimationFrame(step);
    else {
      tl.style.opacity = "";
      done();
    }
  };
  requestAnimationFrame(step);
}
