import { NODEH, NODEW } from "../layout/constants.ts";
import { detailVisible } from "../visuals/visuals.css.ts";
import * as states from "../styles/states.css.ts";
import { buildNearPictures, stickTitles } from "./cards.ts";
import { placeColumns } from "./timeline.ts";
import { placeEndChips, selectEdge, select, syncHits, render } from "./selection.ts";
import { updateEdgeLabels } from "./labels.ts";
import type { Ctx, NodeView } from "./types.ts";

export const KMIN = 0.1;
export const KMAX = 14;

const LOD_NAMES = ["Overview", "Cards", "Close-up", "Detail"] as const;

function reducedMotion(): boolean {
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

/** Shows the overview titles only at the overview level of detail. */
export function updateLabels(ctx: Ctx): void {
  ctx.overviewLabels.setAttribute("display", ctx.lod === 0 ? "inline" : "none");
}

/**
 * Level of detail.
 * 0 overview (zoom < 0.6): cards collapse to flat category-coloured blocks, no pictures or titles.
 * 1 cards (0.6 - 1.3): picture + title strip; a card's picture is only built once it has been near the viewport.
 * 2 close-up (> 1.3): labels inside the pictures appear.
 * 3 detail (a card fills > 60% of the view): the card's explanation is shown beside its picture.
 * Edges drop their line hops below 0.55 zoom, where the 8 px bumps would be 4 px or less.
 */
function updateLOD(ctx: Ctx): void {
  const k = ctx.view.k;
  const rr = ctx.shell.stage.getBoundingClientRect();
  const fill = Math.max((NODEH * k) / rr.height, (NODEW * k) / rr.width);
  const lod = k < 0.6 ? 0 : fill > 0.6 ? 3 : k > 1.3 ? 2 : 1; /* 3: one card fills the view and its explanation is shown */
  if (lod !== ctx.lod) {
    ctx.lod = lod;
    ctx.shell.svg.classList.toggle(states.lod0, lod === 0);
    ctx.shell.svg.classList.toggle(detailVisible, lod >= 2);
    ctx.shell.detailLevel.textContent = LOD_NAMES[lod] ?? "";
  }
  updateLabels(ctx);
  const wantPlain = k < 0.6;
  if (wantPlain !== ctx.plainEdges) {
    ctx.plainEdges = wantPlain;
    for (const e of ctx.edges) e.el.setAttribute("d", wantPlain ? e.route.dPlain : e.route.d);
    syncHits(ctx);
  }
  if (lod >= 1) buildNearPictures(ctx);
}

/** Applies the view transform to the drawing and everything that follows it. */
export function apply(ctx: Ctx): void {
  const t = ctx.view;
  ctx.shell.viewport.setAttribute("transform", `translate(${t.x},${t.y}) scale(${t.k})`);
  /* corner radius stays a few pixels on screen however far you zoom, so a sticky title bar is never cut by a huge curve */
  const rx = Math.min(9, 12 / t.k);
  if (Math.abs(rx - ctx.cornerRadius) > 0.005) {
    ctx.cornerRadius = rx;
    ctx.cardClipRect.setAttribute("rx", rx.toFixed(3));
    for (const n of ctx.nodes) n.bodyEl.setAttribute("rx", rx.toFixed(3));
  }
  updateLOD(ctx);
  placeEndChips(ctx);
  placeColumns(ctx);
  stickTitles(ctx);
  updateEdgeLabels(ctx);
  const r = ctx.shell.stage.getBoundingClientRect();
  ctx.minimapViewport.setAttribute("x", String(-t.x / t.k));
  ctx.minimapViewport.setAttribute("y", String(-t.y / t.k));
  ctx.minimapViewport.setAttribute("width", String(r.width / t.k));
  ctx.minimapViewport.setAttribute("height", String(r.height / t.k));
}

export function zoomAt(ctx: Ctx, px: number, py: number, factor: number): void {
  const t = ctx.view;
  const k = Math.min(KMAX, Math.max(KMIN, t.k * factor));
  const f = k / t.k;
  t.x = px - (px - t.x) * f;
  t.y = py - (py - t.y) * f;
  t.k = k;
  apply(ctx);
}

export function fit(ctx: Ctx): void {
  const t = ctx.view;
  const r = ctx.shell.stage.getBoundingClientRect();
  const top = 64;
  const k = Math.min(r.width / ctx.width, (r.height - top) / ctx.height);
  t.k = k;
  t.x = (r.width - ctx.width * k) / 2;
  t.y = top + (r.height - top - ctx.height * k) / 2;
  apply(ctx);
}

export function startView(ctx: Ctx): void {
  const t = ctx.view;
  const r = ctx.shell.stage.getBoundingClientRect();
  let k = Math.min(0.85, (r.width / ctx.width) * 1.6);
  k = Math.max(k, 0.5);
  t.k = k;
  t.x = (r.width - ctx.width * k) / 2;
  t.y = 64;
  apply(ctx);
}

/**
 * Smooth camera move: the world point under the view centre travels in a straight line while the zoom
 * changes geometrically, eased in and out; any wheel or drag cancels it.
 */
export function flyTo(ctx: Ctx, wx: number, wy: number, k: number, msIn: number): void {
  const t = ctx.view;
  const r = ctx.shell.stage.getBoundingClientRect();
  const cx = r.width / 2;
  const cy = r.height / 2;
  const w0x = (cx - t.x) / t.k;
  const w0y = (cy - t.y) / t.k;
  const k0 = t.k;
  let t0: number | null = null;
  const id = ++ctx.flight;
  const ms = reducedMotion() ? 0 : msIn;
  if (!ms) {
    t.k = k;
    t.x = cx - wx * k;
    t.y = cy - wy * k;
    apply(ctx);
    return;
  }
  const step = (now: number): void => {
    if (id !== ctx.flight) return;
    if (t0 === null) t0 = now;
    const u = Math.min(1, (now - t0) / ms);
    const e = u < 0.5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2;
    const kk = k0 * Math.pow(k / k0, e);
    const px = w0x + (wx - w0x) * e;
    const py = w0y + (wy - w0y) * e;
    t.k = kk;
    t.x = cx - px * kk;
    t.y = cy - py * kk;
    apply(ctx);
    if (u < 1) requestAnimationFrame(step);
  };
  requestAnimationFrame(step);
}

function cancelFly(ctx: Ctx): void {
  ctx.flight++;
}

/**
 * A card is either a card on the map or the whole window, never something in between: when the zoom comes to rest part-way
 * through the transition, it carries on to whichever end it was nearer to.
 */
export function settleSoon(ctx: Ctx): void {
  window.clearTimeout(ctx.settleTimer);
  ctx.settleTimer = window.setTimeout(() => settle(ctx), 200);
}

function settle(ctx: Ctx): void {
  if (ctx.pointers.size || (ctx.drag && ctx.drag.moved)) {
    settleSoon(ctx);
    return;
  }
  const n: NodeView | null = ctx.focusNode;
  if (!n || ctx.focusProgress <= 0.015 || ctx.focusProgress >= 0.985) return;
  if (ctx.focusProgress >= 0.45) {
    select(ctx, n.id);
    return;
  }
  const r = ctx.shell.stage.getBoundingClientRect();
  flyTo(ctx, n.x + NODEW / 2, n.y + NODEH / 2, 0.58 / Math.max(NODEH / r.height, NODEW / r.width), 450);
}

function closest(target: EventTarget | null, selector: string): Element | null {
  return target instanceof Element ? target.closest(selector) : null;
}

/** Wires pan, zoom, pinch, the zoom buttons and the minimap. */
export function bindViewportEvents(ctx: Ctx): void {
  const { svg, stage, zoomIn, zoomOut, zoomFit, minimap, minimapSvg } = ctx.shell;
  const t = ctx.view;
  svg.addEventListener("wheel", () => cancelFly(ctx), true);
  svg.addEventListener("pointerdown", () => cancelFly(ctx), true);

  svg.addEventListener(
    "wheel",
    (e) => {
      e.preventDefault();
      const r = svg.getBoundingClientRect();
      const d = e.deltaMode === 1 ? e.deltaY * 16 : e.deltaY;
      if (d < 0 && ctx.focusProgress > 0.95) return; /* a card that fills the window has nothing further to zoom into */
      zoomAt(ctx, e.clientX - r.left, e.clientY - r.top, Math.exp(-d * (e.ctrlKey ? 0.01 : 0.0016)));
      settleSoon(ctx);
    },
    { passive: false },
  );

  svg.addEventListener("pointerdown", (e) => {
    ctx.pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (ctx.pointers.size === 1) {
      const nd = closest(e.target, "[data-id]");
      const eh = closest(e.target, "[data-ei]");
      const edgeIndex = eh?.getAttribute("data-ei");
      ctx.drag = {
        x: e.clientX,
        y: e.clientY,
        tx: t.x,
        ty: t.y,
        moved: false,
        node: nd ? nd.getAttribute("data-id") : null,
        edge: edgeIndex === null || edgeIndex === undefined ? null : Number(edgeIndex),
        id: e.pointerId,
      };
    } else if (ctx.pointers.size === 2) {
      const p = Array.from(ctx.pointers.values());
      const [a, b] = p;
      if (a === undefined || b === undefined) throw new Error("Pinch needs two pointers");
      ctx.pinch = { d: Math.hypot(a.x - b.x, a.y - b.y) };
      if (ctx.drag) ctx.drag.moved = true;
    }
  });

  svg.addEventListener("pointermove", (e) => {
    if (!ctx.pointers.has(e.pointerId)) return;
    ctx.pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (ctx.pointers.size === 2 && ctx.pinch) {
      const [a, b] = Array.from(ctx.pointers.values());
      if (a === undefined || b === undefined) throw new Error("Pinch needs two pointers");
      const d = Math.hypot(a.x - b.x, a.y - b.y);
      const r = svg.getBoundingClientRect();
      zoomAt(ctx, (a.x + b.x) / 2 - r.left, (a.y + b.y) / 2 - r.top, d / ctx.pinch.d);
      settleSoon(ctx);
      ctx.pinch.d = d;
      return;
    }
    const drag = ctx.drag;
    if (drag && ctx.pointers.size === 1) {
      const dx = e.clientX - drag.x;
      const dy = e.clientY - drag.y;
      if (!drag.moved && Math.hypot(dx, dy) > 5) {
        drag.moved = true;
        svg.setPointerCapture(e.pointerId);
        svg.classList.add(states.panning);
      }
      if (drag.moved && ctx.focusProgress < 0.95) {
        t.x = drag.tx + dx;
        t.y = drag.ty + dy;
        apply(ctx);
      }
    }
  });

  const endPointer = (e: PointerEvent): void => {
    if (!ctx.pointers.has(e.pointerId)) return;
    ctx.pointers.delete(e.pointerId);
    if (ctx.pointers.size < 2) ctx.pinch = null;
    const drag = ctx.drag;
    if (drag && drag.id === e.pointerId) {
      if (!drag.moved && e.type === "pointerup") {
        if (drag.node) select(ctx, drag.node);
        else if (drag.edge !== null) selectEdge(ctx, drag.edge);
        else if (ctx.selected || ctx.selectedEdge) {
          ctx.selectedEdge = null;
          if (ctx.selected) select(ctx, null);
          else render(ctx);
        }
      }
      ctx.drag = null;
      svg.classList.remove(states.panning);
    }
    settleSoon(ctx);
  };
  svg.addEventListener("pointerup", endPointer);
  svg.addEventListener("pointercancel", endPointer);

  zoomIn.onclick = () => {
    const r = stage.getBoundingClientRect();
    zoomAt(ctx, r.width / 2, r.height / 2, 1.35);
    settleSoon(ctx);
  };
  zoomOut.onclick = () => {
    const r = stage.getBoundingClientRect();
    zoomAt(ctx, r.width / 2, r.height / 2, 1 / 1.35);
    settleSoon(ctx);
  };
  zoomFit.onclick = () => fit(ctx);

  const miniMove = (e: PointerEvent): void => {
    const r = minimapSvg.getBoundingClientRect();
    const wx = ((e.clientX - r.left) / r.width) * ctx.width;
    const wy = ((e.clientY - r.top) / r.height) * ctx.height;
    const s = stage.getBoundingClientRect();
    t.x = s.width / 2 - wx * t.k;
    t.y = s.height / 2 - wy * t.k;
    apply(ctx);
  };
  minimap.addEventListener("pointerdown", (e) => {
    e.preventDefault();
    minimap.setPointerCapture(e.pointerId);
    miniMove(e);
    ctx.minimapDragging = true;
  });
  minimap.addEventListener("pointermove", (e) => {
    if (ctx.minimapDragging) miniMove(e);
  });
  minimap.addEventListener("pointerup", () => {
    ctx.minimapDragging = false;
  });
  minimap.addEventListener("pointercancel", () => {
    ctx.minimapDragging = false;
  });
}

/** Filtering dims whole cards, so it first returns from a focused card to the whole map. */
export function leaveFocus(ctx: Ctx): void {
  if (!ctx.selected && ctx.focusProgress < 0.3) return;
  if (ctx.selected) select(ctx, null);
  const r = ctx.shell.stage.getBoundingClientRect();
  const top = 64;
  const k = Math.min(r.width / ctx.width, (r.height - top) / ctx.height);
  const ty = top + (r.height - top - ctx.height * k) / 2;
  flyTo(ctx, ctx.width / 2, (r.height / 2 - ty) / k, k, 600);
}
