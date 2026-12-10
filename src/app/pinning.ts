import { NODEW } from "../layout/constants.ts";
import * as graphStyles from "../styles/graph.css.ts";
import * as hudStyles from "../styles/hud.css.ts";
import { htmlElement, svgElement } from "./dom.ts";
import { edgeKey, isEmpty, parseFragment, serialiseFragment, toggled } from "./pins.ts";
import type { KnownIds, Pins } from "./pins.ts";
import { syncCardPins } from "./cardpin.ts";
import { render, select, selectEdge } from "./selection.ts";
import type { Ctx, EdgeView, NodeView } from "./types.ts";

/** Where the pin marker sits on a pinned card, measured from the card's top right corner. */
const MARK_INSET = 16;
const MARK_RADIUS = 9;

/** However far the view is zoomed in, the marker's disc is never larger than this on screen, in pixels. */
const MARK_MAX_SCREEN_RADIUS = 12;

/** The outline of the pin drawn inside the marker's disc, centred on the disc. */
export const PIN_OUTLINE = "M-2.6 -4.5h5.2l-.7 3 1.8 1.7v.8h-3.6v3.4l-.5.9-.5-.9v-3.4h-3.6v-.8l1.8-1.7z";

/** What a card's accessible name ends with while the card is pinned, so a screen reader says so. */
const PINNED_NAME_SUFFIX = ", pinned";

/** The key that names an edge in the pin set. */
export function keyOfEdge(e: EdgeView): string {
  return edgeKey(e.edge.from, e.edge.to);
}

/** The pinned cards and edges. */
export function pinsOf(ctx: Ctx): Pins {
  return { nodes: ctx.pinnedNodes, edges: ctx.pinnedEdges };
}

function knownIds(ctx: Ctx): KnownIds {
  return { nodes: ctx.graph.nodes.map((n) => n.id), edges: ctx.edges.map(keyOfEdge) };
}

function sameMembers(a: ReadonlySet<string>, b: ReadonlySet<string>): boolean {
  return a.size === b.size && [...a].every((key) => b.has(key));
}

function labelOf(ctx: Ctx, id: string): string {
  const n = ctx.nodeById.get(id);
  if (n === undefined) throw new Error(`Unknown card ${id}`);

  return n.label;
}

/** Says `message` to assistive technology through the page's polite live region. */
function announce(ctx: Ctx, message: string): void {
  ctx.shell.announcer.textContent = message;
}

/** Sizes and places a card's pin marker for the zoom: its corner inset and its disc keep a screen size once zoomed in far enough. */
export function placePinMark(n: NodeView, zoom: number): void {
  if (n.pinMark === undefined) return;
  const scale = Math.min(1, MARK_MAX_SCREEN_RADIUS / (MARK_RADIUS * zoom));
  n.pinMark.setAttribute("transform", `translate(${String(NODEW - MARK_INSET * scale)},${String(MARK_INSET * scale)}) scale(${String(scale)})`);
}

/** Draws or removes the pin marker in a card's top corner, and adds or removes "pinned" in the card's accessible name. */
export function setPinMark(ctx: Ctx, n: NodeView, pinned: boolean): void {
  const name = n.el.getAttribute("aria-label");
  if (name === null) throw new Error(`Card ${n.id} has no accessible name`);
  if (pinned && !name.endsWith(PINNED_NAME_SUFFIX)) n.el.setAttribute("aria-label", `${name}${PINNED_NAME_SUFFIX}`);
  else if (!pinned && name.endsWith(PINNED_NAME_SUFFIX)) n.el.setAttribute("aria-label", name.slice(0, -PINNED_NAME_SUFFIX.length));
  if (pinned && n.pinMark === undefined) {
    const mark = svgElement("g", {}, n.el);
    mark.setAttribute("class", graphStyles.nodePin);
    svgElement("circle", { r: MARK_RADIUS }, mark).setAttribute("class", graphStyles.nodePinDisc);
    svgElement("path", { d: PIN_OUTLINE }, mark).setAttribute("class", graphStyles.nodePinGlyph);
    n.pinMark = mark;
    placePinMark(n, ctx.view.k);
  } else if (!pinned && n.pinMark !== undefined) {
    n.pinMark.remove();
    n.pinMark = undefined;
  }
  syncCardPins(n, pinned);
}

/**
 * Writes the selected card and the pins to the address. With nothing pinned a selected card is still written the
 * way it always was, as a bare id that adds a history entry; with pins the address is replaced in place, so pinning
 * leaves no trail of history entries.
 */
export function syncHash(ctx: Ctx): void {
  const state = { selected: ctx.selected, pins: pinsOf(ctx) };
  const fragment = serialiseFragment(state, knownIds(ctx));
  const current = location.hash.slice(1);
  if (current === fragment) return;
  if (isEmpty(state.pins) && state.selected !== null) {
    location.hash = fragment;

    return;
  }
  history.replaceState(null, "", fragment === "" ? location.pathname + location.search : `${location.pathname}${location.search}#${fragment}`);
}

/** Reads the address and makes the pins and the selected card match it. */
export function applyFragment(ctx: Ctx): void {
  const state = parseFragment(location.hash, knownIds(ctx));
  const changed = !sameMembers(state.pins.nodes, ctx.pinnedNodes) || !sameMembers(state.pins.edges, ctx.pinnedEdges);
  if (changed) {
    ctx.pinnedNodes = state.pins.nodes;
    ctx.pinnedEdges = state.pins.edges;
    renderPinList(ctx);
  }
  if (state.selected !== null && state.selected !== ctx.selected) select(ctx, state.selected);
  else if (changed) render(ctx);
}

function afterChange(ctx: Ctx): void {
  renderPinList(ctx);
  render(ctx);
  syncHash(ctx);
}

export function togglePinNode(ctx: Ctx, id: string): void {
  if (!ctx.nodeById.has(id)) return;
  ctx.pinnedNodes = toggled(ctx.pinnedNodes, id);
  afterChange(ctx);
  announce(ctx, `${ctx.pinnedNodes.has(id) ? "Pinned" : "Unpinned"} ${labelOf(ctx, id)}`);
}

export function togglePinEdge(ctx: Ctx, e: EdgeView): void {
  ctx.pinnedEdges = toggled(ctx.pinnedEdges, keyOfEdge(e));
  afterChange(ctx);
  announce(ctx, `${ctx.pinnedEdges.has(keyOfEdge(e)) ? "Pinned" : "Unpinned"} the edge from ${labelOf(ctx, e.edge.from)} to ${labelOf(ctx, e.edge.to)}`);
}

/** The card or edge the Pin button acts on: the selected card, else the selected edge. */
export function pinTarget(ctx: Ctx): { readonly node: string } | { readonly edge: EdgeView } | null {
  if (ctx.selected !== null) return { node: ctx.selected };
  if (ctx.selectedEdge !== null) return { edge: ctx.selectedEdge };

  return null;
}

/** Pins the Pin button's target, or unpins it when it is already pinned. */
export function togglePinTarget(ctx: Ctx): void {
  const target = pinTarget(ctx);
  if (target === null) return;
  if ("node" in target) togglePinNode(ctx, target.node);
  else togglePinEdge(ctx, target.edge);
}

export function clearPins(ctx: Ctx): void {
  const count = ctx.pinnedNodes.size + ctx.pinnedEdges.size;
  ctx.pinnedNodes = new Set();
  ctx.pinnedEdges = new Set();
  afterChange(ctx);
  if (count > 0) announce(ctx, "Cleared all pins");
}

/** Brings the Pin button's pressed state and availability in line with the selection. Its name stays "Pin": the pressed state says which way it toggles. */
export function updatePinButton(ctx: Ctx): void {
  const target = pinTarget(ctx);
  const pinned = target !== null && ("node" in target ? ctx.pinnedNodes.has(target.node) : ctx.pinnedEdges.has(keyOfEdge(target.edge)));
  const { pinButton } = ctx.shell;
  pinButton.disabled = target === null;
  pinButton.setAttribute("aria-pressed", String(pinned));
}

function pinChip(ctx: Ctx, text: string, open: () => void, remove: () => void): HTMLSpanElement {
  const name = htmlElement("button", { attributes: { type: "button" }, children: [text] });
  name.classList.add(hudStyles.pinChipName);
  name.onclick = open;
  const cross = htmlElement("button", { attributes: { type: "button", "aria-label": `Unpin ${text}` }, children: ["×"] });
  cross.classList.add(hudStyles.pinChipRemove);
  cross.onclick = remove;
  const chip = htmlElement("span", { children: [name, cross] });
  chip.classList.add(hudStyles.pinChip);

  return chip;
}

/** Rebuilds the panel's list of pinned cards and edges, and hides the section when nothing is pinned. */
export function renderPinList(ctx: Ctx): void {
  const { pinned, pinnedList } = ctx.shell;
  pinned.hidden = ctx.pinnedNodes.size === 0 && ctx.pinnedEdges.size === 0;
  const chips: HTMLSpanElement[] = [];
  for (const n of ctx.nodes) {
    if (ctx.pinnedNodes.has(n.id)) chips.push(pinChip(ctx, n.label, () => { select(ctx, n.id); }, () => { togglePinNode(ctx, n.id); }));
  }
  for (const [i, e] of ctx.edges.entries()) {
    if (!ctx.pinnedEdges.has(keyOfEdge(e))) continue;
    const from = ctx.nodeById.get(e.edge.from);
    const to = ctx.nodeById.get(e.edge.to);
    if (from === undefined || to === undefined) throw new Error(`Edge ${keyOfEdge(e)} names an unknown card`);
    chips.push(pinChip(ctx, `${from.label} → ${to.label}`, () => { selectEdge(ctx, i); }, () => { togglePinEdge(ctx, e); }));
  }
  pinnedList.replaceChildren(...chips);
}

/** Wires the Pin button, the Clear pins button, the `p` key and the address. */
export function bindPins(ctx: Ctx): void {
  ctx.shell.pinButton.onclick = () => { togglePinTarget(ctx); };
  ctx.shell.clearPins.onclick = () => { clearPins(ctx); };
  document.addEventListener("keydown", (e) => {
    if (e.key !== "p" || e.ctrlKey || e.metaKey || e.altKey) return;
    const target = e.target instanceof Element ? e.target : null;
    if (target !== null && target.closest("input, textarea, select, [contenteditable]") !== null) return;
    const card = target?.closest("[data-id], [data-pin-id]");
    const id = card?.getAttribute("data-id") ?? card?.getAttribute("data-pin-id");
    if (id !== null && id !== undefined && id !== "") togglePinNode(ctx, id);
    else togglePinTarget(ctx);
  });
  window.addEventListener("hashchange", () => { applyFragment(ctx); });
}
