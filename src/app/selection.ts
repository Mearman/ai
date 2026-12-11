import { categories } from "../data/categories.ts";
import { NODEH, NODEW } from "../layout/constants.ts";
import * as graphStyles from "../styles/graph.css.ts";
import * as states from "../styles/states.css.ts";
import { setVar, stickTitles } from "./cards.ts";
import { setArea } from "./hud.ts";
import { updateEdgeLabels } from "./labels.ts";
import { dimCardPin } from "./cardpin.ts";
import { bindPins, keyOfEdge, setPinnedState, syncHash, updatePinButton } from "./pinning.ts";
import { tlLines } from "./timeline.ts";
import type { Ctx, EdgeView, NodeView } from "./types.ts";
import { flyTo, KMAX, KMIN, updateLabels } from "./viewport.ts";
import { cachedRect } from "./rect-cache.ts";

/** How opaque a dimmed card's overview title and minimap block are drawn. */
const DIMMED_TITLE_OPACITY = 0.25;
const DIMMED_MINIMAP_OPACITY = 0.15;

/** From this zoom a card in view has legible text of its own, so its edge needs no extra chip. */
const LEGIBLE_ZOOM = 0.6;

/** An edge chip sits this far above the card it names, or this far below it, and keeps this far from the window's sides. */
const END_CHIP_RISE = 32;
const END_CHIP_DROP = 6;
const END_CHIP_SIDE_MARGIN = 6;

/** An edge chip keeps below this many pixels from the top of the window, which the controls cover, and above this many from the bottom. */
const END_CHIP_TOP_LIMIT = 70;
const END_CHIP_BOTTOM_MARGIN = 60;

/** The most the camera zooms in to bring an edge's two cards into view. */
const EDGE_ZOOM_MAX = 0.9;

/** The share of the window's height a selected card fills. */
const SELECTED_CARD_HEIGHT_FILL = 0.96;

/** How long the camera takes to bring an edge or a selected card into view, in milliseconds. */
const SELECT_FLIGHT_MS = 700;

/** Whether a card passes the area filter and the search. */
export function matches(ctx: Ctx, n: NodeView): boolean {
  const cf = ctx.area ?? ctx.hoveredArea;
  if (cf !== null && n.area !== cf) return false;
  if (ctx.query && !matchesQuery(ctx.query, n)) return false;

  return true;
}

function matchesQuery(query: string, n: NodeView): boolean {
  return n.label.toLowerCase().includes(query) || n.id.includes(query) || n.node.description.toLowerCase().includes(query);
}

function nodeClasses(...names: readonly string[]): string {
  return [graphStyles.node, ...names].join(" ");
}

/** Redraws the state of every card and edge from the selection, hover, search and area filter. */
export function render(ctx: Ctx): void {
  updateLabels(ctx);
  updateEdgeLabels(ctx);
  const fe = ctx.selectedEdge ?? ctx.hoveredEdge;
  const f = fe ? null : (ctx.selected ?? ctx.hovered);
  const A = f === null ? null : ctx.graph.ancestors(f);
  const D = f === null ? null : ctx.graph.descendants(f);
  const filtering = ctx.query !== "" || ctx.area !== null || ctx.hoveredArea !== null;
  for (const n of ctx.nodes) {
    const c: string[] = [];
    let dim = false;
    if (fe) {
      if (n.id === fe.edge.from) c.push(states.pre);
      else if (n.id === fe.edge.to) c.push(states.post);
      else dim = true;
    } else if (f !== null && A !== null && D !== null) {
      if (n.id === f) {
        if (n.id === ctx.selected) c.push(states.sel);
      } else if (A.has(n.id)) c.push(states.pre);
      else if (D.has(n.id)) c.push(states.post);
      else dim = true;
    }
    if (filtering && !matches(ctx, n)) dim = true;
    /* a pinned card is never dimmed, by the selection, the hover, the search or the area filter */
    const pinnedNode = ctx.pinnedNodes.has(n.id);
    if (pinnedNode) {
      dim = false;
      c.push(states.pinned);
    }
    setPinnedState(n, pinnedNode);
    if (dim) c.push(states.dim);
    n.el.setAttribute("class", nodeClasses(...c));
    dimCardPin(n, dim);
    n.overviewLabel.setAttribute("opacity", String(dim ? DIMMED_TITLE_OPACITY : 1));
    n.minimapRect.setAttribute("opacity", String(dim ? DIMMED_MINIMAP_OPACITY : 1));
  }
  tlLines(ctx, { focus: f, ancestors: A, descendants: D, focusedEdge: fe });
  for (const e of ctx.edges) {
    const c: string[] = [];
    if (fe) {
      c.push(e === fe ? states.hl : states.dim);
      if (e === fe) ctx.shell.edges.appendChild(e.el);
    } else if (f !== null && A !== null && D !== null) {
      const inA = (e.edge.to === f || A.has(e.edge.to)) && (e.edge.from === f || A.has(e.edge.from));
      const inD = (e.edge.from === f || D.has(e.edge.from)) && (e.edge.to === f || D.has(e.edge.to));
      c.push(inA ? states.pre : inD ? states.post : states.dim);
    } else if (filtering && !(matches(ctx, nodeOf(ctx, e.edge.from)) && matches(ctx, nodeOf(ctx, e.edge.to)))) c.push(states.faint);
    if (ctx.pinnedEdges.has(keyOfEdge(e))) {
      c.push(states.pinned);
      ctx.shell.edges.appendChild(e.el);
    }
    e.el.setAttribute("class", [graphStyles.edge, ...c].join(" "));
  }
  /* a card newly pinned or unpinned gets or loses its pin on the title bar at once, wherever the zoom */
  stickTitles(ctx);
  syncHits(ctx);
  setEnds(ctx, fe);
  updatePinButton(ctx);
}

function nodeOf(ctx: Ctx, id: string): NodeView {
  const n = ctx.nodeById.get(id);
  if (n === undefined) throw new Error(`Unknown concept ${id}`);

  return n;
}

/** Gives every edge's hit path the route it is drawn with. */
export function syncHits(ctx: Ctx): void {
  ctx.shell.edgeHits.style.display = ctx.morphing ? "none" : "";
  for (const e of ctx.edges) {
    const d = ctx.mode === "time" ? e.timelinePath : e.el.getAttribute("d");
    if (d !== null && d !== "") {
      e.hit.setAttribute("d", d);
      e.hit.style.display = "";
    } else e.hit.style.display = "none";
  }
}

/** The two cards of the focused edge are always named, however far out the view is or however small their own text has become. */
export function placeEndChips(ctx: Ctx): void {
  const r = cachedRect(ctx.shell.stage);
  const fe = ctx.focusedEdge;
  for (const w of ["from", "to"] as const) {
    const d = ctx.endChipEls[w];
    if (!fe || ctx.morphing) {
      d.style.display = "none";
      continue;
    }
    const n = nodeOf(ctx, fe.edge[w]);
    const t = ctx.view;
    const k = t.k;
    const sx = n.x * k + t.x;
    const sy = n.y * k + t.y;
    /* a card that is in view with legible text of its own needs no extra label; only far-away or off-screen cards are named */
    if (k >= LEGIBLE_ZOOM && sx + NODEW * k > 0 && sx < r.width && sy + NODEH * k > 0 && sy < r.height) {
      d.style.display = "none";
      continue;
    }
    d.style.display = "flex";
    const ww = d.offsetWidth;
    const cx = (n.x + NODEW / 2) * k + t.x;
    const ty = n.y * k + t.y;
    const by = (n.y + NODEH) * k + t.y;
    const from = nodeOf(ctx, fe.edge.from);
    const to = nodeOf(ctx, fe.edge.to);
    let y = (w === "from" && from.y <= to.y) || (w === "to" && to.y < from.y) ? ty - END_CHIP_RISE : by + END_CHIP_DROP;
    const x = Math.max(END_CHIP_SIDE_MARGIN, Math.min(r.width - ww - END_CHIP_SIDE_MARGIN, cx - ww / 2));
    y = Math.max(END_CHIP_TOP_LIMIT, Math.min(r.height - END_CHIP_BOTTOM_MARGIN, y));
    d.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px)`;
  }
}

function setEnds(ctx: Ctx, fe: EdgeView | null): void {
  ctx.focusedEdge = fe;
  if (fe) {
    for (const w of ["from", "to"] as const) {
      const n = nodeOf(ctx, fe.edge[w]);
      const d = ctx.endChipEls[w];
      d.className = `${graphStyles.endChip} ${w === "from" ? states.pre : states.post}`;
      setVar(d, graphStyles.accent, categories[n.area].colour);
      const label = d.lastChild;
      if (label === null) throw new Error("End chip has no label");
      label.textContent = n.label;
    }
  }
  placeEndChips(ctx);
}

export function selectEdge(ctx: Ctx, i: number): void {
  const e = ctx.edges[i];
  if (!e) return;
  if (ctx.selected !== null) select(ctx, null);
  ctx.selectedEdge = ctx.selectedEdge === e ? null : e;
  ctx.hoveredEdge = null;
  render(ctx);
  if (ctx.selectedEdge) {
    /* bring both cards of the edge into view, clear of the controls */
    const A = nodeOf(ctx, e.edge.from);
    const B = nodeOf(ctx, e.edge.to);
    const r = cachedRect(ctx.shell.stage);
    const top = 72;
    const pad = 70;
    const x0 = Math.min(A.x, B.x);
    const x1 = Math.max(A.x, B.x) + NODEW;
    const y0 = Math.min(A.y, B.y);
    const y1 = Math.max(A.y, B.y) + NODEH;
    const k2 = Math.max(KMIN, Math.min(EDGE_ZOOM_MAX, (r.width - 2 * pad) / (x1 - x0), (r.height - top - pad) / (y1 - y0)));
    flyTo(ctx, { x: (x0 + x1) / 2, y: (y0 + y1) / 2 - top / 2 / k2, k: k2 }, SELECT_FLIGHT_MS);
  }
}

export function select(ctx: Ctx, idIn: string | null): void {
  const id = idIn !== null && ctx.nodeById.has(idIn) ? idIn : null;
  /* a card outside the active area or search would be dimmed, and a dimmed card cannot be read: showing it lifts the filter */
  if (id !== null) {
    const nn = nodeOf(ctx, id);
    if (ctx.area && nn.area !== ctx.area) setArea(ctx, null);
    if (ctx.query && !matchesQuery(ctx.query, nn)) {
      ctx.query = "";
      ctx.shell.search.value = "";
    }
  }
  ctx.selected = id;
  ctx.selectedEdge = null;
  ctx.hoveredEdge = null;
  render(ctx);
  if (id !== null) {
    /* zoom so the card fills the whole view */
    const r = cachedRect(ctx.shell.stage);
    const n = nodeOf(ctx, id);
    const k = Math.min(KMAX, Math.min(r.width / NODEW, (r.height * SELECTED_CARD_HEIGHT_FILL) / NODEH));
    flyTo(ctx, { x: n.x + NODEW / 2, y: n.y + NODEH / 2, k }, SELECT_FLIGHT_MS);
  }
  syncHash(ctx);
}

/** Wires hover, keyboard selection and the hash. */
export function bindSelectionEvents(ctx: Ctx): void {
  const { nodes, svg } = ctx.shell;
  nodes.addEventListener("pointerover", (e) => {
    if (e.pointerType !== "mouse") return;
    const nd = e.target instanceof Element ? e.target.closest("[data-id], [data-pin-id]") : null;
    const id = nd === null ? null : (nd.getAttribute("data-id") ?? nd.getAttribute("data-pin-id"));
    if (id !== ctx.hovered) {
      ctx.hovered = id;
      render(ctx);
    }
  });
  nodes.addEventListener("pointerleave", () => {
    if (ctx.hovered !== null) {
      ctx.hovered = null;
      render(ctx);
    }
  });
  nodes.addEventListener("keydown", (e) => {
    if (e.key === "Enter" || e.key === " ") {
      const nd = e.target instanceof Element ? e.target.closest("[data-id]") : null;
      const id = nd?.getAttribute("data-id");
      if (nd !== null && id !== undefined && id !== "") {
        e.preventDefault();
        select(ctx, id);
      }
    }
  });
  svg.addEventListener("pointerover", (e) => {
    if (e.pointerType !== "mouse" || ctx.drag?.moved === true) return;
    const h = e.target instanceof Element ? e.target.closest("[data-ei]") : null;
    const index = h?.getAttribute("data-ei");
    const ne = index === null || index === undefined ? null : (ctx.edges[Number(index)] ?? null);
    if (ne !== ctx.hoveredEdge) {
      ctx.hoveredEdge = ne;
      render(ctx);
    }
  });
  bindPins(ctx);
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && (ctx.selected !== null || ctx.selectedEdge !== null) && document.activeElement !== ctx.shell.search) {
      if (ctx.selected !== null) select(ctx, null);
      else {
        ctx.selectedEdge = null;
        render(ctx);
      }
    }
  });
}
