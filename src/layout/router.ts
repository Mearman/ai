import type { Graph } from "../graph/index.ts";
import { at } from "./at.ts";
import { D, GUT, HOP, KL, LP, MARG, NODEH, NODEW, PAD, SLOTW, TOUCH, TP } from "./constants.ts";
import type { ChannelItem, Lane, Pass, Placed, Point, Route, RouteStats, StoredLayout } from "./types.ts";

/** One straight piece of a route, with the hops that cross it. */
interface Segment {
  readonly x1: number;
  readonly y1: number;
  readonly x2: number;
  readonly y2: number;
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

function orient(ax: number, ay: number, bx: number, by: number, cx: number, cy: number): number {
  return (bx - ax) * (cy - ay) - (by - ay) * (cx - ax);
}

function ptSeg(p: Point, a: Point, b: Point): number {
  const dx = b[0] - a[0];
  const dy = b[1] - a[1];
  const l = dx * dx + dy * dy;
  let t = l ? ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / l : 0;
  t = t < 0 ? 0 : t > 1 ? 1 : t;

  return Math.hypot(p[0] - a[0] - t * dx, p[1] - a[1] - t * dy);
}

function segDist(a: Point, b: Point, c: Point, d: Point): number {
  return Math.min(ptSeg(a, c, d), ptSeg(b, c, d), ptSeg(c, a, b), ptSeg(d, a, b));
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
    this.routes = graph.edges.map((edge, i) => {
      const a = lookup(edge.from);
      const b = lookup(edge.to);

      return {
        i,
        e: edge,
        a,
        b,
        ra: a.col,
        rb: b.col,
        span: b.col - a.col,
        lane: undefined,
        px1: 0,
        px2: 0,
        fx: 0,
        passes: [],
        pts: [],
      };
    });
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

  laneOf(r: Route): Lane {
    if (r.lane === undefined) throw new Error(`no lane for ${r.a.node.id}->${r.b.node.id}`);

    return r.lane;
  }

  private occupy(g: number, k: number, ra: number, rb: number, value: boolean): void {
    const column = at(at(this.occupied, g), k);
    for (let ch = ra; ch < rb; ch++) column[ch] = value;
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
      if (stored !== undefined) {
        const key = `${r.e.from}>${r.e.to}`;
        const pl = stored.lanes[key];
        if (pl === undefined) throw new Error(`stored layout has no lane for ${key}`);
        this.occupy(pl[0], pl[1], r.ra, r.rb, true);
        r.lane = { x: this.gx(this.minS + pl[0]) + (pl[1] - (KL - 1) / 2) * LP, g: pl[0], k: pl[1] };
        continue;
      }
      const xa = this.ncx(r.a);
      const xb = this.ncx(r.b);
      const cand: { g: number; x: number; cost: number; da: number }[] = [];
      for (let g = 0; g < this.gutters; g++) {
        const x = this.gx(this.minS + g);
        cand.push({ g, x, cost: Math.abs(x - xa) + Math.abs(x - xb), da: Math.abs(x - xa) });
      }
      cand.sort((p, q) => p.cost - q.cost || p.da - q.da || p.g - q.g);
      for (let ci = 0; ci < cand.length && r.lane === undefined; ci++) {
        const c = at(cand, ci);
        for (let k = 0; k < KL && r.lane === undefined; k++) {
          let free = true;
          const column = at(at(this.occupied, c.g), k);
          for (let ch = r.ra; ch < r.rb; ch++) {
            if (at(column, ch)) {
              free = false;
              break;
            }
          }
          if (free) {
            for (let ch2 = r.ra; ch2 < r.rb; ch2++) column[ch2] = true;
            r.lane = { x: c.x + (k - (KL - 1) / 2) * LP, g: c.g, k };
          }
        }
      }
      if (r.lane === undefined) throw new Error(`no lane for ${r.a.node.id}->${r.b.node.id}`);
    }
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
        for (const r of outs) r.px1 = at(at2(stored.ports, `${r.e.from}>${r.e.to}`), 0);
        for (const r of ins) r.px2 = at(at2(stored.ports, `${r.e.from}>${r.e.to}`), 1);
        continue;
      }
      for (const r of outs) r.fx = r.span >= 2 ? this.laneOf(r).x : this.ncx(r.b);
      for (const r of ins) r.fx = r.span >= 2 ? this.laneOf(r).x : this.ncx(r.a);
      this.spreadPorts(n, outs, "px1");
      this.spreadPorts(n, ins, "px2");
    }
  }

  private spreadPorts(n: Placed, routes: readonly Route[], key: "px1" | "px2"): void {
    if ((routes.length - 1) * 7 > NODEW - 20) throw new Error(`too many ports on ${n.node.id}`);
    const list = [...routes].sort((p, q) => p.fx - q.fx || p.i - q.i);
    /* ports are spread evenly across the whole width of the card, so each edge has its own distinct anchor */
    const left = this.ncx(n) - NODEW / 2;
    const m = list.length;
    const chn = key === "px1" ? n.col : n.col - 1;
    const used: number[] = [];
    for (const q of this.routes) {
      if (q.span >= 2 && q.ra <= chn && chn < q.rb && q.lane !== undefined) used.push(q.lane.x);
    }
    list.forEach((r, i) => {
      const base = left + ((i + 1) * NODEW) / (m + 1);
      let best = base;
      let bestD = -1;
      /* keep clear of every other vertical in the channel, so edges never graze */
      [0, 3, -3, 6, -6, 9, -9].some((o) => {
        const x = base + o;
        let d = 1e9;
        for (const u of used) d = Math.min(d, Math.abs(u - x));
        if (d > bestD) {
          bestD = d;
          best = x;
        }

        return d >= 5;
      });
      r[key] = best;
      used.push(best);
    });
  }

  /** Assigns horizontal tracks to one channel (left-edge algorithm) and returns how many it uses. */
  trackChannel(list: readonly ChannelItem[]): number {
    const movers = list.filter((it) => Math.abs(it.ps.xin - it.ps.xout) > 0.01);
    movers.sort((p, q) => {
      const plo = Math.min(p.ps.xin, p.ps.xout);
      const qlo = Math.min(q.ps.xin, q.ps.xout);

      return plo - qlo || Math.max(q.ps.xin, q.ps.xout) - Math.max(p.ps.xin, p.ps.xout) || p.r.i - q.r.i;
    });
    const ends: number[] = [];
    for (const it of movers) {
      const lo = Math.min(it.ps.xin, it.ps.xout);
      const hi = Math.max(it.ps.xin, it.ps.xout);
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
    /* reorder the track rows to cut crossings: a descending vertical crosses every row above its own that spans it,
       an ascending one every row below. Adjacent rows are swapped while that lowers the count. */
    const nr = ends.length;
    if (nr > 1) {
      const ord: number[] = [];
      for (let q0 = 0; q0 < nr; q0++) ord.push(q0); /* ord[pos] = row id */
      const chCost = (): number => {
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
            const lo = Math.min(b.ps.xin, b.ps.xout);
            const hi = Math.max(b.ps.xin, b.ps.xout);
            if (pb < pa && a.ps.xin > lo && a.ps.xin < hi) cost++;
            if (pb > pa && a.ps.xout > lo && a.ps.xout < hi) cost++;
          }
        }

        return cost;
      };
      let cc0 = chCost();
      let moved = true;
      let guard = 0;
      while (moved && guard++ < 60) {
        moved = false;
        for (let p = 0; p < nr - 1; p++) {
          let t0 = at(ord, p);
          ord[p] = at(ord, p + 1);
          ord[p + 1] = t0;
          const c1 = chCost();
          if (c1 < cc0) {
            cc0 = c1;
            moved = true;
          } else {
            t0 = at(ord, p);
            ord[p] = at(ord, p + 1);
            ord[p + 1] = t0;
          }
        }
      }
      const pos2: number[] = [];
      ord.forEach((rw, p) => {
        pos2[rw] = p;
      });
      for (const it of movers) it.ps.t = at(pos2, it.ps.t);
    }

    return ends.length;
  }

  /** Jog size: normally D, but shortened when another vertical would otherwise cross right at a bend. */
  jogChannel(list: readonly ChannelItem[]): void {
    const vs: { x: number; r: Route }[] = [];
    for (const it of list) {
      vs.push({ x: it.ps.xin, r: it.r });
      if (Math.abs(it.ps.xin - it.ps.xout) > 0.01) vs.push({ x: it.ps.xout, r: it.r });
    }
    for (const it of list) {
      const ps = it.ps;
      const dx = ps.xout - ps.xin;
      const adx = Math.abs(dx);
      if (adx <= 0.01) {
        ps.d = 0;
        continue;
      }
      const sg = dx > 0 ? 1 : -1;
      let best = Math.min(D, adx / 2);
      let bestM = -1;
      [D, 8, 6, 5, 4, 3, 2].some((c) => {
        const d = Math.min(c, adx / 2);
        const b1 = ps.xin + sg * d;
        const b2 = ps.xout - sg * d;
        let m = 1e9;
        for (const v of vs) {
          if (v.r === it.r) continue;
          m = Math.min(m, Math.abs(v.x - b1), Math.abs(v.x - b2));
        }
        if (m > bestM) {
          bestM = m;
          best = d;
        }

        return m >= 5;
      });
      ps.d = best;
    }
  }

  /**
   * Passes through each channel, horizontal track assignment, row positions and the polyline of every route. With
   * `keepTracks` the existing track assignment is kept and only the geometry is rebuilt.
   */
  layoutRoutes(keepTracks = false): void {
    if (!keepTracks) {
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
    const nTracks = keepTracks
      ? this.chPass.map((list) => {
          let m = 0;
          for (const it of list) if (it.ps.t + 1 > m) m = it.ps.t + 1;

          return m;
        })
      : this.chPass.map((list) => this.trackChannel(list));
    this.chH = nTracks.map((t) => (t === 0 ? 18 : 2 * (D + 5) + (t - 1) * TP));
    this.rowY = [PAD];
    for (let rr = 0; rr < this.rows - 1; rr++) this.rowY.push(at(this.rowY, rr) + NODEH + at(this.chH, rr));
    this.height = at(this.rowY, this.rows - 1) + NODEH + PAD;
    for (const n of this.placed) {
      n.y = at(this.rowY, n.col);
      n.x = this.gx(n.s) + GUT / 2;
    }
    if (!keepTracks) for (const list of this.chPass) this.jogChannel(list);
    /* polylines */
    for (const r of this.routes) {
      const pts: Point[] = [[r.px1, at(this.rowY, r.ra) + NODEH]];
      for (const ps of r.passes) {
        const top = at(this.rowY, ps.c) + NODEH;
        const bot = top + at(this.chH, ps.c);
        if (ps.t < 0) {
          pts.push([ps.xin, bot]);
          continue;
        }
        const yt = top + D + 5 + ps.t * TP;
        const dx = ps.xout - ps.xin;
        const sg = dx > 0 ? 1 : -1;
        const d = ps.d;
        pts.push([ps.xin, yt - d], [ps.xin + sg * d, yt], [ps.xout - sg * d, yt], [ps.xout, yt + d], [ps.xout, bot]);
      }
      pts.push([r.px2, at(this.rowY, r.rb)]);
      const clean: Point[] = [];
      for (const q of pts) {
        const l = clean[clean.length - 1];
        if (l === undefined || Math.abs(l[0] - q[0]) > 1e-6 || Math.abs(l[1] - q[1]) > 1e-6) clean.push(q);
      }
      r.pts = clean;
    }
  }

  private pairCost(P: readonly Point[], Q: readonly Point[]): number {
    let cr = 0;
    for (let a = 1; a < P.length; a++) {
      for (let b = 1; b < Q.length; b++) {
        const pa0 = at(P, a - 1);
        const pa1 = at(P, a);
        const qb0 = at(Q, b - 1);
        const qb1 = at(Q, b);
        const d1 = orient(qb0[0], qb0[1], qb1[0], qb1[1], pa0[0], pa0[1]);
        const d2 = orient(qb0[0], qb0[1], qb1[0], qb1[1], pa1[0], pa1[1]);
        const d3 = orient(pa0[0], pa0[1], pa1[0], pa1[1], qb0[0], qb0[1]);
        const d4 = orient(pa0[0], pa0[1], pa1[0], pa1[1], qb1[0], qb1[1]);
        if (d1 * d2 < 0 && d3 * d4 < 0) {
          const tp = d1 / (d1 - d2);
          const tq = d3 / (d3 - d4);
          const lp = Math.hypot(pa1[0] - pa0[0], pa1[1] - pa0[1]);
          const lq = Math.hypot(qb1[0] - qb0[0], qb1[1] - qb0[1]);
          cr += !this.pure && (Math.min(tp, 1 - tp) * lp < 5 || Math.min(tq, 1 - tq) * lq < 5) ? 5 : 1; /* a crossing right on a bend can't hop cleanly */
          continue;
        }
        if (this.pure) continue;
        if (
          Math.max(pa0[0], pa1[0]) + TOUCH < Math.min(qb0[0], qb1[0]) ||
          Math.max(qb0[0], qb1[0]) + TOUCH < Math.min(pa0[0], pa1[0]) ||
          Math.max(pa0[1], pa1[1]) + TOUCH < Math.min(qb0[1], qb1[1]) ||
          Math.max(qb0[1], qb1[1]) + TOUCH < Math.min(pa0[1], pa1[1])
        ) {
          continue;
        }
        if (segDist(pa0, pa1, qb0, qb1) < TOUCH) cr += 4; /* grazing / merging: worse than a clean crossing */
      }
    }

    return cr;
  }

  /** Crossing cost of the channel's passes, laid out with the given track count. */
  private channelCost(list: readonly ChannelItem[], nt: number): number {
    const bot = nt === 0 ? 18 : 2 * (D + 5) + (nt - 1) * TP;
    const P: Point[][] = list.map((it) => {
      const ps = it.ps;
      if (ps.t < 0) {
        return [
          [ps.xin, 0],
          [ps.xin, bot],
        ];
      }
      const yt = D + 5 + ps.t * TP;
      const sg = ps.xout > ps.xin ? 1 : -1;
      const d = ps.d;

      return [
        [ps.xin, 0],
        [ps.xin, yt - d],
        [ps.xin + sg * d, yt],
        [ps.xout - sg * d, yt],
        [ps.xout, yt + d],
        [ps.xout, bot],
      ];
    });
    let cost = 0;
    const B = P.map((p) => {
      let x0 = 1e9;
      let x1 = -1e9;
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
    let nt = 0;
    for (const it of list) if (it.ps.t + 1 > nt) nt = it.ps.t + 1;

    return this.channelCost(list, nt);
  }

  /**
   * Final polish of the track rows: a horizontal run may sit on any row where it clears the others, so move runs one
   * at a time to whichever free row crosses least, then close up empty rows.
   */
  optimiseTracks(): void {
    this.pure = true;
    this.chPass.forEach((list, c) => {
      const movers = list.filter((it) => it.ps.t >= 0);
      if (movers.length < 2) return;
      let nt = 0;
      for (const it of movers) if (it.ps.t + 1 > nt) nt = it.ps.t + 1;
      let best = this.evalChan(c);
      for (let pass = 0; pass < 6; pass++) {
        let moved = false;
        for (const it of movers) {
          const lo = Math.min(it.ps.xin, it.ps.xout);
          const hi = Math.max(it.ps.xin, it.ps.xout);
          let old = it.ps.t;
          for (let r = 0; r < nt; r++) {
            if (r === old) continue;
            let free = true;
            for (const o of movers) {
              if (o === it || o.ps.t !== r) continue;
              const l2 = Math.min(o.ps.xin, o.ps.xout);
              const h2 = Math.max(o.ps.xin, o.ps.xout);
              if (!(h2 + MARG <= lo || hi + MARG <= l2)) free = false;
            }
            if (!free) continue;
            it.ps.t = r;
            const cc = this.evalChan(c);
            if (cc < best) {
              best = cc;
              old = r;
              moved = true;
            } else {
              it.ps.t = old;
            }
          }
        }
        if (!moved) break;
      }
      const used = new Set<number>();
      for (const it of movers) used.add(it.ps.t);
      const map = new Map<number, number>();
      let n2 = 0;
      [...used]
        .sort((a, b) => a - b)
        .forEach((r) => {
          map.set(r, n2++);
        });
      for (const it of movers) {
        const mapped = map.get(it.ps.t);
        if (mapped === undefined) throw new Error("track without a row");
        it.ps.t = mapped;
      }
    });
    this.pure = false;
    this.layoutRoutes(true);
  }

  /** Keeps the first and last pass of a route in step with its anchors. */
  syncPasses(r: Route): void {
    at(r.passes, 0).xin = r.px1;
    at(r.passes, r.passes.length - 1).xout = r.px2;
  }

  /** Moves a route's lane to gutter `g`, lane `k`, and updates its passes. */
  applyLane(r: Route, g: number, k: number): void {
    r.lane = { x: this.gx(this.minS + g) + (k - (KL - 1) / 2) * LP, g, k };
    const last = r.passes.length - 1;
    r.passes.forEach((ps, i) => {
      ps.xin = i === 0 ? r.px1 : this.laneOf(r).x;
      ps.xout = i === last ? r.px2 : this.laneOf(r).x;
    });
  }

  setLaneOccupancy(g: number, k: number, ra: number, rb: number, value: boolean): void {
    this.occupy(g, k, ra, rb, value);
  }

  /**
   * Crossings, an octilinearity check and line hops. At every crossing one edge draws a small semicircular hop over
   * the other: horizontal segments hop over everything, diagonals hop over verticals, and between two diagonals the
   * later edge hops. Hops bulge upward on screen (rightward on vertical segments). If the preferred segment has no
   * room (too close to a bend or another hop) the other one hops; only when neither fits is the crossing left plain.
   */
  routedPaths(): RoutedPaths {
    const segs: Segment[][] = this.routes.map((r) => {
      const a: Segment[] = [];
      for (let i = 1; i < r.pts.length; i++) {
        const p0 = at(r.pts, i - 1);
        const p1 = at(r.pts, i);
        const x1 = p0[0];
        const y1 = p0[1];
        const x2 = p1[0];
        const y2 = p1[1];
        const dx = x2 - x1;
        const dy = y2 - y1;
        a.push({
          x1,
          y1,
          x2,
          y2,
          len: Math.hypot(dx, dy),
          rank: Math.abs(dx) < 1e-6 ? 0 : Math.abs(dy) < 1e-6 ? 2 : 1,
          hops: [],
        });
      }

      return a;
    });
    let cr = 0;
    let bad = 0;
    let bends = 0;
    let hopped = 0;
    for (const a of segs) {
      bends += Math.max(0, a.length - 1);
      for (const q of a) {
        const dx = Math.abs(q.x2 - q.x1);
        const dy = Math.abs(q.y2 - q.y1);
        if (!(dx < 1e-6 || dy < 1e-6 || Math.abs(dx - dy) < 1e-6)) bad++;
      }
    }
    const fits = (sg: Segment, pos: number): boolean => {
      if (pos - HOP < 0.5 || pos + HOP > sg.len - 0.5) return false;
      for (const hop of sg.hops) if (Math.abs(hop - pos) < 2 * HOP + 1) return false;

      return true;
    };
    for (let i = 0; i < segs.length; i++) {
      for (let j = i + 1; j < segs.length; j++) {
        for (const p of at(segs, i)) {
          for (const q of at(segs, j)) {
            const d1 = orient(q.x1, q.y1, q.x2, q.y2, p.x1, p.y1);
            const d2 = orient(q.x1, q.y1, q.x2, q.y2, p.x2, p.y2);
            if (d1 * d2 >= 0) continue;
            const d3 = orient(p.x1, p.y1, p.x2, p.y2, q.x1, q.y1);
            const d4 = orient(p.x1, p.y1, p.x2, p.y2, q.x2, q.y2);
            if (d3 * d4 >= 0) continue;
            cr++;
            const tp = (d1 / (d1 - d2)) * p.len;
            const tq = (d3 / (d3 - d4)) * q.len;
            /* preferred hopper: horizontal, then diagonal, then vertical; on a tie the later edge hops */
            const first: readonly [Segment, number, Segment, number] =
              p.rank !== q.rank ? (p.rank > q.rank ? [p, tp, q, tq] : [q, tq, p, tp]) : [q, tq, p, tp];
            if (fits(first[0], first[1])) first[0].hops.push(first[1]);
            else if (fits(first[2], first[3])) first[2].hops.push(first[3]);
          }
        }
      }
    }
    /* build path strings with hops */
    const d: string[] = [];
    const dPlain: string[] = [];
    this.routes.forEach((r, ri) => {
      const own = at(segs, ri);
      const head = at(own, 0);
      let dstr = `M${head.x1.toFixed(1)},${head.y1.toFixed(1)}`;
      for (const sg of own) {
        const ux = (sg.x2 - sg.x1) / sg.len;
        const uy = (sg.y2 - sg.y1) / sg.len;
        for (const pos of sg.hops.sort((p, q) => p - q)) {
          const ax = sg.x1 + ux * (pos - HOP);
          const ay = sg.y1 + uy * (pos - HOP);
          const bx = sg.x1 + ux * (pos + HOP);
          const by = sg.y1 + uy * (pos + HOP);
          dstr += ` L${ax.toFixed(1)},${ay.toFixed(1)} A${HOP},${HOP} 0 0 ${(Math.abs(ux) > 1e-6 ? ux > 0 : uy > 0) ? 1 : 0} ${bx.toFixed(1)},${by.toFixed(1)}`;
          hopped++;
        }
        dstr += ` L${sg.x2.toFixed(1)},${sg.y2.toFixed(1)}`;
      }
      d.push(dstr);
      dPlain.push(`M${r.pts.map((q) => `${q[0].toFixed(1)},${q[1].toFixed(1)}`).join(" L")}`);
    });

    return { d, dPlain, stats: { crossings: cr, hopped, nonOctilinear: bad, bends } };
  }
}

function at2(ports: Readonly<Record<string, readonly [number, number]>>, key: string): readonly [number, number] {
  const found = ports[key];
  if (found === undefined) throw new Error(`no ports for ${key}`);

  return found;
}
