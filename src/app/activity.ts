import type { Activity, ViewSnapshot } from "../update-policy.ts";
import { viewMoved } from "../update-policy.ts";
import type { Ctx } from "./types.ts";

/**
 * Reads what the page is doing, for the update logic to decide whether a reload would interrupt anything.
 * Movement is detected by comparing the camera and the focused card with the previous reading, so each reading says whether
 * anything moved since the last one.
 * @param ctx - The running page.
 * @returns A function that returns the current activity.
 */
export function createActivityProbe(ctx: Readonly<Ctx>): () => Activity {
  let previous: ViewSnapshot | null = null;

  return () => {
    const next: ViewSnapshot = { x: ctx.view.x, y: ctx.view.y, k: ctx.view.k, focus: ctx.focusProgress };
    const moved = viewMoved(previous, next);
    previous = next;
    const search = ctx.shell.search;

    return {
      gesture: ctx.pointers.size > 0 || ctx.drag !== null || ctx.pinch !== null || ctx.minimapDragging,
      viewMoving: ctx.morphing || moved,
      editingText: document.activeElement === search && search.value !== "",
    };
  };
}
