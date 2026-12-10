import { flat, R, T, type Visual } from "./helpers";
import { batch1 } from "./batch1";
import { batch2 } from "./batch2";
import { batch3 } from "./batch3";
import { batch4 } from "./batch4";
import { batch5 } from "./batch5";
import { batch6 } from "./batch6";
import { batch7 } from "./batch7";
import { batch8 } from "./batch8";

const VIS: Record<string, Visual> = { ...batch1, ...batch2, ...batch3, ...batch4, ...batch5, ...batch6, ...batch7, ...batch8 };

/** The ids of every concept that has a visual. */
export const visualIds: readonly string[] = Object.keys(VIS);

/**
 * Renders a concept's visual as SVG inner markup on the 320x180 canvas, background included.
 * An unknown or failing visual yields a neutral placeholder, so the page never breaks.
 */
export function renderVisual(id: string): string {
  let inner: string | null;
  try {
    const v = VIS[id];
    inner = v ? flat(v.draw()) : null;
  } catch (e) {
    inner = null;
    console.warn("visual failed:", id, e);
  }
  if (inner == null) inner = R(120, 50, 80, 56, { f: "card", s: "mut", sw: 2, rx: 8, dash: "6 4" }) + T(160, 82, "?", { fs: 28, f: "mut", keep: true });

  return R(0, 0, 320, 180, { f: "bg" }) + inner;
}

/** The caption explaining a concept's visual, or an empty string when it has none. */
export function caption(id: string): string {
  return VIS[id]?.cap || "";
}

export { detailLayer, detailVisible, visualRoot, visualVars } from "./visuals.css";
