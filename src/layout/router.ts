import type { Graph } from "../graph/graph.ts";
import { at } from "./at.ts";
import {
  BEND_CROSSING_COST,
  CLEARANCE,
  D,
  EMPTY_CHANNEL_HEIGHT,
  EPSILON,
  GRAZE_COST,
  GUT,
  HOP,
  JOG_THRESHOLD,
  KL,
  LP,
  MARG,
  MAX_TRACK_SWAP_PASSES,
  NODEH,
  NODEW,
  NUDGE_STEP,
  PAD,
  PORT_PITCH,
  PORT_SPARE_WIDTH,
  SLOTW,
  SMALLER_JOGS,
  TOUCH,
  TP,
  TRACK_MARGIN,
  TRACK_POLISH_PASSES,
} from "./constants.ts";
import { orient } from "./geometry.ts";
import { Route } from "./types.ts";
import type { ChannelItem, Lane, Pass, Placed, Point, RouteStats, StoredLayout } from "./types.ts";

/** One straight piece of a route, with the hops that cross it. */
interface Segment {
  readonly start: Point;
  readonly end: Point;
  readonly len: number;
  /** 0 vertical, 1 diagonal, 2 horizontal: the order in which a segment prefers to hop. */
  readonly rank: number;
  readonly hops: number[];
}

export interface RoutedPaths {
  /** Per route, in route order. */
  readonly d: readonly string[];
  readonly dPlain: readonly string[];
  readonly stats: RouteStats;
}

/** Larger than any distance on the page, the starting value of a minimum. */
const FAR = 1e9;

/** How many nudge steps either side of its even spread a port may be tried at. */
const MAX_NUDGE_STEPS = 3;

/** Offsets from its even spread that a port is tried at, nearest first. */
function portNudges(): number[] {
  const nudges = [0];
  for (let step = 1; step <= MAX_NUDGE_STEPS; step++) nudges.push(step * NUDGE_STEP, -step * NUDGE_STEP);

  return nudges;
}

const PORT_NUDGES: readonly number[] = portNudges();

/** Jog sizes tried in turn, the full jog first. */
const JOG_SIZES: readonly number[] = [
  D,
  SMALLER_JOGS.wide,
  SMALLER_JOGS.medium,
  SMALLER_JOGS.narrow,
  SMALLER_JOGS.tight,
  SMALLER_JOGS.fine,
  SMALLER_JOGS.least,
];

/** Free room a hop needs at either end of its segment. */
const HOP_END_ROOM = 0.5;

/** Offset of the first track below a channel's top edge. */
const TRACK_TOP = D + TRACK_MARGIN;

function ptSeg(p: Point, a: Point, b: Point): number {
  const dx = b[0] - a[0];
  const dy = b[1] - a[1];
  const l = dx * dx + dy * dy;
  let t = l !== 0 ? ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / l : 0;
  t = t < 0 ? 0 : t > 1 ? 1 : t;

  return Math.hypot(p[0] - a[0] - t * dx, p[1] - a[1] - t * dy);
}

function segDist(a: Point, b: Point, c: Point, d: Point): number {
  return Math.min(ptSeg(a, c, d), ptSeg(b, c, d), ptSeg(c, a, b), ptSeg(d, a, b));
}

function storedPorts(
  ports: Readonly<Record<string, readonly [number, number]>>,
  key: string,
): readonly [number, number] {
  const found = ports[key];
  if (found === undefined) throw new Error(`no ports for ${key}`);

  return found;
}

/** Number of track rows a channel's passes use: one more than the highest track index. */
function trackCount(items: readonly ChannelItem[]): number {
  let count = 0;
  for (const it of items) if (it.ps.t + 1 > count) count = it.ps.t + 1;

  return count;
}

/** Height of a channel with `tracks` horizontal tracks. */
function channelHeightFor(tracks: number): number {
  return tracks === 0 ? EMPTY_CHANNEL_HEIGHT : 2 * TRACK_TOP + (tracks - 1) * TP;
}

/** Left and right end of a pass's horizontal run. */
function runExtent(ps: Readonly<Pass>): readonly [number, number] {
  return [Math.min(ps.xin, ps.xout), Math.max(ps.xin, ps.xout)];
}

/** Whether `ps` moves sideways at all, so it needs a track. */
function isJog(ps: Readonly<Pass>): boolean {
  return Math.abs(ps.xin - ps.xout) > JOG_THRESHOLD;
}

/** Crossings that the track order `ord` (track id to position) leaves between the passes in `movers`. */
function trackOrderCost(movers: readonly ChannelItem[], ord: readonly number[]): number {
  const pos: number[] = [];
  ord.forEach((rw, p) => {
    pos[rw] = p;
  });
  let cost = 0;
  for (const a of movers) {
    const pa = at(pos, a.ps.t);
    for (const b of movers) {
      if (a === b) continue;
      const pb = at(pos, b.ps.t);
      const [lo, hi] = runExtent(b.ps);
      if (pb < pa && a.ps.xin > lo && a.ps.xin < hi) cost++;
      if (pb > pa && a.ps.xout > lo && a.ps.xout < hi) cost++;
    }
  }

  return cost;
}

/**
 * Reorders the track rows to cut crossings: a descending vertical crosses every row above its own that spans it, an
 * ascending one every row below. Adjacent rows are swapped while that lowers the count.
 */
function reorderTracks(movers: readonly ChannelItem[], rows: number): void {
  const ord: number[] = [];
  for (let q0 = 0; q0 < rows; q0++) ord.push(q0); /* ord[pos] = row id */
  const swapWithNext = (p: number): void => {
    const t0 = at(ord, p);
    ord[p] = at(ord, p + 1);
    ord[p + 1] = t0;
  };
  let cc0 = trackOrderCost(movers, ord);
  let moved = true;
  let guard = 0;
  while (moved && guard++ < MAX_TRACK_SWAP_PASSES) {
    moved = false;
    for (let p = 0; p < rows - 1; p++) {
      swapWithNext(p);
      const c1 = trackOrderCost(movers, ord);
      if (c1 < cc0) {
        cc0 = c1;
        moved = true;
      } else {
        swapWithNext(p);
      }
    }
  }
  const pos: number[] = [];
  ord.forEach((rw, p) => {
    pos[rw] = p;
  });
  for (const it of movers) it.ps.t = at(pos, it.ps.t);
}

/** A channel being polished: its index, the passes that have a track and how many tracks they use. */
interface TrackedChannel {
  readonly c: number;
  readonly movers: readonly ChannelItem[];
  readonly nt: number;
}

/** Whether track `row` has room for the run `[lo, hi]` beside every other run of `movers` already on it. */
function trackFree(movers: readonly ChannelItem[], self: ChannelItem, row: number, run: readonly [number, number]): boolean {
  const [lo, hi] = run;

  return movers.every((o) => {
    if (o === self || o.ps.t !== row) return true;
    const [l2, h2] = runExtent(o.ps);

    return h2 + MARG <= lo || hi + MARG <= l2;
  });
}

/** Renumbers the tracks of `movers` so that no row is left empty. */
function closeUpTracks(movers: readonly ChannelItem[]): void {
  const used = new Set<number>();
  for (const it of movers) used.add(it.ps.t);
  const map = new Map<number, number>();
  let next = 0;
  for (const r of [...used].sort((a, b) => a - b)) map.set(r, next++);
  for (const it of movers) {
    const mapped = map.get(it.ps.t);
    if (mapped === undefined) throw new Error("track without a row");
    it.ps.t = mapped;
  }
}

/** The polyline of one pass through a channel whose top edge is at `top`, relative to the channel (`top` is 0 there). */
function passOutline(ps: Readonly<Pass>, top: number, bot: number): Point[] {
  if (ps.t < 0) return [[ps.xin, bot]];
  const yt = top + D + TRACK_MARGIN + ps.t * TP;
  const dx = ps.xout - ps.xin;
  const sg = dx > 0 ? 1 : -1;
  const d = ps.d;

  return [[ps.xin, yt - d], [ps.xin + sg * d, yt], [ps.xout - sg * d, yt], [ps.xout, yt + d], [ps.xout, bot]];
}

/** The straight pieces of a route, one per step of its polyline. */
function segmentsOf(r: Route): Segment[] {
  const out: Segment[] = [];
  for (let i = 1; i < r.pts.length; i++) {
    const start = at(r.pts, i - 1);
    const end = at(r.pts, i);
    const dx = end[0] - start[0];
    const dy = end[1] - start[1];
    out.push({
      start,
      end,
      len: Math.hypot(dx, dy),
      rank: Math.abs(dx) < EPSILON ? 0 : Math.abs(dy) < EPSILON ? 2 : 1,
      hops: [],
    });
  }

  return out;
}

/** Whether a hop of radius `HOP` at distance `pos` along `sg` has room: clear of both ends and of every other hop. */
function hopFits(sg: Segment, pos: number): boolean {
  if (pos - HOP < HOP_END_ROOM || pos + HOP > sg.len - HOP_END_ROOM) return false;

  return sg.hops.every((hop) => Math.abs(hop - pos) >= 2 * HOP + 1);
}

/** Records a hop for the crossing of `p` and `q` if they cross; returns 1 for a crossing and 0 otherwise. */
function hopCrossing(p: Segment, q: Segment): number {
  const d1 = orient(q.start, q.end, p.start);
  const d2 = orient(q.start, q.end, p.end);
  if (d1 * d2 >= 0) return 0;
  const d3 = orient(p.start, p.end, q.start);
  const d4 = orient(p.start, p.end, q.end);
  if (d3 * d4 >= 0) return 0;
  const tp = (d1 / (d1 - d2)) * p.len;
  const tq = (d3 / (d3 - d4)) * q.len;
  /* preferred hopper: horizontal, then diagonal, then vertical; on a tie the later edge hops */
  const first: readonly [Segment, number, Segment, number] = p.rank > q.rank ? [p, tp, q, tq] : [q, tq, p, tp];
  const [hopper, hopAt, other, otherAt] = first;
  if (hopFits(hopper, hopAt)) hopper.hops.push(hopAt);
  else if (hopFits(other, otherAt)) other.hops.push(otherAt);

  return 1;
}

/** The SVG path of a route with a semicircular hop at every recorded crossing, and the number of hops it draws. */
function hoppedPath(own: readonly Segment[]): { readonly path: string; readonly hops: number } {
  const head = at(own, 0);
  let path = `M${head.start[0].toFixed(1)},${head.start[1].toFixed(1)}`;
  let hops = 0;
  for (const sg of own) {
    const ux = (sg.end[0] - sg.start[0]) / sg.len;
    const uy = (sg.end[1] - sg.start[1]) / sg.len;
    const radius = String(HOP);
    for (const pos of sg.hops.sort((p, q) => p - q)) {
      const ax = sg.start[0] + ux * (pos - HOP);
      const ay = sg.start[1] + uy * (pos - HOP);
      const bx = sg.start[0] + ux * (pos + HOP);
      const by = sg.start[1] + uy * (pos + HOP);
      const sweep = (Math.abs(ux) > EPSILON ? ux > 0 : uy > 0) ? 1 : 0;
      path += ` L${ax.toFixed(1)},${ay.toFixed(1)} A${radius},${radius} 0 0 ${String(sweep)} ${bx.toFixed(1)},${by.toFixed(1)}`;
      hops++;
    }
    path += ` L${sg.end[0].toFixed(1)},${sg.end[1].toFixed(1)}`;
  }

  return { path, hops };
}

/** Number of segments that are neither vertical, horizontal nor at 45 degrees. */
function countNonOctilinear(segs: readonly Segment[]): number {
  let bad = 0;
  for (const q of segs) {
    const dx = Math.abs(q.end[0] - q.start[0]);
    const dy = Math.abs(q.end[1] - q.start[1]);
    if (!(dx < EPSILON || dy < EPSILON || Math.abs(dx - dy) < EPSILON)) bad++;
  }

  return bad;
}

/**
 * Octilinear channel routing. Rows of cards are separated by horizontal channels. Every edge leaves its source
 * straight down, travels sideways only inside a channel (on a private track, with 45-degree jogs), and crosses
 * intermediate rows only in the vertical lanes of the gutters between card slots, which are free by construction.
 * So every segment is vertical, horizontal or 45 degrees, and no edge touches a card.
 */
export class Router {
  readonly routes: Route[];

  readonly rows: number;

  readonly minS: number;

  readonly maxS: number;

  /** Number of gutters. */
  readonly gutters: number;

  readonly width: number;

  /** Lane occupancy: gutter, lane, row. */
  readonly occupied: boolean[][][] = [];

  chPass: ChannelItem[][] = [];

  chH: number[] = [];

  rowY: number[] = [];

  height = 0;

  /** True while the cost of a channel counts crossings only, ignoring bends and grazing. */
  private pure = false;

  readonly graph: Graph;

  readonly placed: readonly Placed[];

  constructor(graph: Graph, placed: readonly Placed[]) {
    this.graph = graph;
    this.placed = placed;
    const byId = new Map(placed.map((p) => [p.node.id, p]));
    const lookup = (id: string): Placed => {
      const found = byId.get(id);
      if (found === undefined) throw new Error(`no placement for ${id}`);

      return found;
    };
    this.rows = Math.max(...placed.map((p) => p.col)) + 1;
    this.minS = Math.min(...placed.map((p) => p.s));
    this.maxS = Math.max(...placed.map((p) => p.s));
    this.gutters = this.maxS - this.minS + 2;
    this.width = (this.gutters - 1) * SLOTW + PAD * 2;
    this.routes = graph.edges.map((edge, i) => new Route(i, edge, lookup(edge.from), lookup(edge.to)));
    for (let g = 0; g < this.gutters; g++) {
      const lanes: boolean[][] = [];
      for (let k = 0; k < KL; k++) lanes.push(new Array<boolean>(this.rows).fill(false));
      this.occupied.push(lanes);
    }
  }

  /** Centre of gutter `g`, counted from the leftmost slot. */
  gx(g: number): number {
    return PAD + (g - this.minS) * SLOTW;
  }

  /** Centre of a card. */
  ncx(n: Placed): number {
    return this.gx(n.s) + GUT / 2 + NODEW / 2;
  }

  /** Horizontal position of lane `k` in gutter `g`. */
  private laneX(g: number, k: number): number {
    return this.gx(this.minS + g) + (k - (KL - 1) / 2) * LP;
  }

  laneOf(r: Route): Lane {
    if (r.lane === undefined) throw new Error(`no lane for ${r.a.node.id}->${r.b.node.id}`);

    return r.lane;
  }

  /** Marks the lane as taken (or free) over the channels from row `ra` to row `rb`. */
  occupy(lane: Readonly<Pick<Lane, "g" | "k">>, ra: number, rb: number, value: boolean): void {
    const column = at(at(this.occupied, lane.g), lane.k);
    for (let ch = ra; ch < rb; ch++) column[ch] = value;
  }

  /** Whether lane `k` of gutter `g` is free over every channel from row `ra` to row `rb`. */
  laneFree(g: number, k: number, ra: number, rb: number): boolean {
    const column = at(at(this.occupied, g), k);
    for (let ch = ra; ch < rb; ch++) {
      if (at(column, ch)) return false;
    }

    return true;
  }

  /** The long edges, widest first: the order lanes are handed out in. */
  longRoutes(): Route[] {
    return this.routes.filter((r) => r.span >= 2).sort((p, q) => q.span - p.span || p.i - q.i);
  }

  /**
   * Lanes: long edges (spanning 2 or more rows) get a vertical lane in a gutter, free over their whole row range.
   * Given a stored layout the lanes are read from it; without one they are searched for.
   */
  assignLanes(stored: StoredLayout | undefined): void {
    for (const r of this.longRoutes()) {
      if (stored === undefined) this.searchLane(r);
      else this.useStoredLane(r, stored);
    }
  }

  private useStoredLane(r: Route, stored: StoredLayout): void {
    const key = `${r.e.from}>${r.e.to}`;
    const pl = stored.lanes[key];
    if (pl === undefined) throw new Error(`stored layout has no lane for ${key}`);
    this.occupy({ g: pl[0], k: pl[1] }, r.ra, r.rb, true);
    r.setLane({ x: this.laneX(pl[0], pl[1]), g: pl[0], k: pl[1] });
  }

  /** Takes the free lane nearest to the ends of the edge, nearest to its source on a tie. */
  private searchLane(r: Route): void {
    const xa = this.ncx(r.a);
    const xb = this.ncx(r.b);
    const cand: { g: number; x: number; cost: number; da: number }[] = [];
    for (let g = 0; g < this.gutters; g++) {
      const x = this.gx(this.minS + g);
      cand.push({ g, x, cost: Math.abs(x - xa) + Math.abs(x - xb), da: Math.abs(x - xa) });
    }
    cand.sort((p, q) => p.cost - q.cost || p.da - q.da || p.g - q.g);
    for (const c of cand) {
      for (let k = 0; k < KL; k++) {
        if (!this.laneFree(c.g, k, r.ra, r.rb)) continue;
        this.occupy({ g: c.g, k }, r.ra, r.rb, true);
        r.setLane({ x: this.laneX(c.g, k), g: c.g, k });

        return;
      }
    }
    throw new Error(`no lane for ${r.a.node.id}->${r.b.node.id}`);
  }

  /**
   * Ports: distinct x positions along the card edges, ordered by where the edge heads; source and target ports are
   * offset. Given a stored layout the ports are read from it; without one they are spread across the card.
   */
  assignPorts(stored: StoredLayout | undefined): void {
    for (const n of this.placed) {
      const outs = this.routes.filter((r) => r.a === n);
      const ins = this.routes.filter((r) => r.b === n);
      if (stored !== undefined) {
        for (const r of [...outs, ...ins]) {
          if (stored.ports[`${r.e.from}>${r.e.to}`] === undefined) {
            throw new Error(`stored layout has no ports for ${r.e.from}>${r.e.to}`);
          }
        }
        for (const r of outs) r.px1 = at(storedPorts(stored.ports, `${r.e.from}>${r.e.to}`), 0);
        for (const r of ins) r.px2 = at(storedPorts(stored.ports, `${r.e.from}>${r.e.to}`), 1);
        continue;
      }
      for (const r of outs) r.fx = r.span >= 2 ? this.laneOf(r).x : this.ncx(r.b);
      for (const r of ins) r.fx = r.span >= 2 ? this.laneOf(r).x : this.ncx(r.a);
      this.spreadPorts(n, outs, "px1");
      this.spreadPorts(n, ins, "px2");
    }
  }

  private spreadPorts(n: Placed, routes: readonly Route[], key: "px1" | "px2"): void {
    if ((routes.length - 1) * PORT_PITCH > NODEW - PORT_SPARE_WIDTH) throw new Error(`too many ports on ${n.node.id}`);
    const list = [...routes].sort((p, q) => p.fx - q.fx || p.i - q.i);
    /* ports are spread evenly across the whole width of the card, so each edge has its own distinct anchor */
    const left = this.ncx(n) - NODEW / 2;
    const m = list.length;
    const chn = key === "px1" ? n.col : n.col - 1;
    const used: number[] = [];
    for (const q of this.routes) {
      if (q.span >= 2 && q.ra <= chn && chn < q.rb && q.lane !== undefined) used.push(q.lane.x);
    }
    for (const [i, r] of list.entries()) {
      const base = left + ((i + 1) * NODEW) / (m + 1);
      let best = base;
      let bestD = -1;
      /* keep clear of every other vertical in the channel, so edges never graze */
      for (const o of PORT_NUDGES) {
        const x = base + o;
        let d = FAR;
        for (const u of used) d = Math.min(d, Math.abs(u - x));
        if (d > bestD) {
          bestD = d;
          best = x;
        }
        if (d >= CLEARANCE) break;
      }
      r[key] = best;
      used.push(best);
    }
  }

  /** Assigns horizontal tracks to one channel (left-edge algorithm) and returns how many it uses. */
  trackChannel(list: readonly ChannelItem[]): number {
    const movers = list.filter((it) => isJog(it.ps));
    movers.sort((p, q) => {
      const [plo, phi] = runExtent(p.ps);
      const [qlo, qhi] = runExtent(q.ps);

      return plo - qlo || qhi - phi || p.r.i - q.r.i;
    });
    const ends: number[] = [];
    for (const it of movers) {
      const [lo, hi] = runExtent(it.ps);
      let t = -1;
      for (let j = 0; j < ends.length; j++) {
        if (at(ends, j) + MARG <= lo) {
          t = j;
          break;
        }
      }
      if (t < 0) {
        t = ends.length;
        ends.push(0);
      }
      ends[t] = hi;
      it.ps.t = t;
    }
    if (ends.length > 1) reorderTracks(movers, ends.length);

    return ends.length;
  }

  /** Jog size: normally D, but shortened when another vertical would otherwise cross right at a bend. */
  jogChannel(list: readonly ChannelItem[]): void {
    const vs: { x: number; r: Route }[] = [];
    for (const it of list) {
      vs.push({ x: it.ps.xin, r: it.r });
      if (isJog(it.ps)) vs.push({ x: it.ps.xout, r: it.r });
    }
    for (const it of list) it.ps.d = this.jogSize(it, vs);
  }

  /** The jog size of one pass: the first of the sizes that keeps clear of the other verticals, else the roomiest. */
  private jogSize(it: ChannelItem, vs: readonly { x: number; r: Route }[]): number {
    const ps = it.ps;
    const dx = ps.xout - ps.xin;
    const adx = Math.abs(dx);
    if (adx <= JOG_THRESHOLD) return 0;
    const sg = dx > 0 ? 1 : -1;
    let best = Math.min(D, adx / 2);
    let bestM = -1;
    for (const c of JOG_SIZES) {
      const d = Math.min(c, adx / 2);
      const b1 = ps.xin + sg * d;
      const b2 = ps.xout - sg * d;
      let m = FAR;
      for (const v of vs) {
        if (v.r === it.r) continue;
        m = Math.min(m, Math.abs(v.x - b1), Math.abs(v.x - b2));
      }
      if (m > bestM) {
        bestM = m;
        best = d;
      }
      if (m >= CLEARANCE) break;
    }

    return best;
  }

  /**
   * Passes through each channel, horizontal track assignment, row positions and the polyline of every route. With
   * `keepTracks` the existing track assignment is kept and only the geometry is rebuilt.
   */
  layoutRoutes(keepTracks = false): void {
    if (!keepTracks) this.buildPasses();
    const nTracks = keepTracks ? this.chPass.map((list) => trackCount(list)) : this.chPass.map((list) => this.trackChannel(list));
    this.chH = nTracks.map(channelHeightFor);
    this.rowY = [PAD];
    for (let rr = 0; rr < this.rows - 1; rr++) this.rowY.push(at(this.rowY, rr) + NODEH + at(this.chH, rr));
    this.height = at(this.rowY, this.rows - 1) + NODEH + PAD;
    for (const n of this.placed) {
      n.y = at(this.rowY, n.col);
      n.x = this.gx(n.s) + GUT / 2;
    }
    if (!keepTracks) for (const list of this.chPass) this.jogChannel(list);
    for (const r of this.routes) r.pts = this.polyline(r);
  }

  /** Creates the pass of every route through each channel it crosses, with no tracks assigned yet. */
  private buildPasses(): void {
    this.chPass = [];
    for (let c0 = 0; c0 < this.rows - 1; c0++) this.chPass.push([]);
    for (const r of this.routes) {
      r.passes = [];
      for (let c = r.ra; c < r.rb; c++) {
        const ps: Pass = {
          c,
          xin: c === r.ra ? r.px1 : this.laneOf(r).x,
          xout: c === r.rb - 1 ? r.px2 : this.laneOf(r).x,
          t: -1,
          d: 0,
        };
        r.passes.push(ps);
        at(this.chPass, c).push({ ps, r });
      }
    }
  }

  /** The polyline of a route through the laid-out channels, with repeated points dropped. */
  private polyline(r: Route): Point[] {
    const pts: Point[] = [[r.px1, at(this.rowY, r.ra) + NODEH]];
    for (const ps of r.passes) {
      const top = at(this.rowY, ps.c) + NODEH;
      pts.push(...passOutline(ps, top, top + at(this.chH, ps.c)));
    }
    pts.push([r.px2, at(this.rowY, r.rb)]);
    const clean: Point[] = [];
    for (const q of pts) {
      const l = clean[clean.length - 1];
      if (l === undefined || Math.abs(l[0] - q[0]) > EPSILON || Math.abs(l[1] - q[1]) > EPSILON) clean.push(q);
    }

    return clean;
  }

  private pairCost(P: readonly Point[], Q: readonly Point[]): number {
    let cr = 0;
    for (let a = 1; a < P.length; a++) {
      for (let b = 1; b < Q.length; b++) cr += this.segmentPairCost(at(P, a - 1), at(P, a), at(Q, b - 1), at(Q, b));
    }

    return cr;
  }

  /** Cost of the segment `pa0`-`pa1` against the segment `qb0`-`qb1`: a crossing, or grazing when they do not cross. */
  private segmentPairCost(pa0: Point, pa1: Point, qb0: Point, qb1: Point): number {
    const d1 = orient(qb0, qb1, pa0);
    const d2 = orient(qb0, qb1, pa1);
    const d3 = orient(pa0, pa1, qb0);
    const d4 = orient(pa0, pa1, qb1);
    if (d1 * d2 < 0 && d3 * d4 < 0) {
      const tp = d1 / (d1 - d2);
      const tq = d3 / (d3 - d4);
      const lp = Math.hypot(pa1[0] - pa0[0], pa1[1] - pa0[1]);
      const lq = Math.hypot(qb1[0] - qb0[0], qb1[1] - qb0[1]);

      /* a crossing right on a bend can't hop cleanly */
      return !this.pure && (Math.min(tp, 1 - tp) * lp < CLEARANCE || Math.min(tq, 1 - tq) * lq < CLEARANCE)
        ? BEND_CROSSING_COST
        : 1;
    }
    if (this.pure) return 0;
    if (
      Math.max(pa0[0], pa1[0]) + TOUCH < Math.min(qb0[0], qb1[0]) ||
      Math.max(qb0[0], qb1[0]) + TOUCH < Math.min(pa0[0], pa1[0]) ||
      Math.max(pa0[1], pa1[1]) + TOUCH < Math.min(qb0[1], qb1[1]) ||
      Math.max(qb0[1], qb1[1]) + TOUCH < Math.min(pa0[1], pa1[1])
    ) {
      return 0;
    }

    /* grazing / merging: worse than a clean crossing */
    return segDist(pa0, pa1, qb0, qb1) < TOUCH ? GRAZE_COST : 0;
  }

  /** Crossing cost of the channel's passes, laid out with the given track count. */
  private channelCost(list: readonly ChannelItem[], nt: number): number {
    const bot = channelHeightFor(nt);
    const P: Point[][] = list.map((it) => [[it.ps.xin, 0], ...passOutline(it.ps, 0, bot)]);
    let cost = 0;
    const B = P.map((p) => {
      let x0 = FAR;
      let x1 = -FAR;
      for (const q of p) {
        if (q[0] < x0) x0 = q[0];
        if (q[0] > x1) x1 = q[0];
      }

      return [x0 - TOUCH, x1 + TOUCH] as const;
    });
    for (let i = 0; i < P.length; i++) {
      for (let j = i + 1; j < P.length; j++) {
        const bi = at(B, i);
        const bj = at(B, j);
        if (at(list, i).r !== at(list, j).r && bi[1] >= bj[0] && bj[1] >= bi[0]) {
          cost += this.pairCost(at(P, i), at(P, j));
        }
      }
    }

    return cost;
  }

  /** The cost of one channel alone: its passes only meet each other, so a port swap can be judged locally. */
  chanCost(c: number): number {
    const list = at(this.chPass, c);
    const nt = this.trackChannel(list);
    this.jogChannel(list);

    return this.channelCost(list, nt);
  }

  private evalChan(c: number): number {
    const list = at(this.chPass, c);

    return this.channelCost(list, trackCount(list));
  }

  /**
   * Final polish of the track rows: a horizontal run may sit on any row where it clears the others, so move runs one
   * at a time to whichever free row crosses least, then close up empty rows.
   */
  optimiseTracks(): void {
    this.pure = true;
    this.chPass.forEach((list, c) => {
      this.optimiseChannel(c, list);
    });
    this.pure = false;
    this.layoutRoutes(true);
  }

  private optimiseChannel(c: number, list: readonly ChannelItem[]): void {
    const movers = list.filter((it) => it.ps.t >= 0);
    if (movers.length < 2) return;
    const nt = trackCount(movers);
    let best = this.evalChan(c);
    for (let pass = 0; pass < TRACK_POLISH_PASSES; pass++) {
      let moved = false;
      for (let index = 0; index < movers.length; index++) {
        const result = this.relocateRun({ c, movers, nt }, index, best);
        best = result.best;
        if (result.moved) moved = true;
      }
      if (!moved) break;
    }
    closeUpTracks(movers);
  }

  /** Tries run `index` of the channel on every other free track, keeping a move that lowers the cost below `best`. */
  private relocateRun(
    channel: Readonly<TrackedChannel>,
    index: number,
    best: number,
  ): { readonly best: number; readonly moved: boolean } {
    const { c, movers, nt } = channel;
    const it = at(movers, index);
    const run = runExtent(it.ps);
    let bestCost = best;
    let moved = false;
    let old = it.ps.t;
    for (let r = 0; r < nt; r++) {
      if (r === old || !trackFree(movers, it, r, run)) continue;
      it.ps.t = r;
      const cc = this.evalChan(c);
      if (cc < bestCost) {
        bestCost = cc;
        old = r;
        moved = true;
      } else {
        it.ps.t = old;
      }
    }

    return { best: bestCost, moved };
  }

  /** Keeps the first and last pass of a route in step with its anchors. */
  syncPasses(r: Route): void {
    at(r.passes, 0).xin = r.px1;
    at(r.passes, r.passes.length - 1).xout = r.px2;
  }

  /** Moves a route's lane to gutter `g`, lane `k`, and updates its passes. */
  applyLane(r: Route, g: number, k: number): void {
    r.setLane({ x: this.laneX(g, k), g, k });
    const last = r.passes.length - 1;
    for (const [i, ps] of r.passes.entries()) {
      ps.xin = i === 0 ? r.px1 : this.laneOf(r).x;
      ps.xout = i === last ? r.px2 : this.laneOf(r).x;
    }
  }

  /**
   * Crossings, an octilinearity check and line hops. At every crossing one edge draws a small semicircular hop over
   * the other: horizontal segments hop over everything, diagonals hop over verticals, and between two diagonals the
   * later edge hops. Hops bulge upward on screen (rightward on vertical segments). If the preferred segment has no
   * room (too close to a bend or another hop) the other one hops; only when neither fits is the crossing left plain.
   */
  routedPaths(): RoutedPaths {
    const segs = this.routes.map(segmentsOf);
    let bends = 0;
    let bad = 0;
    for (const a of segs) {
      bends += Math.max(0, a.length - 1);
      bad += countNonOctilinear(a);
    }
    let cr = 0;
    for (let i = 0; i < segs.length; i++) {
      for (let j = i + 1; j < segs.length; j++) {
        for (const p of at(segs, i)) {
          for (const q of at(segs, j)) cr += hopCrossing(p, q);
        }
      }
    }
    const d: string[] = [];
    const dPlain: string[] = [];
    let hopped = 0;
    for (const [ri, r] of this.routes.entries()) {
      const drawn = hoppedPath(at(segs, ri));
      d.push(drawn.path);
      hopped += drawn.hops;
      dPlain.push(`M${r.pts.map((q) => `${q[0].toFixed(1)},${q[1].toFixed(1)}`).join(" L")}`);
    }

    return { d, dPlain, stats: { crossings: cr, hopped, nonOctilinear: bad, bends } };
  }
}
