import { bindMinimapToggle } from "./minimap.ts";
import { NODEH, NODEW } from "../layout/constants.ts";
import { detailVisible } from "../visuals/visuals.css.ts";
import * as states from "../styles/states.css.ts";
import { CLOSE_UP_ZOOM, CONTROLS_INSET, LOD_CARDS, LOD_CLOSE_UP, LOD_DETAIL, LOD_OVERVIEW } from "./constants.ts";
import { easeInOutCubic, prefersReducedMotion } from "./motion.ts";
import { buildNearPictures, stickTitles } from "./cards.ts";
import { placeColumns } from "./timeline.ts";
import { placeEndChips, selectEdge, select, syncHits, render } from "./selection.ts";
import { updateEdgeLabels } from "./labels.ts";
import { togglePinEdge, togglePinNode } from "./pinning.ts";
import type { Ctx, NodeView, ViewTransform } from "./types.ts";
import { cachedRect } from "./rect-cache.ts";

export const KMIN = 0.1;
export const KMAX = 14;

/** Below this zoom the cards collapse to flat blocks (the overview), and edges are drawn without their line hops. */
const OVERVIEW_ZOOM = 0.6;

/** When one card fills more than this fraction of the view, its explanation is shown. */
const DETAIL_FILL = 0.6;

/** The corner radius of a card, in the card's units, and the on-screen size, in pixels, it is capped at as you zoom in. */
const CARD_CORNER_RADIUS = 9;
const CORNER_SCREEN_RADIUS = 12;

/** A corner radius that has moved less than this is not applied again, and is written to this many decimals. */
const CORNER_RADIUS_EPSILON = 0.005;
const CORNER_RADIUS_DECIMALS = 3;

/** The opening view: at most this zoom, at most this multiple of the width that fits, and at least this zoom. */
const START_ZOOM_MAX = 0.85;
const START_ZOOM_WIDTH_FILL = 1.6;
const START_ZOOM_MIN = 0.5;

/** How long after the last zoom change the view settles on a card or the whole map, in milliseconds. */
const SETTLE_DELAY_MS = 200;

/** A card that has grown less or more than these fractions of the way to the window is left as it is when the view settles. */
const SETTLE_PROGRESS_MIN = 0.015;
const SETTLE_PROGRESS_MAX = 0.985;

/** From this fraction of the way to the window a settling card carries on to fill it. */
const SETTLE_SELECT_PROGRESS = 0.45;

/** The share of the window a card shrinks to when the view settles back to the map, and how long that flight takes. */
const SETTLE_CARD_FILL = 0.58;
const SETTLE_FLIGHT_MS = 450;

/** A wheel in lines scrolls this many pixels a line. */
const WHEEL_LINE_PIXELS = 16;

/** The wheel delta unit that means lines rather than pixels. */
const WHEEL_DELTA_LINES = 1;

/** The zoom per wheel pixel, with and without the control key (a pinch on a trackpad). */
const WHEEL_ZOOM_PINCH = 0.01;
const WHEEL_ZOOM_SCROLL = 0.0016;

/** A card this far (as a fraction) into filling the window has nothing further to zoom into or drag. */
const FILLED_PROGRESS = 0.95;

/** The pointer must move this many pixels before a press becomes a drag. */
const DRAG_THRESHOLD = 5;

/** The zoom factor of the zoom buttons. */
const ZOOM_BUTTON_STEP = 1.35;

/** A card this far into filling the window is left through the map, not selected, when filtering. */
const LEAVE_FOCUS_PROGRESS = 0.3;

/** How long the flight back to the whole map takes, in milliseconds. */
const LEAVE_FOCUS_FLIGHT_MS = 600;

const LOD_NAMES = ["Overview", "Cards", "Close-up", "Detail"] as const;

/** Shows the overview titles only at the overview level of detail. */
export function updateLabels(ctx: Ctx): void {
  ctx.overviewLabels.setAttribute("display", ctx.lod === LOD_OVERVIEW ? "inline" : "none");
}

/**
 * Level of detail.
 * 0 overview (zoom below 0.6): cards collapse to flat category-coloured blocks, no pictures or titles.
 * 1 cards (zoom from 0.6 to 1.3): picture and title strip; a card's picture is only built once it has been near the viewport.
 * 2 close-up (zoom above 1.3): labels inside the pictures appear.
 * 3 detail (a card fills more than 60% of the view): the card's explanation is shown beside its picture.
 * Edges drop their line hops in the overview, where the 8 px bumps would be under 5 px.
 */
function updateLOD(ctx: Ctx): void {
  const k = ctx.view.k;
  const rr = cachedRect(ctx.shell.stage);
  const fill = Math.max((NODEH * k) / rr.height, (NODEW * k) / rr.width);
  /* detail: one card fills the view and its explanation is shown */
  const lod = k < OVERVIEW_ZOOM ? LOD_OVERVIEW : fill > DETAIL_FILL ? LOD_DETAIL : k > CLOSE_UP_ZOOM ? LOD_CLOSE_UP : LOD_CARDS;
  if (lod !== ctx.lod) {
    ctx.lod = lod;
    ctx.shell.plane.classList.toggle(states.lod0, lod === LOD_OVERVIEW);
    ctx.shell.plane.classList.toggle(detailVisible, lod >= LOD_CLOSE_UP);
    ctx.shell.detailLevel.textContent = LOD_NAMES[lod];
  }
  updateLabels(ctx);
  const wantPlain = k < OVERVIEW_ZOOM;
  if (wantPlain !== ctx.plainEdges) {
    ctx.plainEdges = wantPlain;
    for (const e of ctx.edges) e.el.setAttribute("d", wantPlain ? e.route.dPlain : e.route.d);
    syncHits(ctx);
  }
  if (lod >= LOD_CARDS) buildNearPictures(ctx);
}

/** Applies the view transform to the drawing and everything that follows it. */
export function apply(ctx: Ctx): void {
  const t = ctx.view;
  /* the edge layer is an svg that follows the camera by its own transform; the cards are in the world, which follows it by a CSS transform the browser composites */
  ctx.shell.viewport.setAttribute("transform", `translate(${String(t.x)},${String(t.y)}) scale(${String(t.k)})`);
  ctx.shell.world.style.transform = `translate(${String(t.x)}px,${String(t.y)}px) scale(${String(t.k)})`;
  /* corner radius stays a few pixels on screen however far you zoom, so a sticky title bar is never cut by a huge curve */
  const rx = Math.min(CARD_CORNER_RADIUS, CORNER_SCREEN_RADIUS / t.k);
  if (Math.abs(rx - ctx.cornerRadius) > CORNER_RADIUS_EPSILON) {
    ctx.cornerRadius = rx;
    ctx.cardClipRect.setAttribute("rx", rx.toFixed(CORNER_RADIUS_DECIMALS));
    for (const n of ctx.nodes) n.bodyEl.setAttribute("rx", rx.toFixed(CORNER_RADIUS_DECIMALS));
  }
  updateLOD(ctx);
  placeEndChips(ctx);
  placeColumns(ctx);
  stickTitles(ctx);
  updateEdgeLabels(ctx);
  const r = cachedRect(ctx.shell.stage);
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
  const r = cachedRect(ctx.shell.stage);
  
  const k = Math.min(r.width / ctx.width, (r.height - CONTROLS_INSET) / ctx.height);
  t.k = k;
  t.x = (r.width - ctx.width * k) / 2;
  t.y = CONTROLS_INSET + (r.height - CONTROLS_INSET - ctx.height * k) / 2;
  apply(ctx);
}

export function startView(ctx: Ctx): void {
  const t = ctx.view;
  const r = cachedRect(ctx.shell.stage);
  let k = Math.min(START_ZOOM_MAX, (r.width / ctx.width) * START_ZOOM_WIDTH_FILL);
  k = Math.max(k, START_ZOOM_MIN);
  t.k = k;
  t.x = (r.width - ctx.width * k) / 2;
  t.y = CONTROLS_INSET;
  apply(ctx);
}

/** Where the camera ends a flight: the world point that comes to the centre of the view, and the zoom. */
export interface CameraTarget {
  readonly x: number;
  readonly y: number;
  readonly k: number;
}

/**
 * Smooth camera move: the world point under the view centre travels in a straight line while the zoom
 * changes geometrically, eased in and out; any wheel or drag cancels it.
 */
export function flyTo(ctx: Ctx, { x: wx, y: wy, k }: CameraTarget, msIn: number): void {
  const t = ctx.view;
  const r = cachedRect(ctx.shell.stage);
  const cx = r.width / 2;
  const cy = r.height / 2;
  const w0x = (cx - t.x) / t.k;
  const w0y = (cy - t.y) / t.k;
  const k0 = t.k;
  let t0: number | null = null;
  const id = ++ctx.flight;
  const ms = prefersReducedMotion() ? 0 : msIn;
  if (ms === 0) {
    t.k = k;
    t.x = cx - wx * k;
    t.y = cy - wy * k;
    apply(ctx);

    return;
  }
  const step = (now: number): void => {
    if (id !== ctx.flight) return;
    t0 ??= now;
    const u = Math.min(1, (now - t0) / ms);
    const e = easeInOutCubic(u);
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
 * Puts the camera at a given place at once, cancelling any flight in progress.
 * @param ctx - The running page.
 * @param view - Where the camera is to be.
 */
export function jumpTo(ctx: Ctx, view: Readonly<ViewTransform>): void {
  cancelFly(ctx);
  ctx.view.k = view.k;
  ctx.view.x = view.x;
  ctx.view.y = view.y;
  apply(ctx);
  settleSoon(ctx);
}

/**
 * A card is either a card on the map or the whole window, never something in between: when the zoom comes to rest part-way
 * through the transition, it carries on to whichever end it was nearer to.
 */
export function settleSoon(ctx: Ctx): void {
  window.clearTimeout(ctx.settleTimer);
  ctx.settleTimer = window.setTimeout(() => { settle(ctx); }, SETTLE_DELAY_MS);
}

function settle(ctx: Ctx): void {
  if (ctx.pointers.size > 0 || ctx.drag?.moved === true) {
    settleSoon(ctx);

    return;
  }
  const n: NodeView | null = ctx.focusNode;
  if (n === null || ctx.focusProgress <= SETTLE_PROGRESS_MIN || ctx.focusProgress >= SETTLE_PROGRESS_MAX) return;
  if (ctx.focusProgress >= SETTLE_SELECT_PROGRESS) {
    select(ctx, n.id);

    return;
  }
  const r = cachedRect(ctx.shell.stage);
  flyTo(ctx, { x: n.x + NODEW / 2, y: n.y + NODEH / 2, k: SETTLE_CARD_FILL / Math.max(NODEH / r.height, NODEW / r.width) }, SETTLE_FLIGHT_MS);
}

function closest(target: EventTarget | null, selector: string): Element | null {
  return target instanceof Element ? target.closest(selector) : null;
}

/** Wires pan, zoom, pinch, the zoom buttons and the minimap. */
export function bindViewportEvents(ctx: Ctx): void {
  const { plane, stage, zoomIn, zoomOut, zoomFit, minimap, minimapSvg } = ctx.shell;
  const t = ctx.view;
  plane.addEventListener("wheel", () => { cancelFly(ctx); }, true);
  plane.addEventListener("pointerdown", () => { cancelFly(ctx); }, true);

  plane.addEventListener(
    "wheel",
    (e) => {
      e.preventDefault();
      const r = cachedRect(plane);
      const d = e.deltaMode === WHEEL_DELTA_LINES ? e.deltaY * WHEEL_LINE_PIXELS : e.deltaY;
      if (d < 0 && ctx.focusProgress > FILLED_PROGRESS) return; /* a card that fills the window has nothing further to zoom into */
      zoomAt(ctx, e.clientX - r.left, e.clientY - r.top, Math.exp(-d * (e.ctrlKey ? WHEEL_ZOOM_PINCH : WHEEL_ZOOM_SCROLL)));
      settleSoon(ctx);
    },
    { passive: false },
  );

  plane.addEventListener("pointerdown", (e) => {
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
        node: nd === null ? null : nd.getAttribute("data-id"),
        edge: edgeIndex === null || edgeIndex === undefined ? null : Number(edgeIndex),
        id: e.pointerId,
      };
    } else if (ctx.pointers.size === 2) {
      const p = Array.from(ctx.pointers.values());
      const [a, b] = p;
      if (a === undefined || b === undefined) throw new Error("Pinch needs two pointers");
      ctx.pinch = { d: Math.hypot(a.x - b.x, a.y - b.y) };
      if (ctx.drag !== null) ctx.drag.moved = true;
    }
  });

  plane.addEventListener("pointermove", (e) => {
    if (!ctx.pointers.has(e.pointerId)) return;
    ctx.pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (ctx.pointers.size === 2 && ctx.pinch !== null) {
      const [a, b] = Array.from(ctx.pointers.values());
      if (a === undefined || b === undefined) throw new Error("Pinch needs two pointers");
      const d = Math.hypot(a.x - b.x, a.y - b.y);
      const r = cachedRect(plane);
      zoomAt(ctx, (a.x + b.x) / 2 - r.left, (a.y + b.y) / 2 - r.top, d / ctx.pinch.d);
      settleSoon(ctx);
      ctx.pinch.d = d;

      return;
    }
    const drag = ctx.drag;
    if (drag !== null && ctx.pointers.size === 1) {
      const dx = e.clientX - drag.x;
      const dy = e.clientY - drag.y;
      if (!drag.moved && Math.hypot(dx, dy) > DRAG_THRESHOLD) {
        drag.moved = true;
        plane.setPointerCapture(e.pointerId);
        plane.classList.add(states.panning);
      }
      if (drag.moved && ctx.focusProgress < FILLED_PROGRESS) {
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
    const [remaining] = ctx.pointers.entries();
    if (remaining !== undefined && ctx.pointers.size === 1 && drag?.moved === true) {
      /* a pinch ends with one finger still down: it carries on as a pan from where it is now, measured from the camera as the pinch left it, not from the press that began the gesture */
      const [id, at] = remaining;
      ctx.drag = { x: at.x, y: at.y, tx: t.x, ty: t.y, moved: true, node: null, edge: null, id };
      settleSoon(ctx);

      return;
    }
    if (drag?.id === e.pointerId) {
      if (!drag.moved && e.type === "pointerup") {
        if (drag.node !== null) {
          if (e.shiftKey) togglePinNode(ctx, drag.node);
          else select(ctx, drag.node);
        } else if (drag.edge !== null) {
          const pinnedEdge = ctx.edges[drag.edge];
          if (e.shiftKey && pinnedEdge !== undefined) togglePinEdge(ctx, pinnedEdge);
          else selectEdge(ctx, drag.edge);
        }
        else if (ctx.selected !== null || ctx.selectedEdge !== null) {
          ctx.selectedEdge = null;
          if (ctx.selected !== null) select(ctx, null);
          else render(ctx);
        }
      }
      ctx.drag = null;
      plane.classList.remove(states.panning);
    }
    settleSoon(ctx);
  };
  plane.addEventListener("pointerup", endPointer);
  plane.addEventListener("pointercancel", endPointer);

  zoomIn.onclick = () => {
    const r = cachedRect(stage);
    zoomAt(ctx, r.width / 2, r.height / 2, ZOOM_BUTTON_STEP);
    settleSoon(ctx);
  };
  zoomOut.onclick = () => {
    const r = cachedRect(stage);
    zoomAt(ctx, r.width / 2, r.height / 2, 1 / ZOOM_BUTTON_STEP);
    settleSoon(ctx);
  };
  zoomFit.onclick = () => { fit(ctx); };

  const miniMove = (e: PointerEvent): void => {
    const r = cachedRect(minimapSvg);
    const wx = ((e.clientX - r.left) / r.width) * ctx.width;
    const wy = ((e.clientY - r.top) / r.height) * ctx.height;
    const s = cachedRect(stage);
    t.x = s.width / 2 - wx * t.k;
    t.y = s.height / 2 - wy * t.k;
    apply(ctx);
  };
  bindMinimapToggle(ctx);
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
  if (ctx.selected === null && ctx.focusProgress < LEAVE_FOCUS_PROGRESS) return;
  if (ctx.selected !== null) select(ctx, null);
  const r = cachedRect(ctx.shell.stage);
  
  const k = Math.min(r.width / ctx.width, (r.height - CONTROLS_INSET) / ctx.height);
  const ty = CONTROLS_INSET + (r.height - CONTROLS_INSET - ctx.height * k) / 2;
  flyTo(ctx, { x: ctx.width / 2, y: (r.height / 2 - ty) / k, k }, LEAVE_FOCUS_FLIGHT_MS);
}
