import { svgElement } from "./dom.ts";
import type { Ctx } from "./types.ts";

/** How far a card must have grown towards filling the window before the minimap minimises itself. */
export const MINIMAP_MINIMISE_PROGRESS = 0.5;

/** The icon shown while the minimap is minimised: a map with the visible area drawn on it. */
function minimapIcon(): SVGSVGElement {
  const icon = svgElement("svg", { viewBox: "0 0 18 18", width: 18, height: 18, fill: "none", stroke: "currentColor", "stroke-width": 1.6, "aria-hidden": "true" });
  svgElement("rect", { x: 1.5, y: 3, width: 15, height: 12, rx: 2 }, icon);
  svgElement("rect", { x: 7, y: 6.5, width: 6, height: 5, rx: 1 }, icon);

  return icon;
}

/** Shows or hides the map to match `ctx.minimapCollapsed`, and says so on the button that toggles it. */
function renderMinimap(ctx: Ctx): void {
  const { minimap, minimapToggle } = ctx.shell;
  const collapsed = ctx.minimapCollapsed;
  minimap.hidden = collapsed;
  minimapToggle.setAttribute("aria-expanded", String(!collapsed));
  minimapToggle.setAttribute("aria-label", collapsed ? "Show minimap" : "Hide minimap");
  minimapToggle.replaceChildren(collapsed ? minimapIcon() : "−");
}

/**
 * Minimises the minimap while a card fills the window, and opens it again afterwards. A minimap the user
 * minimised stays minimised; one the user opened over a card is put back to automatic when the focus changes.
 */
export function syncMinimap(ctx: Ctx, focused: boolean): void {
  if (focused !== ctx.minimapFocused) {
    ctx.minimapFocused = focused;
    if (ctx.minimapChoice === "open") ctx.minimapChoice = null;
  }
  const collapsed = ctx.minimapChoice === null ? focused : ctx.minimapChoice === "closed";
  if (collapsed === ctx.minimapCollapsed) return;
  ctx.minimapCollapsed = collapsed;
  renderMinimap(ctx);
}

/** Makes the button minimise the map, or bring it back, whatever the view would otherwise do. */
export function bindMinimapToggle(ctx: Ctx): void {
  ctx.shell.minimapToggle.addEventListener("click", () => {
    ctx.minimapChoice = ctx.minimapCollapsed ? "open" : "closed";
    ctx.minimapCollapsed = !ctx.minimapCollapsed;
    renderMinimap(ctx);
  });
}
