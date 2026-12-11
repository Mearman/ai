import { createVar, fallbackVar, globalStyle, style } from "@vanilla-extract/css";
import { visualVars } from "../visuals/visuals.css.ts";
import * as states from "./states.css.ts";
import { vars } from "./theme.css.ts";

const sans = 'system-ui, -apple-system, "Segoe UI", Roboto, sans-serif';
const lod0 = states.lod0;

/** Category colour of the node, timeline column header, label chip or link it is set on. */
export const accent = createVar();
/** Opacity of the contents of an edge label while it morphs between a card and a chip. */
export const labelContent = createVar();
/** Scale of the text in the maximised card, lowered until the text fits. */
export const textScale = createVar();
/** Top and bottom padding of the maximised card, which clears the controls. */
export const padTop = createVar();
export const padBottom = createVar();

export const main = style({ position: "fixed", inset: 0 });

/** The stage is a stacking context so that the plane can sit below the controls and the labels, which are positioned too. */
export const stage = style({ position: "absolute", inset: 0, overflow: "hidden", isolation: "isolate" });

/**
 * The plane the map lives on. It takes the pointer and the wheel, and carries the state classes (zoom level, panning) that
 * the edges' and cards' styles select on. It holds the edge layer and the world, which are drawn apart so that moving the
 * world is the browser's own compositing and not a layout of everything in it.
 */
export const canvas = style({
  position: "absolute",
  inset: 0,
  zIndex: -1,
  touchAction: "none",
  cursor: "grab",
  userSelect: "none",
  WebkitUserSelect: "none",
  selectors: {
    [`&${states.panning}`]: { cursor: "grabbing" },
  },
});

/** The edges, the timeline and the edge hit areas: one svg that fills the plane and is moved by its own transform. */
export const edgeLayer = style({ position: "absolute", inset: 0, width: "100%", height: "100%", display: "block" });

/** The cards' coordinate space: an element with no size at the plane's origin, moved and scaled by one CSS transform that the browser composites. */
export const world = style({ position: "absolute", left: 0, top: 0, width: 0, height: 0, transformOrigin: "0 0", willChange: "transform" });

/** Holds the cards in drawing order, and what is drawn over them (the overview titles). */
export const cardLayer = style({ position: "absolute", left: 0, top: 0, width: 0, height: 0 });

/** An svg root with no size of its own at the world's origin, whose drawing overflows it, for what is drawn over the cards. */
export const overlay = style({ position: "absolute", left: 0, top: 0, width: 1, height: 1, overflow: "visible", pointerEvents: "none" });

// Edges

export const edge = style({
  fill: "none",
  strokeLinejoin: "round",
  stroke: vars.edge,
  strokeWidth: 1,
  opacity: 0.5,
  selectors: {
    [`&${states.pre}`]: { stroke: vars.pre, strokeWidth: 2.2, opacity: 1 },
    [`&${states.post}`]: { stroke: vars.post, strokeWidth: 2.2, opacity: 1 },
    [`&${states.dim}`]: { opacity: 0.05 },
    [`&${states.faint}`]: { opacity: 0.08 },
    /* A pinned edge outranks the selection's pre and post colours and the dimming, and only the focused edge's own highlight draws over it. */
    [`&${states.pinned}`]: { stroke: vars.pin, strokeWidth: 3, opacity: 1 },
    [`&${states.hl}`]: { stroke: vars.fg, strokeWidth: 3, opacity: 1 },
    [`${lod0} &`]: { vectorEffect: "non-scaling-stroke" },
    [`${lod0} &:not(${states.dim}):not(${states.faint}):not(${states.pre}):not(${states.post}):not(${states.pinned})`]: {
      strokeWidth: "1.2px",
      opacity: 0.75,
    },
    [`${lod0} &${states.hl}`]: { strokeWidth: "3px" },
    [`${lod0} &${states.pre}, ${lod0} &${states.post}`]: { strokeWidth: "2.2px" },
    [`${lod0} &${states.pinned}`]: { strokeWidth: "3px", opacity: 1 },
  },
});

export const edgeHit = style({
  fill: "none",
  stroke: "transparent",
  strokeWidth: "14px",
  pointerEvents: "stroke",
  cursor: "pointer",
  vectorEffect: "non-scaling-stroke",
});

// Timeline arrangement

export const timeline = style({ pointerEvents: "none" });

export const timelineRule = style({
  stroke: vars.line,
  strokeWidth: 1,
  strokeDasharray: "6 6",
});

export const timelineYear = style({
  fill: vars.mut,
  font: `700 30px ${sans}`,
  letterSpacing: ".02em",
});

export const timelineHalo = style({
  fill: "none",
  stroke: vars.bg,
  strokeWidth: 6,
  strokeLinejoin: "round",
  opacity: 0.9,
});

export const timelineEdge = style({
  fill: "none",
  strokeLinejoin: "round",
  strokeWidth: 2.2,
  selectors: {
    [`&${states.all}`]: { stroke: vars.edge, strokeWidth: 1.4, opacity: 0.7 },
    [`&${states.pre}`]: { stroke: vars.pre },
    [`&${states.post}`]: { stroke: vars.post },
    [`&${states.pinned}`]: { stroke: vars.pin, strokeWidth: 3, opacity: 1 },
    [`&${states.hl}`]: { stroke: vars.fg, strokeWidth: 3.2, opacity: 1 },
    [`&${states.dim}`]: { opacity: 0.1 },
  },
});

export const timelineColumns = style({
  position: "absolute",
  left: 0,
  right: 0,
  top: 64,
  height: 26,
  pointerEvents: "none",
  display: "none",
});

export const timelineColumn = style({
  position: "absolute",
  top: 0,
  textAlign: "center",
  font: `600 11px/1.15 ${sans}`,
  padding: "3px 2px",
  borderRadius: 6,
  background: vars.bg,
  borderBottom: `3px solid ${accent}`,
  color: vars.fg,
  whiteSpace: "normal",
  overflowWrap: "anywhere",
  overflow: "hidden",
  boxSizing: "border-box",
  minHeight: 32,
  display: "flex",
  alignItems: "center",
  justifyContent: "center",
});

// Cards

/**
 * A card is its own svg root, placed in the world by a CSS transform, so that a change inside it is laid out and painted
 * apart from every other card. Its drawing overflows the box when the card grows to fill the window.
 */
export const node = style({
  position: "absolute",
  left: 0,
  top: 0,
  display: "block",
  overflow: "visible",
  transformOrigin: "0 0",
  contain: "layout style",
  cursor: "pointer",
  outline: "none",
});

export const nodeBody = style({
  fill: visualVars.bg,
  stroke: vars.line,
  strokeWidth: 1,
  selectors: {
    [`${node}${states.pre} &`]: { stroke: vars.pre, strokeWidth: 2 },
    [`${node}${states.post} &`]: { stroke: vars.post, strokeWidth: 2 },
    /* A pinned card keeps its pin outline under the prerequisite and dependant colours; only the selected card's own outline draws over it. */
    [`${node}${states.pinned} &`]: { stroke: vars.pin, strokeWidth: 3 },
    [`${node}${states.sel} &`]: { stroke: vars.fg, strokeWidth: 2.5 },
    [`${node}:focus-visible &`]: { stroke: vars.focus, strokeWidth: 2.5, strokeDasharray: "4 2" },
    [`${lod0} ${node} &`]: { fill: accent, fillOpacity: 0.55 },
  },
});

export const nodeTitle = style({
  textRendering: "geometricPrecision",
  fill: vars.fg,
  font: `12px ${sans}`,
  pointerEvents: "none",
  selectors: {
    [`${node}${states.sel} > &`]: { fontWeight: 700 },
    [`${lod0} ${node} > &`]: { display: "none" },
  },
});

export const nodePicture = style({
  pointerEvents: "none",
  selectors: { [`${lod0} ${node} &`]: { display: "none" } },
});

export const nodePictureBackground = style({
  selectors: { [`${lod0} ${node} &`]: { display: "none" } },
});

export const nodeStrip = style({
  pointerEvents: "none",
  fill: vars.card,
});

export const nodeStripGroup = style({
  selectors: { [`${lod0} ${node} &`]: { display: "none" } },
});


/**
 * The pin marker drawn in a pinned card's top corner; it is added to the card only while the card is pinned. It is hidden
 * once the title bar sticks (the zoom above 1), where the card's pin button takes over from the same place and glides to the bar.
 */
export const nodePin = style({
  pointerEvents: "none",
  selectors: {
    [`${lod0} ${node} &`]: { display: "none" },
    [`${states.cardPinsShown} ${node} &`]: { display: "none" },
  },
});

export const nodePinDisc = style({ fill: vars.pin });

export const nodePinGlyph = style({ fill: vars.card });

/** The pin button beside a maximised card's heading, sized with the heading. */
export const infoPin = style({
  flex: "none",
  width: `calc(${textScale} * clamp(18px, calc(1.6cqw + 1.3cqh), 40px))`,
  height: `calc(${textScale} * clamp(18px, calc(1.6cqw + 1.3cqh), 40px))`,
  padding: 0,
  border: 0,
  background: "none",
  cursor: "pointer",
  pointerEvents: "none",
  outline: "none",
});

globalStyle(`${infoPin} svg`, { display: "block", width: "100%", height: "100%", overflow: "visible" });

/** A card's pin button on its title bar: a disc with the pin glyph, outlined while the card is not pinned. */
export const cardPin = style({
  position: "absolute",
  left: 0,
  top: 0,
  overflow: "visible",
  transformOrigin: "50% 50%",
  cursor: "pointer",
  outline: "none",
});

export const cardPinDisc = style({
  fill: "transparent",
  stroke: vars.mut,
  strokeWidth: 1.5,
  selectors: {
    [`${cardPin}[aria-pressed="true"] &, ${infoPin}[aria-pressed="true"] &`]: { fill: vars.pin, stroke: vars.pin },
    [`${cardPin}:hover &, ${infoPin}:hover &`]: { stroke: vars.fg },
    [`${cardPin}[aria-pressed="true"]:hover &, ${infoPin}[aria-pressed="true"]:hover &`]: { fill: vars.pin, stroke: vars.fg },
    [`${cardPin}:focus-visible &, ${infoPin}:focus-visible &`]: { stroke: vars.focus, strokeDasharray: "4 2" },
  },
});

export const cardPinGlyph = style({
  fill: vars.mut,
  selectors: { [`${cardPin}[aria-pressed="true"] &, ${infoPin}[aria-pressed="true"] &`]: { fill: vars.card } },
});

/** Set on a card's pin button while the card is dimmed, which dims the button with it. */
export const cardPinDim = style({ opacity: 0.16 });

globalStyle(`${node}${states.dim}`, { opacity: 0.16 });

export const overviewLabel = style({
  fontFamily: sans,
  fontWeight: 700,
  fill: vars.fg,
  pointerEvents: "none",
});

// Edge labels and end chips

export const labels = style({ position: "absolute", inset: 0, pointerEvents: "none", overflow: "hidden" });

export const label = style({
  position: "absolute",
  left: 0,
  top: 0,
  height: 24,
  boxSizing: "border-box",
  display: "none",
  alignItems: "center",
  gap: 6,
  font: `12px/1 ${sans}`,
  color: vars.fg,
  background: vars.card,
  border: `2px solid ${vars.line}`,
  borderRadius: 6,
  padding: "0 8px 0 6px",
  whiteSpace: "nowrap",
  cursor: "pointer",
  pointerEvents: "auto",
  boxShadow: "0 1px 5px rgba(0,0,0,.25)",
  overflow: "hidden",
  selectors: {
    [`&${states.pre}`]: { borderColor: vars.pre },
    [`&${states.post}`]: { borderColor: vars.post },
    "&:hover": { background: vars.chip },
  },
});

globalStyle(`${label} > *`, { opacity: fallbackVar(labelContent, "1") });
globalStyle(`${label} i`, { fontStyle: "normal", color: vars.mut });

export const labelText = style({ overflow: "hidden", textOverflow: "ellipsis", minWidth: 0 });

export const labelDot = style({
  flex: "none",
  width: 10,
  height: 10,
  borderRadius: "50%",
  display: "inline-block",
});

export const endChips = style({
  position: "absolute",
  inset: 0,
  pointerEvents: "none",
  overflow: "hidden",
  zIndex: 4,
});

export const endChip = style({
  position: "absolute",
  left: 0,
  top: 0,
  display: "none",
  alignItems: "center",
  gap: 6,
  height: 26,
  padding: "0 10px",
  boxSizing: "border-box",
  borderRadius: 8,
  background: vars.card,
  border: `2px solid ${vars.line}`,
  font: `600 13px ${sans}`,
  color: vars.fg,
  whiteSpace: "nowrap",
  boxShadow: "0 2px 8px rgba(0,0,0,.2)",
  selectors: {
    [`&${states.pre}`]: { borderColor: vars.pre },
    [`&${states.post}`]: { borderColor: vars.post },
  },
});

export const endChipDot = style({
  width: 9,
  height: 9,
  borderRadius: "50%",
  background: accent,
});

// Maximised card

export const infoBackground = style({
  fill: visualVars.bg,
  stroke: vars.fg,
  strokeWidth: "2.5px",
  vectorEffect: "non-scaling-stroke",
});

export const info = style({
  width: "100%",
  height: "100%",
  pointerEvents: "none",
  color: vars.fg,
  font: `16px/1.3 ${sans}`,
});

export const infoGrid = style({
  vars: { [textScale]: "1" },
  boxSizing: "border-box",
  containerType: "size",
  width: "100%",
  height: "100%",
  display: "grid",
  gridTemplateColumns: "minmax(0, 1.1fr) minmax(0, 1fr)",
  gridTemplateRows: "minmax(0, 1fr)",
  columnGap: "clamp(18px, 3vw, 56px)",
  padding: `${fallbackVar(padTop, "76px")} 4% ${fallbackVar(padBottom, "76px")}`,
  overflow: "hidden",
  selectors: {
    [`&${states.portrait}`]: {
      gridTemplateColumns: "minmax(0, 1fr)",
      gridTemplateRows: "auto minmax(0, 1fr)",
      rowGap: "clamp(14px, 3vh, 32px)",
    },
  },
});

export const infoLeft = style({
  minWidth: 0,
  minHeight: 0,
  display: "flex",
  flexDirection: "column",
  justifyContent: "center",
  selectors: {
    [`${infoGrid}${states.portrait} &`]: { justifyContent: "flex-start", alignItems: "center" },
  },
});

export const infoRight = style({
  minWidth: 0,
  minHeight: 0,
  display: "flex",
  flexDirection: "column",
  justifyContent: "center",
  selectors: {
    [`${infoGrid}${states.portrait} &`]: { justifyContent: "flex-start" },
  },
});

export const infoSlot = style({
  aspectRatio: "16/9",
  width: "min(100%, calc((100cqh - 7.5em) * 1.7778))",
  minWidth: 120,
  flex: "none",
  selectors: {
    [`${infoGrid}${states.portrait} &`]: { width: "min(100%, calc(42cqh * 1.7778))" },
  },
});

export const infoCaption = style({
  color: vars.mut,
  fontSize: `calc(${textScale} * clamp(13px, calc(.8cqw + .7cqh), 22px))`,
  lineHeight: 1.35,
  margin: "clamp(10px, 2cqmin, 26px) 0 0",
  maxWidth: "42em",
  selectors: {
    [`${infoGrid}${states.portrait} &`]: { textAlign: "left", width: "min(100%, 42em)" },
  },
});

export const infoArea = style({
  fontSize: `calc(${textScale} * clamp(12px, 1.7cqmin, 18px))`,
  color: vars.mut,
  display: "flex",
  alignItems: "center",
  gap: 8,
  marginBottom: ".5em",
});

export const infoAreaDot = style({
  width: ".85em",
  height: ".85em",
  borderRadius: "50%",
  display: "inline-block",
  flex: "none",
});

export const infoYear = style({
  marginLeft: ".55em",
  fontVariantNumeric: "tabular-nums",
  pointerEvents: "auto",
  cursor: "help",
});

/** The heading's place and the pin button beside it. */
export const infoHeadingRow = style({ display: "flex", alignItems: "center", justifyContent: "space-between", gap: ".5em" });

export const infoHeading = style({
  margin: "0 0 .45em",
  fontSize: `calc(${textScale} * clamp(22px, calc(2cqw + 1.6cqh), 52px))`,
  lineHeight: 1.12,
  fontWeight: 700,
  visibility: "hidden",
});

export const infoProse = style({
  fontSize: `calc(${textScale} * clamp(14px, calc(1.2cqw + 1cqh), 30px))`,
  lineHeight: 1.45,
  margin: 0,
  maxWidth: "40em",
});

export const infoRefs = style({
  margin: "1em 0 0",
  display: "flex",
  flexWrap: "wrap",
  gap: ".35em 1.3em",
  fontSize: `calc(${textScale} * clamp(12px, calc(.9cqw + .8cqh), 20px))`,
  color: vars.mut,
});

export const infoRef = style({});

export const infoRefLabel = style({
  fontWeight: 600,
  textTransform: "uppercase",
  letterSpacing: ".05em",
  fontSize: ".82em",
  marginRight: ".5em",
});

export const externalLink = style({
  color: vars.fg,
  textDecoration: "underline",
  textDecorationColor: vars.line,
  textUnderlineOffset: 2,
  pointerEvents: "auto",
  cursor: "pointer",
  selectors: { "&:hover": { textDecorationColor: vars.fg } },
});

export const conceptLink = style({
  vars: { [accent]: vars.line },
  color: vars.fg,
  fontWeight: 600,
  textDecoration: "underline",
  textDecorationThickness: 2,
  textDecorationColor: accent,
  textUnderlineOffset: 2,
  pointerEvents: "auto",
  cursor: "pointer",
  selectors: {
    "&:hover": { textDecorationColor: vars.fg },
    [`&${states.pre}::after, &${states.post}::after`]: {
      fontSize: ".62em",
      fontWeight: 700,
      verticalAlign: ".45em",
      marginLeft: ".12em",
    },
    [`&${states.pre}::after`]: { content: '"\\2191"', color: vars.pre },
    [`&${states.post}::after`]: { content: '"\\2193"', color: vars.post },
  },
});
