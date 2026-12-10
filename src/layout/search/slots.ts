import { categoryKeys } from "../../data/categories.ts";
import { compareStrings } from "../../graph/index.ts";
import type { Graph } from "../../graph/index.ts";
import { at } from "../at.ts";
import { LEVELH, SLOTW } from "../constants.ts";
import type { Placed } from "../types.ts";
import type { ResolvedSearchOptions } from "./options.ts";

export interface SearchNode extends Placed {
  /** Position within its row, centred on zero, used by the ordering sweeps. */
  yc: number;
  /** Barycentre or median of the neighbours' positions. */
  bc: number;
  inc: SearchEdge[];
}

export interface SearchEdge {
  readonly i: number;
  readonly a: SearchNode;
  readonly b: SearchNode;
  mark: number;
}

export interface SlotMetrics {
  crossings: number;
  hits: number;
  len: number;
  rows: number;
  plen: number;
  cost: number;
}

const CROSS = 1;
const HIT = 2;
const THR = 0.52;

function orient(ax: number, ay: number, bx: number, by: number, cx: number, cy: number): number {
  return (bx - ax) * (cy - ay) - (by - ay) * (cx - ax);
}

function cross(e: SearchEdge, f: SearchEdge): number {
  const a1 = e.a;
  const b1 = e.b;
  const a2 = f.a;
  const b2 = f.b;
  if (a1 === a2 || b1 === b2 || a1 === b2 || b1 === a2) return 0;
  if (b1.col < a2.col + 0.5 || b2.col < a1.col + 0.5) return 0;
  const x1 = a1.s;
  const y1 = a1.col + 0.5;
  const x2 = b1.s;
  const y2 = b1.col;
  const x3 = a2.s;
  const y3 = a2.col + 0.5;
  const x4 = b2.s;
  const y4 = b2.col;
  const d1 = orient(x3, y3, x4, y4, x1, y1);
  const d2 = orient(x3, y3, x4, y4, x2, y2);
  if (d1 * d2 >= 0) return 0;
  const d3 = orient(x1, y1, x2, y2, x3, y3);
  const d4 = orient(x1, y1, x2, y2, x4, y4);

  return d3 * d4 < 0 ? 1 : 0;
}

/** Whether `n` lies in a row strictly between e's endpoints and in the way of the straight edge. */
function hit(e: SearchEdge, n: SearchNode): number {
  const y1 = e.a.col + 0.5;
  const y2 = e.b.col;
  const x1 = e.a.s;
  const x2 = e.b.s;
  const k = (x2 - x1) / (y2 - y1);
  const xt = x1 + k * (n.col - y1);
  const xb = x1 + k * (n.col + 0.5 - y1);
  const lo = xt < xb ? xt : xb;
  const hi = xt < xb ? xb : xt;

  return hi > n.s - THR && lo < n.s + THR ? 1 : 0;
}

/**
 * Slot assignment by deterministic local search. Edges are drawn as straight segments, so crossings and
 * edge-through-card hits can be counted exactly. Cards live on integer slots within a row (empty slots allowed, so a
 * long edge can run straight down an empty column). Cost = crossings + 2 * hits + a horizontal edge-length term. The
 * final drawing is octilinear channel routing; this stage only decides rows and slots.
 */
export class SlotSearch {
  cols: SearchNode[][] = [];

  occ: (SearchNode | null)[][] = [];

  nc: number;

  readonly edges: SearchEdge[];

  readonly nslot: number;

  private readonly len: number;

  private readonly vlen: number;

  private stamp = 0;

  private readonly byId = new Map<string, SearchNode>();

  readonly nodes: readonly SearchNode[];

  private readonly options: ResolvedSearchOptions;

  constructor(graph: Graph, nodes: readonly SearchNode[], options: ResolvedSearchOptions) {
    this.nodes = nodes;
    this.options = options;
    for (const n of nodes) this.byId.set(n.node.id, n);
    this.nc = Math.max(...nodes.map((n) => n.col)) + 1;
    for (let i = 0; i < this.nc; i++) this.cols.push([]);
    for (const n of nodes) at(this.cols, n.col).push(n);
    const maxRows = Math.max(...this.cols.map((c) => c.length));
    this.nslot = maxRows + 3;
    this.len = SLOTW / options.lambda;
    this.vlen = LEVELH / options.lambda;
    this.edges = graph.edges.map((e, i) => ({ i, a: this.lookup(e.from), b: this.lookup(e.to), mark: 0 }));
    for (const n of nodes) n.inc = [];
    for (const e of this.edges) {
      e.a.inc.push(e);
      e.b.inc.push(e);
    }
  }

  private lookup(id: string): SearchNode {
    const found = this.byId.get(id);
    if (found === undefined) throw new Error(`no card for ${id}`);

    return found;
  }

  /** Starting order of each row: deterministic barycentre or median sweeps. */
  orderRows(useMedian: boolean): void {
    const catIdx: readonly string[] = categoryKeys;
    const setY = (c: readonly SearchNode[]): void => {
      c.forEach((n, i) => {
        n.yc = i - (c.length - 1) / 2;
      });
    };
    const agg = (v: readonly number[]): number | null => {
      if (v.length === 0) return null;
      if (!useMedian) return v.reduce((a, b) => a + b, 0) / v.length;
      const sorted = [...v].sort((a, b) => a - b);
      const m = sorted.length >> 1;

      return sorted.length % 2 ? at(sorted, m) : (at(sorted, m - 1) + at(sorted, m)) / 2;
    };
    const sweep = (index: number, useKids: boolean): void => {
      const c = at(this.cols, index);
      for (const n of c) {
        const a = agg((useKids ? n.node.kids : n.node.deps).map((id) => this.lookup(id).yc));
        n.bc = a === null ? n.yc : a;
      }
      c.sort((a, b) => a.bc - b.bc || compareStrings(a.node.label, b.node.label));
      setY(c);
    };
    for (const c of this.cols) {
      c.sort(
        (a, b) =>
          catIdx.indexOf(a.node.area) - catIdx.indexOf(b.node.area) || compareStrings(a.node.label, b.node.label),
      );
      setY(c);
    }
    for (let it = 0; it < 14; it++) {
      for (let ci = 1; ci < this.nc; ci++) sweep(ci, false);
      for (let cj = this.nc - 2; cj >= 0; cj--) sweep(cj, true);
    }
  }

  private localCost(M: readonly SearchNode[]): number {
    this.stamp++;
    const aff: SearchEdge[] = [];
    let tot = 0;
    for (const m of M) {
      for (const e of m.inc) {
        if (e.mark !== this.stamp) {
          e.mark = this.stamp;
          aff.push(e);
        }
      }
    }
    for (const e of aff) {
      tot += this.len * Math.abs(e.a.s - e.b.s) + this.vlen * (e.b.col - e.a.col);
      for (const f of this.edges) {
        if (f === e || (f.mark === this.stamp && f.i < e.i)) continue;
        tot += CROSS * cross(e, f);
      }
      for (let r = e.a.col + 1; r < e.b.col; r++) {
        for (const k of at(this.cols, r)) tot += HIT * hit(e, k);
      }
    }
    for (const f of this.edges) {
      if (f.mark === this.stamp) continue;
      for (const n of M) {
        if (n.col > f.a.col && n.col < f.b.col) tot += HIT * hit(f, n);
      }
    }

    return tot;
  }

  metrics(): SlotMetrics {
    let c = 0;
    let h = 0;
    let len = 0;
    let vl = 0;
    const E = this.edges;
    for (let i = 0; i < E.length; i++) {
      const ei = at(E, i);
      len += Math.abs(ei.a.s - ei.b.s);
      vl += ei.b.col - ei.a.col;
      for (let j = i + 1; j < E.length; j++) c += cross(ei, at(E, j));
      for (let r = ei.a.col + 1; r < ei.b.col; r++) for (const k of at(this.cols, r)) h += hit(ei, k);
    }
    let plen = 0;
    for (const e of E) plen += Math.hypot((e.a.s - e.b.s) * SLOTW, (e.b.col - e.a.col - 0.5) * LEVELH);

    return {
      crossings: c,
      hits: h,
      len,
      rows: vl,
      plen: Math.round(plen),
      cost: CROSS * c + HIT * h + this.len * len + this.vlen * vl,
    };
  }

  initSlots(): void {
    this.occ = [];
    for (let r = 0; r < this.nc; r++) {
      const row: (SearchNode | null)[] = [];
      for (let s = 0; s < this.nslot; s++) row.push(null);
      const members = at(this.cols, r);
      const off = Math.floor((this.nslot - members.length) / 2);
      members.forEach((n, i) => {
        n.s = off + i;
        row[off + i] = n;
      });
      this.occ.push(row);
    }
  }

  /** Moves `n` to slot `t`, swapping with any occupant. */
  private place(n: SearchNode, t: number): void {
    const row = at(this.occ, n.col);
    const m = row[t] ?? null;
    const s0 = n.s;
    row[t] = n;
    n.s = t;
    row[s0] = m;
    if (m) m.s = s0;
  }

  private rebuild(): void {
    this.cols = [];
    this.occ = [];
    for (let r = 0; r < this.nc; r++) {
      this.cols.push([]);
      const row: (SearchNode | null)[] = [];
      for (let t = 0; t < this.nslot; t++) row.push(null);
      this.occ.push(row);
    }
    for (const n of this.nodes) {
      at(this.cols, n.col).push(n);
      at(this.occ, n.col)[n.s] = n;
    }
  }

  snap(): [number, number][] {
    return this.nodes.map((n) => [n.col, n.s]);
  }

  restore(sn: readonly (readonly [number, number])[]): void {
    this.nodes.forEach((n, i) => {
      const entry = at(sn, i);
      n.col = entry[0];
      n.s = entry[1];
    });
    this.rebuild();
  }

  /** The rows a card may take: below every prerequisite, above every dependant. */
  private rowRange(n: SearchNode): [number, number] {
    let lo = 0;
    let hi = this.nc - 1;
    for (const dep of n.node.deps) {
      const c = this.lookup(dep).col + 1;
      if (c > lo) lo = c;
    }
    for (const kid of n.node.kids) {
      const c2 = this.lookup(kid).col - 1;
      if (c2 < hi) hi = c2;
    }

    return [lo, hi];
  }

  private moveTo(n: SearchNode, r: number, t: number): void {
    const a = at(this.cols, n.col);
    a.splice(a.indexOf(n), 1);
    at(this.occ, n.col)[n.s] = null;
    n.col = r;
    n.s = t;
    at(this.occ, r)[t] = n;
    at(this.cols, r).push(n);
  }

  /** Greedy refinement: every card tries every slot of its row, and every row it may take when rows are free. */
  optimise(): void {
    for (let pass = 0; pass < 60; pass++) {
      let improved = false;
      for (let r = 0; r < this.nc; r++) {
        const list = at(this.cols, r).slice();
        for (const n of list) {
          let best = -1;
          let bestD = -1e-9;
          for (let t = 0; t < this.nslot; t++) {
            if (t === n.s) continue;
            const m = at(this.occ, r)[t] ?? null;
            const M = m ? [n, m] : [n];
            const s0 = n.s;
            const before = this.localCost(M);
            this.place(n, t);
            const d = this.localCost(M) - before;
            this.place(n, s0);
            if (d < bestD) {
              bestD = d;
              best = t;
            }
          }
          if (best >= 0) {
            this.place(n, best);
            improved = true;
          }
        }
      }
      if (this.options.freeRows) {
        /* rows are not given either: each card tries every row it may take, in every free slot */
        for (const n of this.nodes) {
          const rg = this.rowRange(n);
          const c0 = n.col;
          const s0 = n.s;
          let bestR = -1;
          let bestT = -1;
          let bestD = -1e-9;
          for (let rr = rg[0]; rr <= rg[1]; rr++) {
            if (rr === c0) continue;
            for (let t = 0; t < this.nslot; t++) {
              if (at(this.occ, rr)[t]) continue;
              const before = this.localCost([n]);
              this.moveTo(n, rr, t);
              const d = this.localCost([n]) - before;
              this.moveTo(n, c0, s0);
              if (d < bestD) {
                bestD = d;
                bestR = rr;
                bestT = t;
              }
            }
          }
          if (bestR >= 0) {
            this.moveTo(n, bestR, bestT);
            improved = true;
          }
        }
      }
      if (!improved) break;
    }
  }

  /** Simulated annealing with a fixed-seed pseudo-random generator, so the result is reproducible. */
  anneal(iters: number): void {
    let seed = this.options.seed;
    const rnd = (): number => {
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;

      return seed / 4294967296;
    };
    for (let it = 0; it < iters; it++) {
      const T = 4 * Math.pow(0.02 / 4, it / iters);
      const n = at(this.nodes, Math.floor(rnd() * this.nodes.length));
      const t = Math.floor(rnd() * this.nslot);
      if (this.options.freeRows && rnd() < 0.35) {
        /* a change of row: to any row between the card's prerequisites and dependants */
        const rg = this.rowRange(n);
        if (rg[1] <= rg[0]) continue;
        const rr = rg[0] + Math.floor(rnd() * (rg[1] - rg[0] + 1));
        if (rr === n.col || at(this.occ, rr)[t]) continue;
        const c0 = n.col;
        const s00 = n.s;
        const b0 = this.localCost([n]);
        this.moveTo(n, rr, t);
        const d0 = this.localCost([n]) - b0;
        if (d0 > 0 && rnd() >= Math.exp(-d0 / T)) this.moveTo(n, c0, s00);
        continue;
      }
      if (t === n.s) continue;
      const m = at(this.occ, n.col)[t] ?? null;
      const M = m ? [n, m] : [n];
      const s0 = n.s;
      const before = this.localCost(M);
      this.place(n, t);
      const d = this.localCost(M) - before;
      if (d > 0 && rnd() >= Math.exp(-d / T)) this.place(n, s0);
    }
  }

  /** Drops the rows that ended up empty, so the rows that remain are the ones the search wanted. */
  dropEmptyRows(): void {
    const usedNow = Array.from(new Set(this.nodes.map((n) => n.col))).sort((a, b) => a - b);
    for (const n of this.nodes) n.col = usedNow.indexOf(n.col);
    this.nc = usedNow.length;
    this.rebuild();
  }

  /** Runs the whole search and leaves the best result in the cards, returning its metrics. */
  run(): SlotMetrics {
    let bestSnap: [number, number][] | null = null;
    let bestM: SlotMetrics | null = null;
    /* two deterministic starting orders, greedy refinement of each */
    for (const useMedian of [false, true]) {
      this.orderRows(useMedian);
      this.initSlots();
      this.optimise();
      const m = this.metrics();
      if (!bestM || m.cost < bestM.cost) {
        bestM = m;
        bestSnap = this.snap();
      }
    }
    if (bestSnap === null || bestM === null) throw new Error("no starting order");
    /* anneal from the better one, then polish greedily */
    this.restore(bestSnap);
    this.anneal(this.options.anneal);
    this.optimise();
    const polished = this.metrics();
    if (polished.cost < bestM.cost) {
      bestM = polished;
      bestSnap = this.snap();
    }
    this.restore(bestSnap);
    this.dropEmptyRows();

    return this.metrics();
  }
}
