import type { Graph } from "../graph/index.ts";
import { at } from "./at.ts";
import { Router } from "./router.ts";
import { storedLayout } from "./stored.ts";
import type { EdgeRoute, Layout, NodePlacement, Placed, StoredLayout } from "./types.ts";

function stored(table: Readonly<Record<string, number>>, key: string, what: string): number {
  const value = table[key];
  if (value === undefined) throw new Error(`stored layout has no ${what} for ${key}`);

  return value;
}

/**
 * Lays out the graph from a stored search result: its rows, slots, lanes and anchors fix where every card and edge
 * goes, and routing turns them into geometry. Throws when the stored layout was computed for another graph.
 */
export function computeLayout(graph: Graph, layout: StoredLayout = storedLayout): Layout {
  if (layout.sig !== graph.signature) {
    throw new Error("the stored layout was computed for a different graph: run `pnpm precompute-layout`");
  }
  const placed: Placed[] = graph.nodes.map((node) => ({
    node,
    col: stored(layout.rows, node.id, "row"),
    s: stored(layout.slots, node.id, "slot"),
    x: 0,
    y: 0,
  }));
  const usedCols = Array.from(new Set(placed.map((p) => p.col))).sort((a, b) => a - b);
  for (const p of placed) p.col = usedCols.indexOf(p.col);

  const router = new Router(graph, placed);
  router.assignLanes(layout);
  router.assignPorts(layout);
  router.layoutRoutes();
  router.optimiseTracks();
  const paths = router.routedPaths();

  const nodes: NodePlacement[] = placed.map((p) => ({ node: p.node, row: p.col, slot: p.s, x: p.x, y: p.y }));
  const byId = new Map(nodes.map((n) => [n.node.id, n]));
  const edges: EdgeRoute[] = router.routes.map((r, i) => ({
    edge: r.e,
    d: at(paths.d, i),
    dPlain: at(paths.dPlain, i),
    points: r.pts,
    sourceAnchor: r.px1,
    targetAnchor: r.px2,
    lane: r.lane === undefined ? undefined : { ...r.lane },
  }));

  return {
    nodes,
    edges,
    placement(id) {
      const found = byId.get(id);
      if (found === undefined) throw new Error(`no placement for ${id}`);

      return found;
    },
    width: router.width,
    height: router.height,
    rowY: router.rowY,
    channelHeight: router.chH,
    stats: paths.stats,
  };
}
