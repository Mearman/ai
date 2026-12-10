import type { Graph } from "../../graph/graph.ts";
import type { ResolvedSearchOptions } from "./options.ts";

/** Passes of the row-shortening sweeps before they stop. */
const MAX_ROW_PASSES = 60;

/**
 * The row of every concept. Starts from the depth-based rows, shortens vertical edges by moving each card to the
 * earliest or latest row its neighbours allow (whichever side has more edges pulling on it), then takes the given row
 * table when it covers every concept. Rows that stay empty are dropped.
 */
export function initialRows(graph: Graph, options: ResolvedSearchOptions): Map<string, number> {
  const col = new Map<string, number>();
  const colOf = (id: string): number => {
    const found = col.get(id);
    if (found === undefined) throw new Error(`no row for ${id}`);

    return found;
  };
  for (const n of graph.order.slice().reverse()) {
    col.set(n.id, n.kids.length > 0 ? Math.min(...n.kids.map(colOf)) - 1 : n.depth);
  }
  const maxCol0 = Math.max(...graph.nodes.map((n) => colOf(n.id)));
  for (let rp = 0; rp < MAX_ROW_PASSES; rp++) {
    let moved = false;
    for (const n of rp % 2 ? graph.order.slice().reverse() : graph.order) {
      const lo = n.deps.length > 0 ? Math.max(...n.deps.map(colOf)) + 1 : 0;
      const hi = n.kids.length > 0 ? Math.min(...n.kids.map(colOf)) - 1 : maxCol0;
      const coef = n.deps.length - n.kids.length;
      const target = coef > 0 ? lo : coef < 0 ? hi : colOf(n.id);
      if (target !== colOf(n.id)) {
        col.set(n.id, target);
        moved = true;
      }
    }
    if (!moved) break;
  }
  if (graph.nodes.every((n) => options.rows[n.id] !== undefined)) {
    for (const n of graph.nodes) {
      const row = options.rows[n.id];
      if (row === undefined) throw new Error(`no row for ${n.id}`);
      col.set(n.id, row);
    }
  }
  const usedCols = Array.from(new Set(graph.nodes.map((n) => colOf(n.id)))).sort((a, b) => a - b);
  for (const n of graph.nodes) col.set(n.id, usedCols.indexOf(colOf(n.id)));

  return col;
}
