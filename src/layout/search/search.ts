import type { Graph } from "../../graph/index.ts";
import { Router } from "../router.ts";
import type { StoredLayout } from "../types.ts";
import { polishAnchors, repairAnchors } from "./anchors.ts";
import { resolveSearchOptions } from "./options.ts";
import type { SearchOptions } from "./options.ts";
import { initialRows } from "./rows.ts";
import { SlotSearch } from "./slots.ts";
import type { SearchNode } from "./slots.ts";

/**
 * Searches for a layout of the graph: rows, then slots within rows, then lanes and anchors for the edges. The result
 * is what the page ships as its stored layout, so running this again reproduces it for the same options.
 */
export function searchLayout(graph: Graph, options: SearchOptions = {}): StoredLayout {
  const resolved = resolveSearchOptions(options);
  const rows = initialRows(graph, resolved);
  const nodes: SearchNode[] = graph.nodes.map((node) => {
    const col = rows.get(node.id);
    if (col === undefined) throw new Error(`no row for ${node.id}`);

    return { node, col, s: 0, x: 0, y: 0, yc: 0, bc: 0, inc: [] };
  });
  const metrics = new SlotSearch(graph, nodes, resolved).run();

  const router = new Router(graph, nodes);
  router.assignLanes(undefined);
  router.assignPorts(undefined);
  router.layoutRoutes();
  polishAnchors(router);
  repairAnchors(router);
  router.optimiseTracks();

  const slots: Record<string, number> = {};
  const rowOf: Record<string, number> = {};
  for (const n of nodes) {
    slots[n.node.id] = n.s;
    rowOf[n.node.id] = n.col;
  }
  const lanes: Record<string, readonly [number, number]> = {};
  const ports: Record<string, readonly [number, number]> = {};
  for (const r of router.routes) {
    const key = `${r.e.from}>${r.e.to}`;
    ports[key] = [r.px1, r.px2];
    if (r.lane !== undefined) lanes[key] = [r.lane.g, r.lane.k];
  }

  return { sig: graph.signature, slots, rows: rowOf, lanes, ports, metrics: { ...metrics } };
}

