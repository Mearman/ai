import { categoryKeys } from "../../data/categories.ts";
import { compareStrings } from "../../graph/compare.ts";
import type { Graph, GraphNode } from "../../graph/graph.ts";
import { at } from "../at.ts";
import { LEVELH, SLOTW } from "../constants.ts";
import { orient } from "../geometry.ts";
import type { Placed, Point } from "../types.ts";
import { createRandom, temperature } from "./annealing.ts";
import type { ResolvedSearchOptions } from "./options.ts";

/** A card during the slot search: its place in the layout plus the scratch state of the ordering sweeps. */
export class SearchNode implements Placed {
  readonly node: GraphNode;

  col: number;

  s: number;

  x = 0;

  y = 0;

  /** Position within its row, centred on zero, used by the ordering sweeps. */
  yc = 0;

  /** Barycentre or median of the neighbours' positions. */
  bc = 0;

  inc: SearchEdge[] = [];

  constructor(node: GraphNode, col: number) {
    this.node = node;
    this.col = col;
    this.s = 0;
  }

  /** Moves the card to slot `s` of its row. */
  setSlot(s: number): void {
    this.s = s;
  }

  /** Moves the card to slot `s` of row `col`. */
  setPosition(col: number, s: number): void {
    this.col = col;
    this.s = s;
  }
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
/** Half a row: an edge leaves the lower half of its source row and enters the upper half of its target row. */
const HALF_ROW = 0.5;
/** Empty slots a row has beyond the number of cards in the fullest row. */
const SPARE_SLOTS = 3;
/** Sweeps of the starting order of the rows. */
const ORDER_SWEEPS = 14;
/** Passes of the greedy refinement before it stops. */
const MAX_OPTIMISE_PASSES = 60;
/** A move must lower the cost by more than this to count as a gain. */
const MIN_GAIN = -1e-9;
/** Temperature at the start and the end of the slot annealing, in cost units. */
const SLOT_TEMPERATURE = { start: 4, end: 0.02 } as const;
/** Chance that an annealing step changes a card's row instead of its slot, when rows are free. */
const ROW_CHANGE_ODDS = 0.35;

function cross(e: SearchEdge, f: SearchEdge): number {
  const a1 = e.a;
  const b1 = e.b;
  const a2 = f.a;
  const b2 = f.b;
  if (a1 === a2 || b1 === b2 || a1 === b2 || b1 === a2) return 0;
  if (b1.col < a2.col + HALF_ROW || b2.col < a1.col + HALF_ROW) return 0;
  const p1: Point = [a1.s, a1.col + HALF_ROW];
  const p2: Point = [b1.s, b1.col];
  const p3: Point = [a2.s, a2.col + HALF_ROW];
  const p4: Point = [b2.s, b2.col];
  const d1 = orient(p3, p4, p1);
  const d2 = orient(p3, p4, p2);
  if (d1 * d2 >= 0) return 0;
  const d3 = orient(p1, p2, p3);
  const d4 = orient(p1, p2, p4);

  return d3 * d4 < 0 ? 1 : 0;
}

/** Whether `n` lies in a row strictly between e's endpoints and in the way of the straight edge. */
function hit(e: SearchEdge, n: SearchNode): number {
  const y1 = e.a.col + HALF_ROW;
  const y2 = e.b.col;
  const x1 = e.a.s;
  const x2 = e.b.s;
  const k = (x2 - x1) / (y2 - y1);
  const xt = x1 + k * (n.col - y1);
  const xb = x1 + k * (n.col + HALF_ROW - y1);
  const lo = xt < xb ? xt : xb;
  const hi = xt < xb ? xb : xt;

  return hi > n.s - THR && lo < n.s + THR ? 1 : 0;
}

/** Where a card goes: a row and a slot within it. */
interface Spot {
  readonly row: number;
  readonly slot: number;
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
    this.nslot = maxRows + SPARE_SLOTS;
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
    const setY = (c: readonly SearchNode[]): void => {
      for (const [i, n] of c.entries()) n.yc = i - (c.length - 1) / 2;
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
        n.bc = a ?? n.yc;
      }
      c.sort((a, b) => a.bc - b.bc || compareStrings(a.node.label, b.node.label));
      setY(c);
    };
    for (const c of this.cols) {
      c.sort(
        (a, b) =>
          categoryKeys.indexOf(a.node.area) - categoryKeys.indexOf(b.node.area) ||
          compareStrings(a.node.label, b.node.label),
      );
      setY(c);
    }
    for (let it = 0; it < ORDER_SWEEPS; it++) {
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
    for (const e of E) plen += Math.hypot((e.a.s - e.b.s) * SLOTW, (e.b.col - e.a.col - HALF_ROW) * LEVELH);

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
      for (const [i, n] of members.entries()) {
        n.s = off + i;
        row[off + i] = n;
      }
      this.occ.push(row);
    }
  }

  /** Moves `n` to slot `t`, swapping with any occupant. */
  private place(n: SearchNode, t: number): void {
    const row = at(this.occ, n.col);
    const m = row[t] ?? null;
    const s0 = n.s;
    row[t] = n;
    n.setSlot(t);
    row[s0] = m;
    if (m) m.setSlot(s0);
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
    for (const [i, n] of this.nodes.entries()) {
      const entry = at(sn, i);
      n.col = entry[0];
      n.s = entry[1];
    }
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
    n.setPosition(r, t);
    at(this.occ, r)[t] = n;
    at(this.cols, r).push(n);
  }

  /** The slot of its row that lowers the cost most when `n` swaps into it, or -1 when none does. */
  private bestSlot(n: SearchNode): number {
    let best = -1;
    let bestD = MIN_GAIN;
    for (let t = 0; t < this.nslot; t++) {
      if (t === n.s) continue;
      const m = at(this.occ, n.col)[t] ?? null;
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

    return best;
  }

  /** The free spot in another row `n` may take that lowers the cost most, if any does. */
  private bestRowMove(n: SearchNode): Spot | undefined {
    const rg = this.rowRange(n);
    const c0 = n.col;
    const s0 = n.s;
    let best: Spot | undefined;
    let bestD = MIN_GAIN;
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
          best = { row: rr, slot: t };
        }
      }
    }

    return best;
  }

  /** Every card tries every slot of its row; whether any card moved. */
  private improveSlots(): boolean {
    let improved = false;
    for (let r = 0; r < this.nc; r++) {
      for (const n of at(this.cols, r).slice()) {
        const best = this.bestSlot(n);
        if (best >= 0) {
          this.place(n, best);
          improved = true;
        }
      }
    }

    return improved;
  }

  /** Rows are not given either: each card tries every row it may take, in every free slot; whether any card moved. */
  private improveRows(): boolean {
    let improved = false;
    for (const n of this.nodes) {
      const best = this.bestRowMove(n);
      if (best !== undefined) {
        this.moveTo(n, best.row, best.slot);
        improved = true;
      }
    }

    return improved;
  }

  /** Greedy refinement: every card tries every slot of its row, and every row it may take when rows are free. */
  optimise(): void {
    for (let pass = 0; pass < MAX_OPTIMISE_PASSES; pass++) {
      const slotsImproved = this.improveSlots();
      const rowsImproved = this.options.freeRows && this.improveRows();
      if (!slotsImproved && !rowsImproved) break;
    }
  }

  /** One annealing step that moves `n` to another row, in slot `t`, and keeps the move by the Metropolis rule. */
  private annealRowChange(n: SearchNode, t: number, T: number, rnd: () => number): void {
    /* a change of row: to any row between the card's prerequisites and dependants */
    const rg = this.rowRange(n);
    if (rg[1] <= rg[0]) return;
    const rr = rg[0] + Math.floor(rnd() * (rg[1] - rg[0] + 1));
    if (rr === n.col || at(this.occ, rr)[t]) return;
    const c0 = n.col;
    const s00 = n.s;
    const b0 = this.localCost([n]);
    this.moveTo(n, rr, t);
    const d0 = this.localCost([n]) - b0;
    if (d0 > 0 && rnd() >= Math.exp(-d0 / T)) this.moveTo(n, c0, s00);
  }

  /** One annealing step that swaps `n` into slot `t` of its row, kept by the Metropolis rule. */
  private annealSlotSwap(n: SearchNode, t: number, T: number, rnd: () => number): void {
    const m = at(this.occ, n.col)[t] ?? null;
    const M = m ? [n, m] : [n];
    const s0 = n.s;
    const before = this.localCost(M);
    this.place(n, t);
    const d = this.localCost(M) - before;
    if (d > 0 && rnd() >= Math.exp(-d / T)) this.place(n, s0);
  }

  /** Simulated annealing with a fixed-seed pseudo-random generator, so the result is reproducible. */
  anneal(iters: number): void {
    const rnd = createRandom(this.options.seed);
    for (let it = 0; it < iters; it++) {
      const T = temperature(SLOT_TEMPERATURE.start, SLOT_TEMPERATURE.end, it / iters);
      const n = at(this.nodes, Math.floor(rnd() * this.nodes.length));
      const t = Math.floor(rnd() * this.nslot);
      if (this.options.freeRows && rnd() < ROW_CHANGE_ODDS) {
        this.annealRowChange(n, t, T, rnd);
        continue;
      }
      if (t === n.s) continue;
      this.annealSlotSwap(n, t, T, rnd);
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
    if (this.metrics().cost < bestM.cost) bestSnap = this.snap();
    this.restore(bestSnap);
    this.dropEmptyRows();

    return this.metrics();
  }
}
