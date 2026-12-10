import { describe, expect, it } from "vitest";
import { buildGraph } from "../src/graph/graph.ts";
import { computeLayout } from "../src/layout/layout.ts";
import golden from "./golden.json" with { type: "json" };
import captured from "./layout-original.json" with { type: "json" };

const rendered = golden.light.deps;

describe("computed layout", () => {
  const graph = buildGraph();
  const layout = computeLayout(graph);

  it("places every card where the original page did, in the original order", () => {
    expect(layout.nodes.map((n) => n.node.id)).toEqual(rendered.nodes.map((n) => n.id));
    expect(layout.nodes.map((n) => `translate(${String(n.x)},${String(n.y)})`)).toEqual(rendered.nodes.map((n) => n.transform));
    expect(
      layout.nodes.map((n) => ({ id: n.node.id, depth: n.node.depth, row: n.row, slot: n.slot, x: n.x, y: n.y })),
    ).toEqual(captured.nodes);
  });

  it("routes every edge exactly as the original page drew it", () => {
    expect(layout.edges.map((e) => e.dPlain)).toEqual(rendered.edges);
    expect(layout.edges.map((e) => ({ from: e.edge.from, to: e.edge.to, d: e.d, dPlain: e.dPlain, pts: e.points }))).toEqual(
      captured.edges,
    );
  });
});
