import { at } from "../at.ts";
import { KL, LROUNDS, LWIN, NODEW, PAD, SLOTW } from "../constants.ts";
import type { Router } from "../router.ts";
import type { Route } from "../types.ts";

type AnchorKey = "px1" | "px2";

interface AnchorGroup {
  readonly l: Route[];
  readonly k: AnchorKey;
  readonly c: number;
}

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

/**
 * Handle ordering: for every card, try exchanging any two of its anchors on a side and keep the exchange when the
 * channel it feeds gets fewer crossings; repeat until nothing improves. Each trial re-routes only that channel. Then
 * every long edge moves to whichever free lane gives its channels the fewest crossings, and the anchors are polished
 * again; this repeats while it keeps helping.
 */
export function polishAnchors(router: Router): void {
  const { routes, rows } = router;
  const groups: AnchorGroup[] = [];
  for (const n of router.placed) {
    const outs = routes.filter((r) => r.a === n);
    const ins = routes.filter((r) => r.b === n);
    if (outs.length > 1) groups.push({ l: outs, k: "px1", c: n.col });
    if (ins.length > 1) groups.push({ l: ins, k: "px2", c: n.col - 1 });
  }
  const cost: number[] = [];
  for (let c = 0; c < rows - 1; c++) cost[c] = router.chanCost(c);
  /* simulated annealing with a fixed seed first (escapes local optima), then the exhaustive pairwise polish below */
  let seed = 104729;
  const NIT = 20000;
  const rnd = (): number => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;

    return seed / 4294967296;
  };
  for (let it = 0; it < NIT; it++) {
    const g0 = at(groups, Math.floor(rnd() * groups.length));
    const m0 = g0.l.length;
    const i0 = Math.floor(rnd() * m0);
    let j0 = Math.floor(rnd() * (m0 - 1));
    if (j0 >= i0) j0++;
    const p0 = at(g0.l, i0);
    const q0 = at(g0.l, j0);
    const t0 = p0[g0.k];
    const T = 3 * Math.pow(0.05 / 3, it / NIT);
    p0[g0.k] = q0[g0.k];
    q0[g0.k] = t0;
    router.syncPasses(p0);
    router.syncPasses(q0);
    const c1 = router.chanCost(g0.c);
    const dl = c1 - at(cost, g0.c);
    if (dl <= 0 || rnd() < Math.exp(-dl / T)) {
      cost[g0.c] = c1;
    } else {
      q0[g0.k] = p0[g0.k];
      p0[g0.k] = t0;
      router.syncPasses(p0);
      router.syncPasses(q0);
      router.chanCost(g0.c);
    }
  }
  const pairwise = (): boolean => {
    let improved = false;
    for (const g of groups) {
      for (let i = 0; i < g.l.length; i++) {
        for (let j = i + 1; j < g.l.length; j++) {
          const p = at(g.l, i);
          const q = at(g.l, j);
          const t = p[g.k];
          p[g.k] = q[g.k];
          q[g.k] = t;
          router.syncPasses(p);
          router.syncPasses(q);
          const cn = router.chanCost(g.c);
          if (cn < at(cost, g.c)) {
            cost[g.c] = cn;
            improved = true;
          } else {
            q[g.k] = p[g.k];
            p[g.k] = t;
            router.syncPasses(p);
            router.syncPasses(q);
            router.chanCost(g.c);
          }
        }
      }
    }

    return improved;
  };
  for (let pass = 0; pass < 8; pass++) {
    if (!pairwise()) break;
  }
  /* a swap of two anchors cannot undo a three-way tangle (the best order may need all of them to move), so every card
     with 3 to 6 anchors on a side is also tried in every possible order; the order with the fewest crossings in its
     channel is kept */
  for (let pass2 = 0; pass2 < 4; pass2++) {
    let improved2 = false;
    for (const g of groups) {
      const m = g.l.length;
      if (m < 3 || m > 6) continue;
      const base = g.l.map((r) => r[g.k]);
      let bestC = at(cost, g.c);
      let bestP: number[] | null = null;
      for (const pm of permsOf(m)) {
        g.l.forEach((r, i) => {
          r[g.k] = at(base, at(pm, i));
          router.syncPasses(r);
        });
        const cn = router.chanCost(g.c);
        if (cn < bestC) {
          bestC = cn;
          bestP = pm;
        }
      }
      const pm2 = bestP ?? g.l.map((_, i) => i);
      g.l.forEach((r, i) => {
        r[g.k] = at(base, at(pm2, i));
        router.syncPasses(r);
      });
      router.chanCost(g.c);
      if (bestP) {
        cost[g.c] = bestC;
        improved2 = true;
      }
    }
    if (!improved2) break;
  }
  /* lanes */
  const longs = router.longRoutes();
  const chanSum = (r: Route): number => {
    let s0 = 0;
    for (let c = r.ra; c < r.rb; c++) s0 += router.chanCost(c);

    return s0;
  };
  for (let round = 0; round < LROUNDS; round++) {
    let gain = 0;
    for (const r of longs) {
      const ga = Math.round((router.ncx(r.a) - PAD) / SLOTW) + router.minS - router.minS;
      const gb = Math.round((router.ncx(r.b) - PAD) / SLOTW);
      const cur = router.laneOf(r);
      const curG = cur.g;
      const curK = cur.k;
      router.setLaneOccupancy(curG, curK, r.ra, r.rb, false);
      let best = chanSum(r);
      let bg = curG;
      let bk = curK;
      const seen = new Set<number>();
      for (const c0 of [ga, gb, Math.round((ga + gb) / 2)]) {
        for (let g = Math.max(0, c0 - LWIN); g <= Math.min(router.gutters - 1, c0 + LWIN); g++) {
          for (let k = 0; k < KL; k++) {
            const key = g * 10 + k;
            if (seen.has(key)) continue;
            seen.add(key);
            let free = true;
            const column = at(at(router.occupied, g), k);
            for (let ch = r.ra; ch < r.rb; ch++) {
              if (at(column, ch)) {
                free = false;
                break;
              }
            }
            if (!free) continue;
            router.applyLane(r, g, k);
            const cn = chanSum(r);
            if (cn < best) {
              best = cn;
              bg = g;
              bk = k;
            }
          }
        }
      }
      router.applyLane(r, bg, bk);
      chanSum(r);
      router.setLaneOccupancy(bg, bk, r.ra, r.rb, true);
      if (bg !== curG || bk !== curK) gain++;
    }
    for (let c = 0; c < rows - 1; c++) cost[c] = router.chanCost(c);
    for (let pass2 = 0; pass2 < 4; pass2++) {
      if (!pairwise()) break;
    }
    if (!gain) break;
  }
  router.layoutRoutes();
}

/**
 * Repair: no edge may graze another one's vertical or bend (that reads as two edges merging). Anchors are shifted
 * sideways until every vertical keeps clear of the other edges' bends and verticals.
 */
export function repairAnchors(router: Router): void {
  const CL = 5;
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
  for (let iter = 0; iter < 40; iter++) {
    const moves: Move[] = [];
    router.chPass.forEach((list, c) => {
      const vs: Vertical[] = [];
      for (const it of list) {
        const r = it.r;
        const ps = it.ps;
        vs.push({ x: ps.xin, r, key: c === r.ra ? "px1" : null });
        if (Math.abs(ps.xin - ps.xout) > 0.01) vs.push({ x: ps.xout, r, key: c === r.rb - 1 ? "px2" : null });
      }
      for (const it of list) {
        const ps = it.ps;
        const r = it.r;
        const dx = ps.xout - ps.xin;
        const lo = Math.min(ps.xin, ps.xout);
        const hi = Math.max(ps.xin, ps.xout);
        const guards = [ps.xin, ps.xout];
        if (Math.abs(dx) > 0.01) {
          const sg = dx > 0 ? 1 : -1;
          const d = ps.d;
          guards.push(ps.xin + sg * d, ps.xout - sg * d);
        }
        for (const v of vs) {
          if (v.r === r) continue;
          let bad = false;
          let gx0 = 0;
          if (Math.abs(dx) > 0.01 && v.x > lo - CL && v.x < hi + CL) {
            for (const g of guards) {
              if (Math.abs(v.x - g) < CL) {
                bad = true;
                gx0 = g;
              }
            }
          } else if (Math.abs(dx) <= 0.01 && Math.abs(v.x - ps.xin) < CL) {
            bad = true;
            gx0 = ps.xin;
          }
          if (!bad) continue;
          if (v.key !== null) {
            moves.push({ r: v.r, key: v.key, dir: Math.abs(v.x - gx0) < 0.5 ? (v.r.i > r.i ? 1 : -1) : v.x >= gx0 ? 1 : -1 });
          } else if (c === r.ra && Math.abs(dx) > 0.01) {
            moves.push({ r, key: "px1", dir: ps.xin >= v.x ? 1 : -1 });
          } else if (c === r.rb - 1 && Math.abs(dx) > 0.01) {
            moves.push({ r, key: "px2", dir: ps.xout >= v.x ? 1 : -1 });
          }
        }
      }
    });
    if (moves.length === 0) break;
    const done = new Set<string>();
    for (const m of moves) {
      const id = `${m.r.i}${m.key}`;
      if (done.has(id)) continue;
      done.add(id);
      const n = m.key === "px1" ? m.r.a : m.r.b;
      const left = router.ncx(n) - NODEW / 2 + 6;
      const right = router.ncx(n) + NODEW / 2 - 6;
      const nx = Math.max(left, Math.min(right, m.r[m.key] + m.dir * 3));
      let clash = false;
      for (const q of routes(router)) {
        if (q !== m.r && (m.key === "px1" ? q.a === n : q.b === n) && Math.abs(q[m.key] - nx) < CL) clash = true;
      }
      if (!clash) m.r[m.key] = nx;
    }
    router.layoutRoutes();
  }
}

function routes(router: Router): readonly Route[] {
  return router.routes;
}
