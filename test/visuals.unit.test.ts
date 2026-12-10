import { describe, expect, it } from "vitest";
import original from "./visuals-original.json";
import { caption, renderVisual, visualIds } from "../src/visuals/render";
import { detailLayer, detailVisible, fillClass, strokeClass, tokens, visualRoot } from "../src/visuals/visuals.css";

// Maps each generated class name back to the literal the original markup used.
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

const originalise = (markup: string): string =>
  markup.replace(/class="([^"]*)"/g, (_match, names: string) => `class="${names.split(" ").map((name) => literals.get(name) ?? name).join(" ")}"`);

const originals: Record<string, { render: string; caption: string }> = original;

describe("concept visuals", () => {
  it("covers exactly the ids the original page drew", () => {
    expect([...visualIds].sort()).toEqual(Object.keys(originals).sort());
  });

  it("maps every generated class name to a distinct original literal", () => {
    expect(new Set(literals.values()).size).toBe(literals.size);
  });

  for (const [id, expected] of Object.entries(originals)) {
    it(`draws ${id} as the original did`, () => {
      expect(originalise(renderVisual(id))).toBe(expected.render);
      expect(caption(id)).toBe(expected.caption);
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
