import { describe, expect, it } from "vitest";
import { edgeKey, isEmpty, parseFragment, serialiseFragment, toggled } from "../src/app/pins.ts";
import type { HashState, KnownIds } from "../src/app/pins.ts";

const known: KnownIds = {
  nodes: ["linalg", "calc", "prob", "stats"],
  edges: [edgeKey("prob", "stats"), edgeKey("linalg", "calc"), edgeKey("calc", "stats")],
};

const state = (selected: string | null, nodes: readonly string[], edges: readonly string[]): HashState => ({
  selected,
  pins: { nodes: new Set(nodes), edges: new Set(edges) },
});

describe("pin fragment", () => {
  it("keeps a bare card id working as a selection", () => {
    expect(parseFragment("#calc", known)).toEqual(state("calc", [], []));
    expect(parseFragment("calc", known)).toEqual(state("calc", [], []));
    expect(serialiseFragment(state("calc", [], []), known)).toBe("calc");
  });

  it("writes nothing when nothing is selected or pinned", () => {
    expect(serialiseFragment(state(null, [], []), known)).toBe("");
    expect(parseFragment("", known)).toEqual(state(null, [], []));
  });

  it("round trips pins and a selection", () => {
    const original = state("prob", ["stats", "linalg"], [edgeKey("calc", "stats"), edgeKey("prob", "stats")]);
    const fragment = serialiseFragment(original, known);
    expect(fragment).toBe("sel=prob&pin=linalg,stats&edge=prob~stats,calc~stats");
    expect(parseFragment(`#${fragment}`, known)).toEqual(original);
  });

  it("omits a parameter that is empty", () => {
    expect(serialiseFragment(state(null, ["calc"], []), known)).toBe("pin=calc");
    expect(serialiseFragment(state(null, [], [edgeKey("linalg", "calc")]), known)).toBe("edge=linalg~calc");
  });

  it("lists pins in graph order, whatever order they were added in", () => {
    const a = serialiseFragment(state(null, ["stats", "linalg", "prob"], []), known);
    const b = serialiseFragment(state(null, ["prob", "stats", "linalg"], []), known);
    expect(a).toBe("pin=linalg,prob,stats");
    expect(b).toBe(a);
  });

  it("ignores unknown ids, unknown edges and malformed pairs", () => {
    const parsed = parseFragment("#sel=nope&pin=calc,ghost,,stats&edge=prob~stats,prob~calc,broken,~,linalg~", known);
    expect(parsed).toEqual(state(null, ["calc", "stats"], [edgeKey("prob", "stats")]));
  });

  it("ignores an unknown bare id", () => {
    expect(parseFragment("#nothing", known)).toEqual(state(null, [], []));
  });

  it("lists a repeated id once", () => {
    expect(parseFragment("#pin=calc,calc,calc", known).pins.nodes.size).toBe(1);
  });

  it("reads percent-encoded separators", () => {
    expect(parseFragment("#pin=calc%2Cstats&edge=prob%7Estats", known)).toEqual(state(null, ["calc", "stats"], [edgeKey("prob", "stats")]));
  });
});

describe("toggled", () => {
  it("adds an absent key and removes a present one without changing its input", () => {
    const empty: ReadonlySet<string> = new Set();
    const one = toggled(empty, "calc");
    expect([...one]).toEqual(["calc"]);
    expect(empty.size).toBe(0);
    expect(toggled(one, "calc").size).toBe(0);
  });

  it("reports when nothing is pinned", () => {
    expect(isEmpty(state(null, [], []).pins)).toBe(true);
    expect(isEmpty(state(null, ["calc"], []).pins)).toBe(false);
    expect(isEmpty(state(null, [], [edgeKey("prob", "stats")]).pins)).toBe(false);
  });
});
