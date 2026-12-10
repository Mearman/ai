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

export const stage = style({ position: "absolute", inset: 0, overflow: "hidden" });

export const canvas = style({
  width: "100%",
  height: "100%",
  display: "block",
  touchAction: "none",
  cursor: "grab",
  userSelect: "none",
  WebkitUserSelect: "none",
  selectors: {
    [`&${states.panning}`]: { cursor: "grabbing" },
  },
});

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
    [`&${states.hl}`]: { stroke: vars.fg, strokeWidth: 3, opacity: 1 },
    [`&${states.faint}`]: { opacity: 0.08 },
    [`${lod0} &`]: { vectorEffect: "non-scaling-stroke" },
    [`${lod0} &:not(${states.dim}):not(${states.faint}):not(${states.pre}):not(${states.post})`]: {
      strokeWidth: "1.2px",
      opacity: 0.75,
    },
    [`${lod0} &${states.hl}`]: { strokeWidth: "3px" },
    [`${lod0} &${states.pre}, ${lod0} &${states.post}`]: { strokeWidth: "2.2px" },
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
    [`&${states.late}`]: { strokeDasharray: "7 5" },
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

export const node = style({ cursor: "pointer", outline: "none" });

export const nodeBody = style({
  fill: visualVars.bg,
  stroke: vars.line,
  strokeWidth: 1,
  selectors: {
    [`${node}${states.pre} &`]: { stroke: vars.pre, strokeWidth: 2 },
    [`${node}${states.post} &`]: { stroke: vars.post, strokeWidth: 2 },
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

globalStyle(`${node}${states.dim}`, { opacity: 0.16 });

export const overviewLabel = style({
  fontFamily: sans,
  fontWeight: 700,
  fill: vars.fg,
  pointerEvents: "none",
});

// Edge labels and end chips

export const labels = style({ position: "absolute", inset: 0, pointerEvents: "none", overflow: "hidden" });

export const labelLeaders = style({
  position: "absolute",
  inset: 0,
  width: "100%",
  height: "100%",
  overflow: "visible",
  pointerEvents: "none",
});

export const leader = style({
  fill: "none",
  stroke: vars.mut,
  strokeWidth: 2,
  strokeLinecap: "round",
  strokeLinejoin: "round",
  selectors: {
    [`&${states.pre}`]: { stroke: vars.pre },
    [`&${states.post}`]: { stroke: vars.post },
  },
});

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
  background: accent,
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

export const edgeInfo = style({
  position: "absolute",
  left: "50%",
  bottom: 18,
  transform: "translateX(-50%)",
  display: "none",
  alignItems: "center",
  gap: 8,
  padding: "7px 12px",
  borderRadius: 10,
  background: vars.card,
  border: `1px solid ${vars.line}`,
  boxShadow: "0 2px 12px rgba(0,0,0,.18)",
  font: `13px ${sans}`,
  color: vars.fg,
  zIndex: 5,
  maxWidth: "90vw",
});

export const edgeInfoName = style({ fontWeight: 600 });
export const edgeInfoButton = style({
  font: "inherit",
  color: "inherit",
  background: "none",
  border: 0,
  padding: 0,
  textDecoration: "underline",
  cursor: "pointer",
  fontWeight: 600,
});
export const edgeInfoArrow = style({ color: vars.mut, whiteSpace: "nowrap" });
export const edgeInfoNote = style({ color: vars.mut, whiteSpace: "normal" });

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
  background: accent,
});

export const infoYear = style({
  marginLeft: ".55em",
  fontVariantNumeric: "tabular-nums",
  pointerEvents: "auto",
  cursor: "help",
});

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
