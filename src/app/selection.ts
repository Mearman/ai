import { categories } from "../data/categories.ts";
import { NODEH, NODEW } from "../layout/constants.ts";
import * as graphStyles from "../styles/graph.css.ts";
import * as states from "../styles/states.css.ts";
import { setVar } from "./cards.ts";
import { setArea } from "./hud.ts";
import { updateEdgeLabels } from "./labels.ts";
import { tlLines } from "./timeline.ts";
import type { Ctx, EdgeView, NodeView } from "./types.ts";
import { flyTo, KMAX, KMIN, updateLabels } from "./viewport.ts";

/** Whether a card passes the area filter and the search. */
export function matches(ctx: Ctx, n: NodeView): boolean {
  const cf = ctx.area ?? ctx.hoveredArea;
  if (cf && n.area !== cf) return false;
  if (ctx.query && !matchesQuery(ctx.query, n)) return false;
  return true;
}

function matchesQuery(query: string, n: NodeView): boolean {
  return n.label.toLowerCase().indexOf(query) >= 0 || n.id.indexOf(query) >= 0 || n.node.description.toLowerCase().indexOf(query) >= 0;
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
  const A = f ? ctx.graph.ancestors(f) : null;
  const D = f ? ctx.graph.descendants(f) : null;
  const filtering = Boolean(ctx.query || ctx.area || ctx.hoveredArea);
  for (const n of ctx.nodes) {
    const c: string[] = [];
    let dim = false;
    if (fe) {
      if (n.id === fe.edge.from) c.push(states.pre);
      else if (n.id === fe.edge.to) c.push(states.post);
      else dim = true;
    } else if (f && A && D) {
      if (n.id === f) {
        if (n.id === ctx.selected) c.push(states.sel);
      } else if (A.has(n.id)) c.push(states.pre);
      else if (D.has(n.id)) c.push(states.post);
      else dim = true;
    }
    if (filtering && !matches(ctx, n)) dim = true;
    if (dim) c.push(states.dim);
    n.el.setAttribute("class", nodeClasses(...c));
    n.overviewLabel.setAttribute("opacity", String(dim ? 0.25 : 1));
    n.minimapRect.setAttribute("opacity", String(dim ? 0.15 : 1));
  }
  tlLines(ctx, f, A, D, fe);
  for (const e of ctx.edges) {
    const c: string[] = [];
    if (fe) {
      c.push(e === fe ? states.hl : states.dim);
      if (e === fe) ctx.shell.edges.appendChild(e.el);
    } else if (f && A && D) {
      const inA = (e.edge.to === f || A.has(e.edge.to)) && (e.edge.from === f || A.has(e.edge.from));
      const inD = (e.edge.from === f || D.has(e.edge.from)) && (e.edge.to === f || D.has(e.edge.to));
      c.push(inA ? states.pre : inD ? states.post : states.dim);
    } else if (filtering && !(matches(ctx, nodeOf(ctx, e.edge.from)) && matches(ctx, nodeOf(ctx, e.edge.to)))) c.push(states.faint);
    e.el.setAttribute("class", [graphStyles.edge, ...c].join(" "));
  }
  syncHits(ctx);
  setEnds(ctx, fe);
}

function nodeOf(ctx: Ctx, id: string): NodeView {
  const n = ctx.nodeById.get(id);
  if (!n) throw new Error(`Unknown concept ${id}`);
  return n;
}

/** Gives every edge's hit path the route it is drawn with. */
export function syncHits(ctx: Ctx): void {
  ctx.shell.edgeHits.style.display = ctx.morphing ? "none" : "";
  for (const e of ctx.edges) {
    const d = ctx.mode === "time" ? e.timelinePath : e.el.getAttribute("d");
    if (d) {
      e.hit.setAttribute("d", d);
      e.hit.style.display = "";
    } else e.hit.style.display = "none";
  }
}

/** The two cards of the focused edge are always named, however far out the view is or however small their own text has become. */
export function placeEndChips(ctx: Ctx): void {
  const r = ctx.shell.stage.getBoundingClientRect();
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
    if (k >= 0.6 && sx + NODEW * k > 0 && sx < r.width && sy + NODEH * k > 0 && sy < r.height) {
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
    let y = (w === "from" && from.y <= to.y) || (w === "to" && to.y < from.y) ? ty - 32 : by + 6;
    const x = Math.max(6, Math.min(r.width - ww - 6, cx - ww / 2));
    y = Math.max(70, Math.min(r.height - 60, y));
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
  if (ctx.selected) select(ctx, null);
  ctx.selectedEdge = ctx.selectedEdge === e ? null : e;
  ctx.hoveredEdge = null;
  render(ctx);
  if (ctx.selectedEdge) {
    /* bring both cards of the edge into view, clear of the controls */
    const A = nodeOf(ctx, e.edge.from);
    const B = nodeOf(ctx, e.edge.to);
    const r = ctx.shell.stage.getBoundingClientRect();
    const top = 72;
    const pad = 70;
    const x0 = Math.min(A.x, B.x);
    const x1 = Math.max(A.x, B.x) + NODEW;
    const y0 = Math.min(A.y, B.y);
    const y1 = Math.max(A.y, B.y) + NODEH;
    const k2 = Math.max(KMIN, Math.min(0.9, (r.width - 2 * pad) / (x1 - x0), (r.height - top - pad) / (y1 - y0)));
    flyTo(ctx, (x0 + x1) / 2, (y0 + y1) / 2 - top / 2 / k2, k2, 700);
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
    const r = ctx.shell.stage.getBoundingClientRect();
    const n = nodeOf(ctx, id);
    const k = Math.min(KMAX, Math.min(r.width / NODEW, (r.height * 0.96) / NODEH));
    flyTo(ctx, n.x + NODEW / 2, n.y + NODEH / 2, k, 700);
  }
  if (id !== null) {
    if (location.hash.slice(1) !== id) location.hash = id;
  } else if (location.hash) history.replaceState(null, "", location.pathname + location.search);
}

/** Wires hover, keyboard selection and the hash. */
export function bindSelectionEvents(ctx: Ctx): void {
  const { nodes, svg } = ctx.shell;
  nodes.addEventListener("pointerover", (e) => {
    if (e.pointerType !== "mouse") return;
    const nd = e.target instanceof Element ? e.target.closest("[data-id]") : null;
    const id = nd ? nd.getAttribute("data-id") : null;
    if (id !== ctx.hovered) {
      ctx.hovered = id;
      render(ctx);
    }
  });
  nodes.addEventListener("pointerleave", () => {
    if (ctx.hovered) {
      ctx.hovered = null;
      render(ctx);
    }
  });
  nodes.addEventListener("keydown", (e) => {
    if (e.key === "Enter" || e.key === " ") {
      const nd = e.target instanceof Element ? e.target.closest("[data-id]") : null;
      const id = nd?.getAttribute("data-id");
      if (nd && id) {
        e.preventDefault();
        select(ctx, id);
      }
    }
  });
  svg.addEventListener("pointerover", (e) => {
    if (e.pointerType !== "mouse" || (ctx.drag && ctx.drag.moved)) return;
    const h = e.target instanceof Element ? e.target.closest("[data-ei]") : null;
    const index = h?.getAttribute("data-ei");
    const ne = index === null || index === undefined ? null : (ctx.edges[Number(index)] ?? null);
    if (ne !== ctx.hoveredEdge) {
      ctx.hoveredEdge = ne;
      render(ctx);
    }
  });
  window.addEventListener("hashchange", () => {
    const id = location.hash.slice(1);
    if (ctx.nodeById.has(id) && id !== ctx.selected) select(ctx, id);
  });
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && (ctx.selected || ctx.selectedEdge) && document.activeElement !== ctx.shell.search) {
      if (ctx.selected) select(ctx, null);
      else {
        ctx.selectedEdge = null;
        render(ctx);
      }
    }
  });
}
