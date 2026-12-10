import { at } from "../at.ts";
import { ANCHOR_INSET, CLEARANCE, JOG_THRESHOLD, KL, LANE_KEY_STRIDE, LROUNDS, LWIN, NODEW, NUDGE_STEP, PAD, SLOTW } from "../constants.ts";
import type { Router } from "../router.ts";
import type { ChannelItem, Pass, Route } from "../types.ts";
import { createRandom, temperature } from "./annealing.ts";

type AnchorKey = "px1" | "px2";

interface AnchorGroup {
  readonly l: Route[];
  readonly k: AnchorKey;
  readonly c: number;
}

/** Seed of the anchor annealing's pseudo-random generator. */
const ANCHOR_SEED = 104729;
/** Swaps tried by the anchor annealing. */
const ANCHOR_ANNEAL_STEPS = 20000;
/** Temperature at the start and the end of the anchor annealing, in crossings. */
const ANCHOR_TEMPERATURE = { start: 3, end: 0.05 } as const;
/** Rounds of exhaustive pairwise exchange before the search gives up on a further gain. */
const PAIRWISE_PASSES = 8;
/** Rounds of the pairwise polish after the lanes have moved. */
const LANE_POLISH_PASSES = 4;
/** Rounds of trying every order of a card's anchors on one side. */
const PERMUTATION_PASSES = 4;
/** Fewest and most anchors on one side of a card for which every order is tried. */
const PERMUTED_ANCHORS = { min: 3, max: 6 } as const;
/** Rounds of the repair that shifts anchors away from grazing verticals. */
const REPAIR_ROUNDS = 40;
/** Distance within which two verticals count as the same position when choosing which way to shift. */
const SAME_POSITION = 0.5;

function permsOf(m: number): number[][] {
  const out: number[][] = [];
  const a: number[] = [];
  for (let i = 0; i < m; i++) a.push(i);
  const rec = (k: number): void => {
    if (k === m) {
      out.push(a.slice());

      return;
    }
    for (let i = k; i < m; i++) {
      let t = at(a, k);
      a[k] = at(a, i);
      a[i] = t;
      rec(k + 1);
      t = at(a, k);
      a[k] = at(a, i);
      a[i] = t;
    }
  };
  rec(0);

  return out;
}

/** Exchanges the anchors `key` of two routes and brings their passes in step. */
function swapAnchors(router: Router, p: Route, q: Route, key: AnchorKey): void {
  const t = p[key];
  p.setAnchor(key, q[key]);
  q.setAnchor(key, t);
  router.syncPasses(p);
  router.syncPasses(q);
}

/** Polishes the anchors and lanes of a routed layout, keeping the crossing cost of every channel up to date. */
class AnchorPolisher {
  private readonly router: Router;

  private readonly groups: AnchorGroup[] = [];

  private readonly cost: number[] = [];

  constructor(router: Router) {
    this.router = router;
    for (const n of router.placed) {
      const outs = router.routes.filter((r) => r.a === n);
      const ins = router.routes.filter((r) => r.b === n);
      if (outs.length > 1) this.groups.push({ l: outs, k: "px1", c: n.col });
      if (ins.length > 1) this.groups.push({ l: ins, k: "px2", c: n.col - 1 });
    }
    this.refreshCosts();
  }

  private refreshCosts(): void {
    for (let c = 0; c < this.router.rows - 1; c++) this.cost[c] = this.router.chanCost(c);
  }

  /** Simulated annealing with a fixed seed (escapes local optima), before the exhaustive pairwise polish. */
  anneal(): void {
    const { router, groups, cost } = this;
    const rnd = createRandom(ANCHOR_SEED);
    for (let it = 0; it < ANCHOR_ANNEAL_STEPS; it++) {
      const g0 = at(groups, Math.floor(rnd() * groups.length));
      const m0 = g0.l.length;
      const i0 = Math.floor(rnd() * m0);
      let j0 = Math.floor(rnd() * (m0 - 1));
      if (j0 >= i0) j0++;
      const p0 = at(g0.l, i0);
      const q0 = at(g0.l, j0);
      const T = temperature(ANCHOR_TEMPERATURE.start, ANCHOR_TEMPERATURE.end, it / ANCHOR_ANNEAL_STEPS);
      swapAnchors(router, p0, q0, g0.k);
      const c1 = router.chanCost(g0.c);
      const dl = c1 - at(cost, g0.c);
      if (dl <= 0 || rnd() < Math.exp(-dl / T)) {
        cost[g0.c] = c1;
      } else {
        swapAnchors(router, p0, q0, g0.k);
        router.chanCost(g0.c);
      }
    }
  }

  /** Tries exchanging anchors `i` and `j` of a group; keeps the exchange when its channel gets cheaper. */
  private tryExchange(g: AnchorGroup, i: number, j: number): boolean {
    const p = at(g.l, i);
    const q = at(g.l, j);
    swapAnchors(this.router, p, q, g.k);
    const cn = this.router.chanCost(g.c);
    if (cn < at(this.cost, g.c)) {
      this.cost[g.c] = cn;

      return true;
    }
    swapAnchors(this.router, p, q, g.k);
    this.router.chanCost(g.c);

    return false;
  }

  /** One sweep over every pair of anchors on one side of a card; whether any exchange helped. */
  pairwise(): boolean {
    let improved = false;
    for (const g of this.groups) {
      for (let i = 0; i < g.l.length; i++) {
        for (let j = i + 1; j < g.l.length; j++) {
          if (this.tryExchange(g, i, j)) improved = true;
        }
      }
    }

    return improved;
  }

  /** Repeats the pairwise sweep while it helps, at most `passes` times. */
  private pairwiseUntilStable(passes: number): void {
    for (let pass = 0; pass < passes; pass++) {
      if (!this.pairwise()) break;
    }
  }

  /** Puts the anchors of a group in the order `order` of the positions `base`. */
  private arrange(g: AnchorGroup, base: readonly number[], order: readonly number[]): void {
    for (const [i, r] of g.l.entries()) {
      r.setAnchor(g.k, at(base, at(order, i)));
      this.router.syncPasses(r);
    }
  }

  /**
   * A swap of two anchors cannot undo a three-way tangle (the best order may need all of them to move), so every card
   * with 3 to 6 anchors on a side is also tried in every possible order; the order with the fewest crossings in its
   * channel is kept.
   */
  permute(): void {
    for (let pass = 0; pass < PERMUTATION_PASSES; pass++) {
      let improved = false;
      for (const g of this.groups) {
        const m = g.l.length;
        if (m < PERMUTED_ANCHORS.min || m > PERMUTED_ANCHORS.max) continue;
        if (this.bestOrder(g)) improved = true;
      }
      if (!improved) break;
    }
  }

  /** Tries every order of a group's anchors and leaves the cheapest in place; whether it beat the current order. */
  private bestOrder(g: AnchorGroup): boolean {
    const base = g.l.map((r) => r[g.k]);
    let bestC = at(this.cost, g.c);
    let bestP: number[] | null = null;
    for (const pm of permsOf(g.l.length)) {
      this.arrange(g, base, pm);
      const cn = this.router.chanCost(g.c);
      if (cn < bestC) {
        bestC = cn;
        bestP = pm;
      }
    }
    this.arrange(g, base, bestP ?? g.l.map((_, i) => i));
    this.router.chanCost(g.c);
    if (bestP === null) return false;
    this.cost[g.c] = bestC;

    return true;
  }

  /** Total crossing cost of the channels a route passes through. */
  private channelSum(r: Route): number {
    let s0 = 0;
    for (let c = r.ra; c < r.rb; c++) s0 += this.router.chanCost(c);

    return s0;
  }

  /** Moves a long edge to the free lane near its ends that gives its channels the fewest crossings; whether it moved. */
  private relocateLane(r: Route): boolean {
    const { router } = this;
    const ga = Math.round((router.ncx(r.a) - PAD) / SLOTW) + router.minS - router.minS;
    const gb = Math.round((router.ncx(r.b) - PAD) / SLOTW);
    const cur = router.laneOf(r);
    const curG = cur.g;
    const curK = cur.k;
    router.occupy({ g: curG, k: curK }, r.ra, r.rb, false);
    let best = this.channelSum(r);
    let bg = curG;
    let bk = curK;
    const seen = new Set<number>();
    for (const c0 of [ga, gb, Math.round((ga + gb) / 2)]) {
      for (let g = Math.max(0, c0 - LWIN); g <= Math.min(router.gutters - 1, c0 + LWIN); g++) {
        for (let k = 0; k < KL; k++) {
          const key = g * LANE_KEY_STRIDE + k;
          if (seen.has(key)) continue;
          seen.add(key);
          if (!router.laneFree(g, k, r.ra, r.rb)) continue;
          router.applyLane(r, g, k);
          const cn = this.channelSum(r);
          if (cn < best) {
            best = cn;
            bg = g;
            bk = k;
          }
        }
      }
    }
    router.applyLane(r, bg, bk);
    this.channelSum(r);
    router.occupy({ g: bg, k: bk }, r.ra, r.rb, true);

    return bg !== curG || bk !== curK;
  }

  /** Moves every long edge to its best lane and polishes the anchors again, while that keeps helping. */
  relocateLanes(): void {
    const longs = this.router.longRoutes();
    for (let round = 0; round < LROUNDS; round++) {
      let gain = 0;
      for (const r of longs) {
        if (this.relocateLane(r)) gain++;
      }
      this.refreshCosts();
      this.pairwiseUntilStable(LANE_POLISH_PASSES);
      if (gain === 0) break;
    }
  }

  run(): void {
    this.anneal();
    this.pairwiseUntilStable(PAIRWISE_PASSES);
    this.permute();
    this.relocateLanes();
    this.router.layoutRoutes();
  }
}

/**
 * Handle ordering: for every card, try exchanging any two of its anchors on a side and keep the exchange when the
 * channel it feeds gets fewer crossings; repeat until nothing improves. Each trial re-routes only that channel. Then
 * every long edge moves to whichever free lane gives its channels the fewest crossings, and the anchors are polished
 * again; this repeats while it keeps helping.
 */
export function polishAnchors(router: Router): void {
  new AnchorPolisher(router).run();
}

interface Vertical {
  readonly x: number;
  readonly r: Route;
  readonly key: AnchorKey | null;
}

interface Move {
  readonly r: Route;
  readonly key: AnchorKey;
  readonly dir: number;
}

/** The position of the guard that vertical `x` grazes among the bends and ends of the pass `ps`, if any. */
function grazedGuard(ps: Readonly<Pass>, x: number): number | null {
  const dx = ps.xout - ps.xin;
  if (Math.abs(dx) <= JOG_THRESHOLD) return Math.abs(x - ps.xin) < CLEARANCE ? ps.xin : null;
  const lo = Math.min(ps.xin, ps.xout);
  const hi = Math.max(ps.xin, ps.xout);
  if (!(x > lo - CLEARANCE && x < hi + CLEARANCE)) return null;
  const sg = dx > 0 ? 1 : -1;
  const d = ps.d;
  let grazed: number | null = null;
  for (const g of [ps.xin, ps.xout, ps.xin + sg * d, ps.xout - sg * d]) {
    if (Math.abs(x - g) < CLEARANCE) grazed = g;
  }

  return grazed;
}

/** The anchor shift that clears vertical `v` from the pass `ps` of route `r` in channel `c`, if it needs one. */
function moveFor(c: number, r: Route, ps: Readonly<Pass>, v: Vertical): Move | undefined {
  const gx0 = grazedGuard(ps, v.x);
  if (gx0 === null) return undefined;
  if (v.key !== null) {
    return { r: v.r, key: v.key, dir: Math.abs(v.x - gx0) < SAME_POSITION ? (v.r.i > r.i ? 1 : -1) : v.x >= gx0 ? 1 : -1 };
  }
  const jogs = Math.abs(ps.xout - ps.xin) > JOG_THRESHOLD;
  if (c === r.ra && jogs) return { r, key: "px1", dir: ps.xin >= v.x ? 1 : -1 };
  if (c === r.rb - 1 && jogs) return { r, key: "px2", dir: ps.xout >= v.x ? 1 : -1 };

  return undefined;
}

/** The anchor shifts that clear every grazing vertical in the channel `c` whose passes are `list`. */
function channelMoves(c: number, list: readonly ChannelItem[]): Move[] {
  const vs: Vertical[] = [];
  for (const { ps, r } of list) {
    vs.push({ x: ps.xin, r, key: c === r.ra ? "px1" : null });
    if (Math.abs(ps.xin - ps.xout) > JOG_THRESHOLD) vs.push({ x: ps.xout, r, key: c === r.rb - 1 ? "px2" : null });
  }
  const moves: Move[] = [];
  for (const { ps, r } of list) {
    for (const v of vs) {
      if (v.r === r) continue;
      const move = moveFor(c, r, ps, v);
      if (move !== undefined) moves.push(move);
    }
  }

  return moves;
}

/** Applies each move once, unless it would put the anchor within reach of another anchor on the same card side. */
function applyMoves(router: Router, moves: readonly Move[]): void {
  const done = new Set<string>();
  for (const m of moves) {
    const id = `${String(m.r.i)}${m.key}`;
    if (done.has(id)) continue;
    done.add(id);
    const n = m.key === "px1" ? m.r.a : m.r.b;
    const left = router.ncx(n) - NODEW / 2 + ANCHOR_INSET;
    const right = router.ncx(n) + NODEW / 2 - ANCHOR_INSET;
    const nx = Math.max(left, Math.min(right, m.r[m.key] + m.dir * NUDGE_STEP));
    const clash = router.routes.some(
      (q) => q !== m.r && (m.key === "px1" ? q.a === n : q.b === n) && Math.abs(q[m.key] - nx) < CLEARANCE,
    );
    if (!clash) m.r.setAnchor(m.key, nx);
  }
}

/**
 * Repair: no edge may graze another one's vertical or bend (that reads as two edges merging). Anchors are shifted
 * sideways until every vertical keeps clear of the other edges' bends and verticals.
 */
export function repairAnchors(router: Router): void {
  for (let iter = 0; iter < REPAIR_ROUNDS; iter++) {
    const moves = router.chPass.flatMap((list, c) => channelMoves(c, list));
    if (moves.length === 0) break;
    applyMoves(router, moves);
    router.layoutRoutes();
  }
}
