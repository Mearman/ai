import { describe, expect, it } from "vitest";
import { concepts } from "../src/data/concepts";
import { caption, renderVisual, visualIds } from "../src/visuals/render";
import { detailLayer, detailVisible, fillClass, strokeClass, tokens, visualRoot } from "../src/visuals/visuals.css";

// Maps each generated class name to the literal class name the markup is written with.
const literals = new Map<string, string>([
  [visualRoot, "vis"],
  [detailLayer, "det"],
  [detailVisible, "vis-det"],
  [fillClass.none, "f-none"],
  [strokeClass.none, "s-none"],
]);
for (const token of tokens) {
  literals.set(fillClass[token], `f-${token}`);
  literals.set(strokeClass[token], `s-${token}`);
}

describe("concept visuals", () => {
  it("covers exactly the concepts of the graph", () => {
    expect([...visualIds].sort()).toEqual(concepts.map((concept) => concept.id).sort());
  });

  it("maps every generated class name to a distinct class literal", () => {
    expect(new Set(literals.values()).size).toBe(literals.size);
  });

  for (const id of visualIds) {
    it(`draws ${id} with a caption`, () => {
      expect(renderVisual(id)).not.toBe("");
      expect(caption(id).trim()).not.toBe("");
    });
  }

  it("never leaves an unmapped class name in the markup", () => {
    for (const id of visualIds) {
      for (const [, names] of renderVisual(id).matchAll(/class="([^"]*)"/g)) {
        for (const name of (names ?? "").split(" ")) expect(literals.has(name)).toBe(true);
      }
    }
  });
});
