import * as graphStyles from "../styles/graph.css.ts";
import { NODEW } from "../layout/constants.ts";
import { CLOSE_UP_ZOOM, LOD_CLOSE_UP, PIN_GLIDE_START_ZOOM } from "./constants.ts";
import { svgElement } from "./dom.ts";
import { smoothstep } from "./motion.ts";
import { PIN_OUTLINE, togglePinNode } from "./pinning.ts";
import type { Ctx, NodeView } from "./types.ts";

/** The pin button's size on screen, in pixels, whatever the zoom: large enough to hit with a finger. */
export const CARD_PIN_SCREEN_SIZE = 24;

/** How much larger than the pin marker's own outline the glyph inside the button is drawn. */
export const GLYPH_SCALE = 1.5;

/** Where the pin marker sits on a pinned card, measured from the card's top right corner, and its radius, in the card's own units. */
export const MARK_INSET = 16;
export const MARK_RADIUS = 9;

/** Where a card's pin button sits on its title bar, in the card's own units, and how visible it is. */
export interface CardPinPlace {
  readonly x: number;
  readonly y: number;
  readonly opacity: number;
  /** The button's diameter on screen, in pixels. */
  readonly size: number;
  /** Whether the button takes presses and focus: false while it is still gliding in from the corner. */
  readonly live: boolean;
}

/** Whether the zoom is close enough for cards to carry a pin button on their title bar. */
export function showsCardPins(ctx: Ctx): boolean {
  return ctx.lod >= LOD_CLOSE_UP;
}

/** How far a pin has glided from the card's corner to the title bar at zoom `k`, from 0 to 1: the two are the same place and size at the zoom where the bar starts to stick. */
export function pinGlide(k: number): number {
  return smoothstep(Math.min(1, Math.max(0, (k - PIN_GLIDE_START_ZOOM) / (CLOSE_UP_ZOOM - PIN_GLIDE_START_ZOOM))));
}

/** Where a pin is between the card's corner and the title bar's right end (`bar`, in card units), at glide `g`, for zoom `k`. */
export function glidePlace(k: number, g: number, bar: { readonly x: number; readonly y: number }, pinned: boolean): CardPinPlace {
  const lerp = (a: number, b: number): number => a + (b - a) * g;

  return {
    x: lerp(NODEW - MARK_INSET, bar.x),
    y: lerp(MARK_INSET, bar.y),
    /* an unpinned card has no marker in the corner, so its button fades in while it glides */
    opacity: pinned ? 1 : g,
    size: lerp(2 * MARK_RADIUS * k, CARD_PIN_SCREEN_SIZE),
    live: g === 1,
  };
}

/** The accessible name of a card's pin button, which stays the same whichever way it toggles: its pressed state says which. */
function pinButtonName(n: NodeView): string {
  return `Pin ${n.label}`;
}

/**
 * Creates a card's pin button. It is a sibling of the card, not a child, because a card is itself a button and a
 * button must not hold another focusable control. Placed straight after the card, so Tab reaches it next.
 */
function createCardPin(ctx: Ctx, n: NodeView): SVGSVGElement {
  const el = svgElement("svg", {
    role: "button",
    tabindex: "0",
    "aria-label": pinButtonName(n),
    "aria-pressed": String(ctx.pinnedNodes.has(n.id)),
    "data-pin-id": n.id,
    width: CARD_PIN_SCREEN_SIZE,
    height: CARD_PIN_SCREEN_SIZE,
    viewBox: `${String(-CARD_PIN_SCREEN_SIZE / 2)} ${String(-CARD_PIN_SCREEN_SIZE / 2)} ${String(CARD_PIN_SCREEN_SIZE)} ${String(CARD_PIN_SCREEN_SIZE)}`,
  });
  el.setAttribute("class", graphStyles.cardPin);
  el.style.display = "none";
  /* the layer carries the fade with the title bar, so the card's dimming on the button itself can stay a class */
  const layer = svgElement("g", {}, el);
  svgElement("circle", { r: CARD_PIN_SCREEN_SIZE / 2 }, layer).setAttribute("class", graphStyles.cardPinDisc);
  svgElement("path", { d: PIN_OUTLINE, transform: `scale(${String(GLYPH_SCALE)})` }, layer).setAttribute("class", graphStyles.cardPinGlyph);
  /* a press on the button is not a press on the map: no pan, no selection, no deselection */
  el.addEventListener("pointerdown", (e) => { e.stopPropagation(); });
  el.addEventListener("click", (e) => {
    e.stopPropagation();
    togglePinNode(ctx, n.id);
  });
  el.addEventListener("keydown", (e) => {
    if (e.key !== "Enter" && e.key !== " ") return;
    e.preventDefault();
    e.stopPropagation();
    togglePinNode(ctx, n.id);
  });
  n.el.after(el);

  return el;
}

/**
 * Puts a card's pin button at `place`, creating it the first time it is shown, or hides it when `place` is null.
 * The button is drawn at `place.size` pixels on screen whatever the zoom: its transform undoes the zoom.
 */
export function placeCardPin(ctx: Ctx, n: NodeView, place: CardPinPlace | null): void {
  if (place === null) {
    if (n.cardPin !== undefined) n.cardPin.style.display = "none";

    return;
  }
  const el = n.cardPin ?? createCardPin(ctx, n);
  n.cardPin = el;
  el.style.display = "";
  /* the button is a box of CARD_PIN_SCREEN_SIZE units centred on its place, scaled about its centre to `place.size` pixels on screen */
  const half = CARD_PIN_SCREEN_SIZE / 2;
  el.style.transform = `translate(${String(n.x + place.x - half)}px,${String(n.y + place.y - half)}px) scale(${String(place.size / (CARD_PIN_SCREEN_SIZE * ctx.view.k))})`;
  el.style.pointerEvents = place.live ? "" : "none";
  el.tabIndex = place.live ? 0 : -1;
  const layer = el.firstElementChild;
  if (layer instanceof SVGElement) layer.style.opacity = String(place.opacity);
}

/** Keeps the card's pin buttons (on the title bar and beside the maximised heading) in step with whether the card is pinned. */
export function syncCardPins(n: NodeView, pinned: boolean): void {
  n.cardPin?.setAttribute("aria-pressed", String(pinned));
  n.info?.pinButton.setAttribute("aria-pressed", String(pinned));
}

/** Moves a card's pin button to just after the card, which the card's move to the front of the drawing order would otherwise leave behind. */
export function followCard(n: NodeView): void {
  if (n.cardPin !== undefined) n.el.after(n.cardPin);
}

/** Dims a card's pin button with the card. */
export function dimCardPin(n: NodeView, dim: boolean): void {
  n.cardPin?.classList.toggle(graphStyles.cardPinDim, dim);
}

/** The button beside a maximised card's heading. */
export function createHeadingPin(ctx: Ctx, n: NodeView): HTMLButtonElement {
  const button = document.createElement("button");
  button.type = "button";
  button.setAttribute("aria-label", pinButtonName(n));
  button.setAttribute("aria-pressed", String(ctx.pinnedNodes.has(n.id)));
  button.setAttribute("data-pin-id", n.id);
  button.classList.add(graphStyles.infoPin);
  const icon = svgElement("svg", { viewBox: "-12 -12 24 24", "aria-hidden": "true" });
  svgElement("circle", { r: CARD_PIN_SCREEN_SIZE / 2 }, icon).setAttribute("class", graphStyles.cardPinDisc);
  svgElement("path", { d: PIN_OUTLINE, transform: `scale(${String(GLYPH_SCALE)})` }, icon).setAttribute("class", graphStyles.cardPinGlyph);
  button.append(icon);
  button.addEventListener("pointerdown", (e) => { e.stopPropagation(); });
  button.addEventListener("click", (e) => {
    e.stopPropagation();
    togglePinNode(ctx, n.id);
  });

  return button;
}
