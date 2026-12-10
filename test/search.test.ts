import { describe, expect, it } from "vitest";
import { buildGraph } from "../src/graph/index.ts";
import { storedLayout } from "../src/layout/index.ts";
import { searchLayout } from "../src/layout/search/index.ts";

// The search spends most of its time polishing edge anchors, so it runs only under `pnpm test:search`.
describe.skipIf(process.env.SEARCH_TESTS === undefined)("layout search", () => {
  const graph = buildGraph();
  const options = { anneal: 2000 };
  let cached: ReturnType<typeof searchLayout> | undefined;
  const result = (): ReturnType<typeof searchLayout> => {
    cached ??= searchLayout(graph, options);

    return cached;
  };

  it("is deterministic", () => {
    expect(searchLayout(graph, options)).toEqual(result());
  }, 600_000);

  it("describes the graph it was given", () => {
    const found = result();
    expect(found.sig).toBe(graph.signature);
    expect(Object.keys(found.rows)).toEqual(graph.nodes.map((n) => n.id));
    expect(Object.keys(found.slots)).toEqual(graph.nodes.map((n) => n.id));
    expect(Object.keys(found.ports)).toEqual(graph.edges.map((e) => `${e.from}>${e.to}`));
  });

  it("assigns the rows of the stored layout", () => {
    const found = result();
    expect(found.rows).toEqual(storedLayout.rows);
  });

  it("never puts two cards in one slot of a row", () => {
    const found = result();
    const taken = new Set<string>();
    for (const node of graph.nodes) {
      const place = `${found.rows[node.id]}:${found.slots[node.id]}`;
      expect(taken.has(place)).toBe(false);
      taken.add(place);
    }
  });

  it("gives every edge crossing two or more rows its own lane over those rows", () => {
    const found = result();
    const used = new Set<string>();
    for (const edge of graph.edges) {
      const from = found.rows[edge.from];
      const to = found.rows[edge.to];
      const lane = found.lanes[`${edge.from}>${edge.to}`];
      if (from === undefined || to === undefined) throw new Error("edge without rows");
      if (to - from < 2) {
        expect(lane).toBeUndefined();
        continue;
      }
      if (lane === undefined) throw new Error(`no lane for ${edge.from}>${edge.to}`);
      for (let row = from; row < to; row++) {
        const key = `${lane[0]}:${lane[1]}:${row}`;
        expect(used.has(key)).toBe(false);
        used.add(key);
      }
    }
  });
}, 600_000);
