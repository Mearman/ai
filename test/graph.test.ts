import { describe, expect, it } from "vitest";
import { buildGraph } from "../src/graph/index.ts";
import { storedLayout } from "../src/layout/index.ts";

describe("concept graph", () => {
  const graph = buildGraph();

  it("has the expected size", () => {
    expect(graph.nodes).toHaveLength(139);
    expect(graph.edges).toHaveLength(277);
  });

  it("has unique ids and every prerequisite present", () => {
    expect(new Set(graph.nodes.map((n) => n.id)).size).toBe(graph.nodes.length);
    for (const node of graph.nodes) for (const dep of node.deps) expect(graph.has(dep)).toBe(true);
  });

  it("is acyclic: the order lists every prerequisite first", () => {
    const seen = new Set<string>();
    for (const node of graph.order) {
      for (const dep of node.deps) expect(seen.has(dep)).toBe(true);
      seen.add(node.id);
    }
    expect(seen.size).toBe(graph.nodes.length);
  });

  it("has a stored layout computed for this graph", () => {
    expect(storedLayout.sig).toBe(graph.signature);
  });

  it("derives depth and reachability from the prerequisites", () => {
    for (const node of graph.nodes) {
      expect(node.depth).toBe(node.deps.length > 0 ? 1 + Math.max(...node.deps.map((d) => graph.node(d).depth)) : 0);
      for (const dep of node.deps) expect(graph.ancestors(node.id).has(dep)).toBe(true);
      for (const kid of node.kids) expect(graph.descendants(node.id).has(kid)).toBe(true);
    }
  });
});
