import { describe, expect, it } from "vitest";
import { buildGraph } from "../src/graph/graph.ts";
import { storedLayout } from "../src/layout/stored.ts";
import { searchLayout } from "../src/layout/search/search.ts";

/* A search takes however long the machine needs for a fixed amount of work, so no wall-clock budget can be derived for
   it: a limit that suits a quiet machine fails on a busy runner. The tests run without a Vitest timeout and the CI job's
   own `timeout-minutes` bounds the run. */
const NO_TEST_TIMEOUT = 0;

/* A full search is minutes of work (the anneal alone is a fixed number of cost evaluations over every edge), so it
   runs only under `pnpm test:search`. */
describe.skipIf(process.env.SEARCH_TESTS === undefined)("layout search", () => {
  const graph = buildGraph();
  const options = { anneal: 2000 };
  let cached: ReturnType<typeof searchLayout> | undefined;
  const result = (): ReturnType<typeof searchLayout> => {
    cached ??= searchLayout(graph, options);

    return cached;
  };

  it("reproduces the stored layout exactly from the options stored with it", () => {
    expect(searchLayout(graph, storedLayout.options)).toEqual(storedLayout);
  }, NO_TEST_TIMEOUT);

  it("is deterministic", () => {
    expect(searchLayout(graph, options)).toEqual(result());
  }, NO_TEST_TIMEOUT);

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
      const place = `${String(found.rows[node.id])}:${String(found.slots[node.id])}`;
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
        const key = `${String(lane[0])}:${String(lane[1])}:${String(row)}`;
        expect(used.has(key)).toBe(false);
        used.add(key);
      }
    }
  });
}, NO_TEST_TIMEOUT);
