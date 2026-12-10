import { categories } from "../data/categories.ts";
import { NODEH, NODEW } from "../layout/constants.ts";
import type { Point } from "../layout/types.ts";
import * as graphStyles from "../styles/graph.css.ts";
import * as states from "../styles/states.css.ts";
import { setVar } from "./cards.ts";
import { htmlElement } from "./dom.ts";
import { select } from "./selection.ts";
import type { Chip, Ctx, Dock, EdgeView, Exit, Rect } from "./types.ts";

const EH = 24;
const GAP = 5;
const GLIDE = 280;
const MORPH = 260;

type Group = "up" | "down";

interface Candidate {
  readonly id: string;
  cls: "pre" | "post" | "";
  lit: boolean;
  readonly pts: Exit[];
  readonly pr: number;
}

interface Placed {
  readonly id: string;
  readonly cls: "pre" | "post" | "";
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

/** Gives a chip its state classes. */
function setChipClasses(chip: Chip, cls: "pre" | "post" | ""): void {
  chip.el.className = cls === "" ? graphStyles.label : `${graphStyles.label} ${cls === "pre" ? states.pre : states.post}`;
}

/** The chip for a concept in the up (needed) or down (needed by) group, created the first time it is wanted. */
function chipFor(ctx: Ctx, group: Group, id: string): Chip {
  const key = group + id;
  const existing = ctx.chips.get(key);
  if (existing) return existing;
  const m = ctx.nodeById.get(id);
  if (!m) throw new Error(`Unknown concept ${id}`);
  const d = htmlElement("div");
  d.className = graphStyles.label;
  const dot = htmlElement("span");
  dot.classList.add(graphStyles.labelDot);
  dot.style.background = categories[m.area].colour;
  const ar = htmlElement("i", {}, [group === "up" ? "↑" : "↓"]);
  const tx = htmlElement("span", {}, [m.label]);
  tx.classList.add(graphStyles.labelText);
  d.append(ar, dot, tx);
  d.title = m.label;
  d.onclick = (ev) => {
    ev.stopPropagation();
    select(ctx, id);
  };
  d.addEventListener("pointerdown", (ev) => ev.stopPropagation());
  ctx.shell.labels.appendChild(d);
  d.style.display = "flex";
  const naturalWidth = Math.ceil(d.offsetWidth) + 8;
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

function exitPoint(ix: number, iy: number, ox: number, oy: number, W: number, H: number): Exit | null {
  let best = 2;
  let side: Exit["side"] | "" = "";
  const tryT = (tt: number, sd: Exit["side"]): void => {
    if (tt >= 0 && tt < best) {
      best = tt;
      side = sd;
    }
  };
  const dx = ox - ix;
  const dy = oy - iy;
  if (dx < 0) tryT((0 - ix) / dx, "left");
  if (dx > 0) tryT((W - ix) / dx, "right");
  if (dy < 0) tryT((0 - iy) / dy, "top");
  if (dy > 0) tryT((H - iy) / dy, "bottom");
  if (best > 1 || side === "") return null;
  return { x: ix + dx * best, y: iy + dy * best, side };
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
  if (!n) throw new Error(`Unknown concept ${d.id}`);
  const st = now - (d.time === undefined ? now : d.time);
  d.time = now;
  let m = d.morph === undefined ? 0 : d.morph;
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
  let e = m * m * (3 - 2 * m);
  const nw = NODEW * k;
  const nh = NODEH * k;
  let nx = n.x * k + t.x;
  let ny = n.y * k + t.y;
  const r0 = ctx.shell.stage.getBoundingClientRect();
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
  let op = Math.min(1, m * 3) * (d.dim ? 0.2 : 1);
  /* a maximised card's neighbours are links inside its text: the chips travel to where those links will appear and dissolve there */
  const dock = ctx.dock;
  if (dock) {
    const rc = dock.rects.get(d.id);
    const pe = dock.p * dock.p * (3 - 2 * dock.p);
    const arrival = dock.arrival?.get(d.id);
    if (arrival !== undefined) op *= arrival;
    if (rc) {
      X += (rc.x - X) * pe;
      Y += (rc.y - Y) * pe;
      Wd += (rc.w - Wd) * pe;
      Hd += (rc.h - Hd) * pe;
      op *= 1 - pe * pe;
    } else op *= 1 - dock.p;
    style.transform = `translate(${X.toFixed(1)}px,${Y.toFixed(1)}px)`;
    style.width = `${Wd.toFixed(1)}px`;
    style.height = `${Hd.toFixed(1)}px`;
  }
  style.opacity = op.toFixed(2);
  setVar(d.el, graphStyles.labelContent, (e >= 1 ? 1 : Math.max(0, Math.min(1, (m - 0.55) * 2.5))).toFixed(2));
  d.animating = d.want ? m < 1 : m > 0;
}

/**
 * A chip follows its edge exactly; when the edge's exit point jumps (a run of the edge crosses the window border),
 * the chip glides from where it was to where it now belongs instead of popping.
 */
function placeChip(ctx: Ctx, d: Chip, x: number, y: number, w: number): void {
  const now = performance.now();
  let f0 = d.glideStart === undefined ? 0 : Math.max(0, 1 - (now - d.glideStart) / GLIDE);
  if (
    d.targetX !== undefined &&
    d.targetY !== undefined &&
    (Math.hypot(x - d.targetX, y - d.targetY) > 80 ||
      (ctx.glideAll && (Math.hypot(x - d.targetX, y - d.targetY) > 1 || Math.abs(w - (d.targetWidth || w)) > 1)))
  ) {
    const e0 = f0 * f0 * (3 - 2 * f0);
    d.offsetX = d.targetX + (d.offsetX || 0) * e0 - x;
    d.offsetY = d.targetY + (d.offsetY || 0) * e0 - y;
    d.offsetWidth = (d.drawnWidth || w) - w;
    d.glideStart = now;
    f0 = 1;
  }
  d.targetWidth = w;
  d.targetX = x;
  d.targetY = y;
  const e = f0 * f0 * (3 - 2 * f0);
  d.placedX = x + (d.offsetX || 0) * e;
  d.placedY = y + (d.offsetY || 0) * e;
  d.placedWidth = w + (d.offsetWidth || 0) * e;
  d.want = true;
  chipDraw(ctx, d, now);
  if (f0 > 0) d.animating = true;
}

function edgePoints(ctx: Ctx, e: EdgeView): readonly Point[] | null {
  return ctx.mode === "time" ? e.timelinePoints : e.route.points;
}

/**
 * Edge labels: wherever an edge runs off the view toward a concept that is out of view, that concept is named in
 * a chip. Every chip sits on its own edge, at the point where that edge leaves the view.
 */
export function updateEdgeLabels(ctx: Ctx): void {
  if (ctx.morphing) {
    for (const cd of ctx.chips.values()) {
      cd.el.style.display = "none";
      cd.morph = 0;
      cd.want = false;
      cd.targetX = undefined;
      cd.time = undefined;
      cd.animating = false;
    }
    ctx.dock = null;
    return;
  }
  const f = ctx.selected; /* hovering never moves the labels; only a selection changes which are shown */
  if (f !== ctx.labelFocus) {
    ctx.labelFocus = f;
    ctx.glideAll = true;
  }
  const eA = f ? ctx.graph.ancestors(f) : null;
  const eD = f ? ctx.graph.descendants(f) : null;
  const t = ctx.view;
  const k = t.k;
  const r = ctx.shell.stage.getBoundingClientRect();
  const W = r.width;
  const H = r.height;
  const shown = new Set<string>();
  let again = false;
  ctx.dock = null;
  const focusNode = ctx.focusNode;
  const focusInfo = focusNode?.info;
  if (f && focusNode && focusInfo && focusNode.id === f && focusInfo.links.size > 0 && ctx.focusProgress > 0.5) {
    const dock: Dock = { p: Math.min(1, (ctx.focusProgress - 0.5) / 0.4), rects: new Map(), arrival: undefined };
    for (const [li, link] of focusInfo.links) {
      const lr = link.getBoundingClientRect();
      const rect: Rect = { x: lr.left - r.left, y: lr.top - r.top, w: lr.width, h: lr.height };
      dock.rects.set(li, rect);
    }
    ctx.dock = dock;
  }
  const lit = (e: EdgeView): { cls: "pre" | "post" | ""; lit: boolean } => {
    if (!f || !eA || !eD) return { cls: "", lit: true };
    const inA = (e.edge.to === f || eA.has(e.edge.to)) && (e.edge.from === f || eA.has(e.edge.from));
    const inD = (e.edge.from === f || eD.has(e.edge.from)) && (e.edge.to === f || eD.has(e.edge.to));
    return { cls: inA ? "pre" : inD ? "post" : "", lit: inA || inD };
  };
  if (k > 0.6 && (f || (k > 1.3 && ctx.mode === "deps"))) {
    const groups: Record<Group, Map<string, Candidate>> = { up: new Map(), down: new Map() };
    const on = (n: { x: number; y: number }): boolean => {
      const sx = n.x * k + t.x;
      const sy = n.y * k + t.y;
      return sx < W && sy < H && sx + NODEW * k > 0 && sy + NODEH * k > 0;
    };
    for (const e of ctx.edges) {
      const from = ctx.nodeById.get(e.edge.from);
      const to = ctx.nodeById.get(e.edge.to);
      if (!from || !to) throw new Error(`Edge ${e.edge.index} names an unknown concept`);
      const offA = !on(from);
      const offB = !on(to);
      if (!offA && !offB) continue;
      const { cls, lit: isLit } = lit(e);
      const P = edgePoints(ctx, e);
      if (!P) continue;
      const n = P.length;
      const vis: number[] = [];
      for (let j = 0; j < n; j++) {
        const p = P[j];
        if (p === undefined) throw new Error("Route point out of range");
        const x = p[0] * k + t.x;
        const y = p[1] * k + t.y;
        if (x >= 0 && x <= W && y >= 0 && y <= H) vis.push(j);
      }
      if (!vis.length) continue;
      const pt = (j: number): [number, number] => {
        const p = P[j];
        if (p === undefined) throw new Error("Route point out of range");
        return [p[0] * k + t.x, p[1] * k + t.y];
      };
      const add = (grp: Group, id: string, X: Exit): void => {
        let g = groups[grp].get(id);
        if (!g) {
          g = { id, cls: "", lit: false, pts: [], pr: ctx.selected && (e.edge.from === ctx.selected || e.edge.to === ctx.selected) ? 0 : 1 };
          groups[grp].set(id, g);
        }
        if (isLit) {
          g.cls = cls;
          g.lit = true;
        }
        if (isLit && f) g.pts.unshift(X);
        else g.pts.push(X);
      };
      /* the chip row is EH tall, so the chip belongs where the edge crosses the middle of the row, not at the window border */
      const onRow = (X: Exit | null, grp: Group, from2: number, to2: number): Exit | null => {
        if (!X || X.side === "left" || X.side === "right") return X;
        const yc = grp === "up" ? 10 + EH / 2 : H - 10 - EH / 2;
        let hit: number | null = null;
        for (let j = from2; j < to2; j++) {
          const p0 = pt(j);
          const p1 = pt(j + 1);
          if ((p0[1] - yc) * (p1[1] - yc) < 0) {
            hit = p0[0] + ((p1[0] - p0[0]) * (yc - p0[1])) / (p1[1] - p0[1]);
            if (grp === "up") break;
          }
        }
        return hit === null ? X : { x: hit, y: yc, side: X.side };
      };
      const first = vis[0];
      const lv = vis[vis.length - 1];
      if (first === undefined || lv === undefined) throw new Error("Visible route is empty");
      if (offA && first > 0) {
        const a = pt(first);
        const b = pt(first - 1);
        const X = exitPoint(a[0], a[1], b[0], b[1], W, H);
        if (X) {
          const placed = onRow(X, "up", first - 1, lv);
          if (placed) add("up", e.edge.from, placed);
        }
      }
      if (offB && lv < n - 1) {
        const a2 = pt(lv);
        const b2 = pt(lv + 1);
        const X2 = exitPoint(a2[0], a2[1], b2[0], b2[1], W, H);
        if (X2) {
          const placed = onRow(X2, "down", first, lv + 1);
          if (placed) add("down", e.edge.to, placed);
        }
      }
    }
    /* a card that fills the window needs no chips: its prerequisites and dependants are links inside its own text */
    const docked = Boolean(f && focusNode && focusNode.id === f && ctx.focusProgress > 0.9);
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
        const X = g.pts[0];
        if (X === undefined) throw new Error("Candidate has no exit point");
        const chip = chipFor(ctx, grp, g.id);
        const placed: Placed = { id: g.id, cls: g.cls, lit: g.lit, pr: g.pr, grp, X, chip, w: chip.naturalWidth, xm: 0, row: 0, room: 0 };
        if (X.side === "left" || X.side === "right") side[X.side].push(placed);
        else rows[grp].push(placed);
      }
    }
    const bandL: { y: number; w: number }[] = [];
    const bandR: { y: number; w: number }[] = [];
    const hudRc = ctx.shell.hud.getBoundingClientRect();
    const hudB = { top: hudRc.top - r.top, bottom: hudRc.bottom - r.top, right: hudRc.right - r.left };
    for (const sd of ["left", "right"] as const) {
      let L = side[sd].sort((a, b) => a.pr - b.pr || a.X.y - b.X.y);
      const ys: number[] = [];
      for (const g of L) {
        g.w = Math.min(g.chip.naturalWidth, 230);
        g.chip.el.style.width = `${g.w}px`;
      }
      L.sort((a, b) => a.X.y - b.X.y);
      /* nothing selected: only chips that fit exactly on their own edge are shown; a pile of displaced ones is unreadable */
      let lastY = -1e9;
      const Ln = L.filter((g) => {
        if (g.X.y - lastY < EH + 4) return false;
        lastY = g.X.y;
        return true;
      });
      /* selecting only dims the chips that are not part of the selection; the others stay exactly where they are */
      L = f ? L.filter((g) => g.lit || Ln.indexOf(g) >= 0) : Ln;
      L.forEach((g, i) => {
        ys[i] = Math.min(H - 8 - EH, Math.max(8, g.X.y - EH / 2));
      });
      for (let i = 1; i < L.length; i++) ys[i] = Math.max(ys[i] ?? 0, (ys[i - 1] ?? 0) + EH + 3);
      let lim = H - 8;
      for (let i = L.length - 1; i >= 0; i--) {
        ys[i] = Math.min(ys[i] ?? 0, lim - EH);
        lim = (ys[i] ?? 0) - 3;
      }
      L.forEach((g, i) => {
        const yi = ys[i] ?? 0;
        /* beside the floating controls a chip slides inward along its edge rather than moving up or down off it */
        const x = sd === "left" ? (yi < hudB.bottom + 4 ? hudB.right + 12 : 4) : yi < 182 ? W - 72 - g.w : W - 4 - g.w;
        const d = g.chip;
        setChipClasses(d, g.cls);
        d.el.style.display = "flex";
        d.dim = Boolean(f) && !g.lit;
        placeChip(ctx, d, x, yi, g.w);
        shown.add(g.grp + g.id);
        if (d.animating) again = true;
        (sd === "left" ? bandL : bandR).push({ y: yi, w: g.w + (x > 8 && x < W / 2 ? x : 0) });
      });
    }
    let topEdge = 0; /* how far the chip rows reach into the window, so a focused card can keep clear of them */
    let botEdge = H;
    for (const grp of ["up", "down"] as const) {
      const list = rows[grp];
      let y = grp === "up" ? 10 : H - 10 - EH;
      /* a window too narrow to leave room beside the floating title bar puts the top rows below it rather than behind it */
      if (grp === "up" && W - (hudB.right + 12) < 380) y = hudB.bottom + 8;
      let avail = grp === "up" ? W - 70 : W - 10;
      let left = 10;
      for (const q of bandL) if (q.y < y + EH && q.y + EH > y) left = Math.max(left, 4 + q.w + GAP);
      for (const q of bandR) if (q.y < y + EH && q.y + EH > y) avail = Math.min(avail, W - 4 - q.w - GAP);
      for (const g of list) g.xm = Math.min(W - 12, Math.max(12, g.X.x));
      /* a chip must not hide any other drawn edge, or it is unclear which one it names: its width is limited to the
         clear space around its own edge in this row, and a chip that cannot then be read is not shown */
      /* up to two rows (the second just inside the first) so chips keep their full names where they can.
         Rows are decided from every candidate chip, lit or not, so a chip never changes row when a node is selected. */
      const MINW = 60;
      const MINW0 = 60;
      const y2 = grp === "up" ? y + EH + 4 : y - EH - 4;
      const ycs = [y + EH / 2, y2 + EH / 2];
      const lx = list.map((g) => g.X.x);
      const crossXs = (litOnly: boolean): number[] => {
        const ex: number[] = [];
        for (const e of ctx.edges) {
          if (litOnly) {
            if (!eA || !eD) throw new Error("A lit-only crossing pass needs a selection");
            const inA2 = (e.edge.to === f || eA.has(e.edge.to)) && (e.edge.from === f || eA.has(e.edge.from));
            const inD2 = (e.edge.from === f || eD.has(e.edge.from)) && (e.edge.to === f || eD.has(e.edge.to));
            if (!inA2 && !inD2) continue;
          }
          const P2 = edgePoints(ctx, e);
          if (!P2) continue;
          for (let j = 1; j < P2.length; j++) {
            const pa = P2[j - 1];
            const pb = P2[j];
            if (pa === undefined || pb === undefined) throw new Error("Route point out of range");
            for (const yc of ycs) {
              const y0 = pa[1] * k + t.y;
              const y1 = pb[1] * k + t.y;
              let xx: number | null = null;
              if ((y0 - yc) * (y1 - yc) < 0) xx = (pa[0] + ((pb[0] - pa[0]) * (yc - y0)) / (y1 - y0)) * k + t.x;
              else if (y0 === yc) xx = pa[0] * k + t.x;
              if (xx !== null) {
                const xv = xx;
                if (!lx.some((q) => Math.abs(q - xv) < 3)) ex.push(xv); /* labelled edges are covered on purpose */
              }
            }
          }
        }
        return ex;
      };
      const roomOf = (g: Placed, ex: readonly number[]): number => {
        let gl = 1e9;
        let gr = 1e9;
        for (const x of ex) {
          const dd = x - g.X.x;
          if (dd > 2.5 && dd < gr) gr = dd;
          else if (dd < -2.5 && -dd < gl) gl = -dd;
        }
        return Math.max(MINW0, 2 * Math.min(gl, gr) - GAP);
      };
      /* its edges are hidden behind the card, so nothing limits a chip */
      const exAll = docked ? [] : crossXs(false);
      const exLit = docked ? [] : f ? crossXs(true) : exAll;
      const order = list.slice().sort((a, b) => a.xm - b.xm);
      const ends = [left - GAP, left - GAP];
      for (const g of order) {
        const w0 = Math.min(g.chip.naturalWidth, roomOf(g, exAll));
        const x0 = g.xm - w0 / 2;
        let rr = -1;
        for (let q = 0; q < 2 && rr < 0; q++) if (x0 >= (ends[q] ?? 0) + GAP) rr = q;
        if (rr < 0) rr = (ends[0] ?? 0) <= (ends[1] ?? 0) ? 0 : 1;
        g.row = rr;
        ends[rr] = Math.max((ends[rr] ?? 0) + GAP, x0) + w0;
      }
      /* a lit chip only has to clear the other lit edges: dimmed ones are barely visible, so they do not cut its name short */
      for (const g of list) g.room = roomOf(g, f && g.lit ? exLit : exAll);
      const rowL = [list.filter((g) => g.row === 0), list.filter((g) => g.row === 1)];
      for (const rw of rowL) rw.sort((a, b) => a.xm - b.xm);
      rowL.forEach((rowList, ri) => {
        let keep = rowList;
        const yy = ri === 0 ? y : y2;
        const pos: number[] = [];
        let lft = left;
        const av = avail;
        if (hudB.top < yy + EH && hudB.bottom > yy) lft = Math.max(lft, hudB.right + 12);
        /* with nothing selected a chip too cramped to be read is dropped, not shown as a bare dot */
        const allRow = keep.slice();
        let xs: number[];
        while (keep.length) {
          xs = keep.map((g) => g.xm);
          let worst = -1;
          let wv = 1e9;
          keep.forEach((g, j) => {
            const xj = xs[j] ?? 0;
            const gl = j > 0 ? xj - (xs[j - 1] ?? 0) : 1e9;
            const gr = j < keep.length - 1 ? (xs[j + 1] ?? 0) - xj : 1e9;
            const m = Math.min(gl, gr, g.room) - GAP;
            const ww = Math.max(MINW, Math.min(g.chip.naturalWidth, m));
            const out = xj - ww / 2 < lft || xj + ww / 2 > av;
            if ((m < Math.min(g.chip.naturalWidth, 96) || out) && (out ? -1e9 : m) < wv) {
              wv = out ? -1e9 : m;
              worst = j;
            }
          });
          if (worst < 0) break;
          keep.splice(worst, 1);
        }
        if (f) keep = allRow.filter((g) => g.lit || keep.indexOf(g) >= 0);
        xs = keep.map((g) => g.xm);
        keep.forEach((g, i) => {
          const xi = xs[i] ?? 0;
          const gl = i > 0 ? xi - (xs[i - 1] ?? 0) : 1e9;
          const gr = i < keep.length - 1 ? (xs[i + 1] ?? 0) - xi : 1e9;
          g.w = Math.max(MINW, Math.min(g.chip.naturalWidth, Math.min(gl, gr) - GAP, g.room));
          g.chip.el.style.width = `${g.w}px`;
          pos[i] = xi - g.w / 2;
        });
        for (let i = 0; i < keep.length; i++) {
          const prev = keep[i - 1];
          pos[i] = Math.max(i && prev ? (pos[i - 1] ?? 0) + prev.w + GAP : lft, pos[i] ?? 0);
        }
        let lim = av;
        for (let i = keep.length - 1; i >= 0; i--) {
          const gi = keep[i];
          if (gi === undefined) throw new Error("Chip row out of range");
          pos[i] = Math.min(pos[i] ?? 0, lim - gi.w);
          lim = (pos[i] ?? 0) - GAP;
        }
        /* a chip is read as belonging to the edge it sits on, so it stays centred on it: where clamping would push it
           sideways it is narrowed instead (never below a readable width) rather than slid off its edge */
        keep.forEach((g, i) => {
          const off = (pos[i] ?? 0) + g.w / 2 - g.xm;
          const ao = Math.abs(off);
          if (!docked && ao > 10) {
            const nw = Math.max(Math.min(g.w, 110), g.w - 2 * (ao - 10));
            if (nw < g.w) {
              g.w = nw;
              g.chip.el.style.width = `${nw}px`;
              const prev = keep[i - 1];
              pos[i] = Math.min(Math.max(g.xm - nw / 2, i && prev ? (pos[i - 1] ?? 0) + prev.w + GAP : lft), av - nw);
            }
          }
        });
        keep.forEach((g, i) => {
          const d = g.chip;
          setChipClasses(d, g.cls);
          d.el.style.display = "flex";
          d.dim = Boolean(f) && !g.lit;
          placeChip(ctx, d, pos[i] ?? 0, yy, g.w);
          shown.add(grp + g.id);
          if (d.animating) again = true;
          if (grp === "up") topEdge = Math.max(topEdge, yy + EH);
          else botEdge = Math.min(botEdge, yy);
        });
      });
    }
    /* a focused card keeps its contents clear of the chips: the layout's top and bottom margins follow the rows in use */
    if (f && focusNode && focusInfo && focusNode.id === f && ctx.focusProgress > 0.9) {
      const pt = Math.max(76, Math.ceil(topEdge + 14));
      const pb = Math.max(76, Math.ceil(H - botEdge + 14));
      if (focusInfo.padTop !== pt || focusInfo.padBottom !== pb) {
        focusInfo.padTop = pt;
        focusInfo.padBottom = pb;
        setVar(focusInfo.box, graphStyles.padTop, `${pt}px`);
        setVar(focusInfo.box, graphStyles.padBottom, `${pb}px`);
        focusInfo.fitKey = "";
      }
    }
  }
  ctx.glideAll = false;
  /* every link in a maximising card's text has a chip that travels to it. Where the layout showed none (the neighbour's card is
     still on screen, or its chip would not fit), one appears at the card's own edge, at the port of that very edge, and joins the rest */
  const curDock = ctx.dock;
  if (curDock && f) {
    curDock.arrival = new Map();
    for (const e of ctx.edges) {
      const grp: Group | null = e.edge.to === f ? "up" : e.edge.from === f ? "down" : null;
      if (!grp) continue;
      const id = grp === "up" ? e.edge.from : e.edge.to;
      const key = grp + id;
      if (shown.has(key) || !curDock.rects.has(id)) continue;
      const d = chipFor(ctx, grp, id);
      const w = Math.min(d.naturalWidth || 120, 170);
      const focusCard = ctx.nodeById.get(f);
      if (!focusCard) throw new Error(`Unknown concept ${f}`);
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
      d.placedX = Math.max(8, Math.min(W - 8 - w, px - w / 2));
      d.placedY = grp === "up" ? 10 : H - 10 - EH;
      d.placedWidth = w;
      curDock.arrival.set(id, Math.min(1, curDock.p * 5));
      chipDraw(ctx, d, performance.now());
      shown.add(key);
      again = true;
    }
  }
  const tnow = performance.now();
  for (const [key, ch] of ctx.chips) {
    if (!shown.has(key) && ch.el.style.display !== "none") {
      ch.want = false;
      chipDraw(ctx, ch, tnow);
      if (ch.animating) again = true;
    }
  }
  if (again && !ctx.chipFrame) {
    ctx.chipFrame = requestAnimationFrame(() => {
      ctx.chipFrame = 0;
      updateEdgeLabels(ctx);
    });
  }
}
