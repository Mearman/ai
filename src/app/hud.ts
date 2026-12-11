import { categories, categoryKeys } from "../data/categories.ts";
import type { CategoryKey } from "../data/categories.ts";
import { NODEH, NODEW } from "../layout/constants.ts";
import * as hudStyles from "../styles/hud.css.ts";
import * as states from "../styles/states.css.ts";
import { htmlElement } from "./dom.ts";
import { matches, render, select } from "./selection.ts";
import { setMode } from "./timeline.ts";
import type { Ctx } from "./types.ts";
import { apply, fit, flyTo, KMIN, leaveFocus } from "./viewport.ts";
import { cachedRect } from "./rect-cache.ts";

/** The largest zoom an area is brought into view at. */
const AREA_ZOOM_MAX = 1.1;

/** How long the flight to an area takes, in milliseconds. */
const AREA_FLIGHT_MS = 700;

/** Larger than any card coordinate, so the first card replaces it when an area's extent is measured. */
const EXTENT_BOUND = 1e9;

/** Brings the whole area into view, below the controls. */
function showArea(ctx: Ctx, k: CategoryKey): void {
  const m = ctx.nodes.filter((n) => n.area === k);
  if (m.length === 0) return;
  let x0 = EXTENT_BOUND;
  let x1 = -EXTENT_BOUND;
  let y0 = EXTENT_BOUND;
  let y1 = -EXTENT_BOUND;
  for (const n of m) {
    x0 = Math.min(x0, n.x);
    x1 = Math.max(x1, n.x + NODEW);
    y0 = Math.min(y0, n.y);
    y1 = Math.max(y1, n.y + NODEH);
  }
  const r = cachedRect(ctx.shell.stage);
  const top = 72;
  const pad = 48;
  const k2 = Math.max(KMIN, Math.min(AREA_ZOOM_MAX, (r.width - 2 * pad) / (x1 - x0), (r.height - top - pad) / (y1 - y0)));
  flyTo(ctx, { x: (x0 + x1) / 2, y: (y0 + y1) / 2 - top / 2 / k2, k: k2 }, AREA_FLIGHT_MS);
}

/** Filters the cards to one area, or shows them all when `k` is null. */
export function setArea(ctx: Ctx, k: CategoryKey | null): void {
  ctx.area = k;
  for (const [c, b] of ctx.areaButtons) b.setAttribute("aria-pressed", c === k ? "true" : "false");
  const { clearArea, areaPill } = ctx.shell;
  clearArea.hidden = k === null;
  areaPill.hidden = k === null;
  if (k !== null) {
    areaPill.innerHTML = "";
    const d = htmlElement("span");
    d.classList.add(hudStyles.dot);
    d.style.background = categories[k].colour;
    areaPill.appendChild(d);
    areaPill.appendChild(document.createTextNode(`${categories[k].name} ×`));
    areaPill.title = "Clear the area filter";
  }
  render(ctx);
}

function setPanel(ctx: Ctx, open: boolean): void {
  ctx.shell.panel.classList.toggle(states.open, open);
  ctx.shell.panelToggle.setAttribute("aria-expanded", open ? "true" : "false");
}

/** Builds the area legend and wires the panel, the area filter, the search box, the mode buttons and resizing. */
export function bindHud(ctx: Ctx): void {
  const { legend, key, panel, panelToggle, search, clearArea, areaPill, hud } = ctx.shell;
  const counts = new Map<CategoryKey, number>();
  for (const n of ctx.nodes) counts.set(n.area, (counts.get(n.area) ?? 0) + 1);
  for (const k of categoryKeys) {
    const b = htmlElement("button", { attributes: { type: "button", "aria-pressed": "false" } });
    b.classList.add(hudStyles.legendButton);
    const d = htmlElement("span");
    d.classList.add(hudStyles.dot);
    d.style.background = categories[k].colour;
    const count = htmlElement("span", { children: [String(counts.get(k) ?? 0)] });
    count.classList.add(hudStyles.legendCount);
    b.append(d, document.createTextNode(categories[k].name), count);
    b.onclick = () => {
      leaveFocus(ctx);
      ctx.hoveredArea = null;
      const on = ctx.area !== k;
      setArea(ctx, on ? k : null);
      if (on) {
        showArea(ctx, k);
        panel.classList.remove(states.open);
        panelToggle.setAttribute("aria-expanded", "false");
      }
    };
    b.onmouseenter = () => {
      if (ctx.area !== null || ctx.selected !== null) return;
      ctx.hoveredArea = k;
      render(ctx);
    };
    b.onmouseleave = () => {
      if (ctx.hoveredArea !== null) {
        ctx.hoveredArea = null;
        render(ctx);
      }
    };
    ctx.areaButtons.set(k, b);
    legend.appendChild(b);
  }
  const keyRule = (cls: string, text: string): HTMLSpanElement => {
    const rule = htmlElement("i");
    rule.classList.add(hudStyles.keyRule, cls);

    return htmlElement("span", { children: [rule, text] });
  };
  key.appendChild(keyRule(hudStyles.keyRulePre, "prerequisites"));
  key.appendChild(keyRule(hudStyles.keyRulePost, "dependants"));
  clearArea.onclick = areaPill.onclick = () => {
    setArea(ctx, null);
    fit(ctx);
  };

  panelToggle.onclick = () => { setPanel(ctx, !panel.classList.contains(states.open)); };
  document.addEventListener("pointerdown", (e) => {
    if (panel.classList.contains(states.open) && !(e.target instanceof Element && hud.contains(e.target))) setPanel(ctx, false);
  });
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && panel.classList.contains(states.open)) {
      setPanel(ctx, false);
      panelToggle.focus();
    }
  });
  search.addEventListener("input", () => {
    leaveFocus(ctx);
    ctx.query = search.value.trim().toLowerCase();
    render(ctx);
  });
  search.addEventListener("keydown", (e) => {
    if (e.key === "Enter") {
      const m = ctx.nodes.filter((n) => matches(ctx, n));
      const first = m[0];
      if (first !== undefined && ctx.query !== "") select(ctx, first.id);
    } else if (e.key === "Escape") {
      search.value = "";
      ctx.query = "";
      render(ctx);
    }
  });
  for (const b of ctx.shell.modeButtons) {
    b.onclick = () => {
      const m = b.getAttribute("data-m");
      if (m === "deps" || m === "time") setMode(ctx, m);
      else throw new Error(`Unknown arrangement ${String(m)}`);
    };
  }
  window.addEventListener("resize", () => { apply(ctx); });
}
