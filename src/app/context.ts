import { buildGraph } from "../graph/graph.ts";
import { computeLayout } from "../layout/layout.ts";
import { NODEH, NODEW } from "../layout/constants.ts";
import * as graphStyles from "../styles/graph.css.ts";
import * as hudStyles from "../styles/hud.css.ts";
import { createNodeView } from "./cards.ts";
import type { OverviewText } from "./cards.ts";
import { htmlElement, svgElement } from "./dom.ts";
import { buildShell } from "./shell.ts";
import { buildTimeline } from "./timeline.ts";
import type { Ctx, EdgeView, NodeView } from "./types.ts";

function wrapLabel(label: string, max: number): string[] {
  const words = label.split(" ");
  const lines: string[] = [];
  let cur = "";
  for (const w of words) {
    if ((cur ? `${cur} ${w}` : w).length <= max) cur = cur ? `${cur} ${w}` : w;
    else {
      if (cur) lines.push(cur);
      cur = w;
    }
  }
  if (cur) lines.push(cur);

  return lines;
}

/** The width and height of the card's text area, in the card's own units. */
const TITLE_AREA_WIDTH = 160;
const TITLE_AREA_HEIGHT = 88;

/** The width of a character as a fraction of the font size, and the height of a line as a multiple of it. */
const TITLE_CHAR_ASPECT = 0.6;
const TITLE_LINE_HEIGHT = 1.12;

/** The longest line a title is wrapped to, in characters. */
const TITLE_WRAP_MAX = 22;

/** How much larger a wrap's font size must be to replace the best one found so far, and how far below the shared size a wrap may fall. */
const TITLE_FONT_TOLERANCE = 0.01;

function fitFor(label: string, m: number): { f: number; lines: string[] } {
  const lines = wrapLabel(label, m);
  const wid = Math.max(...lines.map((l) => l.length));

  return { f: Math.min(TITLE_AREA_WIDTH / (wid * TITLE_CHAR_ASPECT), TITLE_AREA_HEIGHT / (lines.length * TITLE_LINE_HEIGHT)), lines };
}

/**
 * Each title is drawn inside its own card, scaled with the card. The wrap and font size are chosen so every title uses
 * the same font size and still fits inside the card (160 x 88 units).
 */
function overviewText(labels: ReadonlyMap<string, string>): OverviewText {
  /* one font size for every title: the largest that lets the hardest title fit its card */
  let OF = 34;
  for (const label of labels.values()) {
    let best: { f: number; lines: string[] } | null = null;
    for (let m = 5; m <= TITLE_WRAP_MAX; m++) {
      const r = fitFor(label, m);
      if (!best || r.f > best.f + TITLE_FONT_TOLERANCE) best = r;
    }
    if (best === null) throw new Error("No wrap fits the title");
    OF = Math.min(OF, best.f);
  }
  const lines = new Map<string, readonly string[]>();
  for (const [id, label] of labels) {
    let pick: { f: number; lines: string[] } | null = null;
    for (let m = 5; m <= TITLE_WRAP_MAX && !pick; m++) {
      const r = fitFor(label, m);
      if (r.f >= OF - TITLE_FONT_TOLERANCE) pick = r;
    }
    if (pick === null) throw new Error(`No wrap fits the title of ${id}`);
    lines.set(id, pick.lines);
  }

  return { fontSize: OF, lines };
}

/** Builds the page inside `root` and returns its state. */
export function createCtx(root: HTMLElement): Ctx {
  const graph = buildGraph();
  const layout = computeLayout(graph);
  const shell = buildShell(root);
  const { svg, overlay } = shell;

  const labelOf = (id: string): string => graph.node(id).label;
  const edges: EdgeView[] = layout.edges.map((route, i) => {
    const el = svgElement("path", { d: route.d }, shell.edges);
    el.setAttribute("class", graphStyles.edge);
    const hit = svgElement("path", { "data-ei": i }, shell.edgeHits);
    hit.setAttribute("class", graphStyles.edgeHit);
    const title = svgElement("title", {}, hit);
    title.textContent = `${labelOf(route.edge.from)} → ${labelOf(route.edge.to)}`;

    return { edge: route.edge, route, el, hit, timelinePoints: null, timelineAnchors: null, timelinePath: null };
  });
  const defs = svgElement("defs", {}, svg);
  const clip = svgElement("clipPath", { id: "cardclip" }, defs);
  const cardClipRect = svgElement("rect", { width: NODEW, height: NODEH, rx: 9 }, clip);

  const overviewLabels = svgElement("g", { id: "olabels", display: "none" }, overlay);
  const overview = overviewText(new Map(graph.nodes.map((n) => [n.id, n.label])));
  shell.minimapSvg.setAttribute("viewBox", `0 0 ${String(layout.width)} ${String(layout.height)}`);
  const nodes: NodeView[] = graph.nodes.map((node) => {
    const p = layout.placement(node.id);

    return createNodeView({ shell, overviewGroup: overviewLabels, overview, node, x: p.x, y: p.y });
  });
  const minimapViewport = svgElement("rect", {}, shell.minimapSvg);
  minimapViewport.setAttribute("class", hudStyles.minimapViewport);

  const endChip = (): HTMLDivElement => {
    const d = htmlElement("div", { children: [htmlElement("i"), htmlElement("span")] });
    d.className = graphStyles.endChip;
    const dot = d.firstChild;
    if (!(dot instanceof HTMLElement)) throw new Error("End chip has no dot");
    dot.className = graphStyles.endChipDot;
    shell.endChips.appendChild(d);

    return d;
  };
  const ctx: Ctx = {
    graph,
    layout,
    shell,
    nodes,
    nodeById: new Map(nodes.map((n) => [n.id, n])),
    edges,
    defs,
    cardClipRect,
    overviewLabels,
    minimapViewport,
    view: { x: 0, y: 0, k: 1 },
    width: layout.width,
    height: layout.height,
    dependencyWidth: layout.width,
    dependencyHeight: layout.height,
    timelineWidth: 0,
    timelineHeight: 0,
    mode: "deps",
    morphing: false,
    lod: -1,
    plainEdges: null,
    cornerRadius: -1,
    focusProgress: 0,
    focusNode: null,
    lastFocus: null,
    selected: null,
    pinnedNodes: new Set(),
    pinnedEdges: new Set(),
    hovered: null,
    selectedEdge: null,
    hoveredEdge: null,
    query: "",
    area: null,
    hoveredArea: null,
    flight: 0,
    settleTimer: 0,
    pointers: new Map(),
    drag: null,
    pinch: null,
    minimapDragging: false,
    minimapChoice: null,
    minimapFocused: false,
    minimapCollapsed: false,
    chips: new Map(),
    chipFrame: 0,
    glideAll: false,
    dock: null,
    labelFocus: null,
    endChipEls: { from: endChip(), to: endChip() },
    focusedEdge: null,
    timelineEdgeEls: new Map(),
    areaButtons: new Map(),
  };
  shell.timeline.style.display = "none";
  buildTimeline(ctx);

  return ctx;
}

