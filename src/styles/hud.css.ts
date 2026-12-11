import { style } from "@vanilla-extract/css";
import * as states from "./states.css.ts";
import { vars } from "./theme.css.ts";

export const hud = style({
  position: "absolute",
  left: 12,
  top: 12,
  zIndex: 5,
  display: "flex",
  flexDirection: "column",
  gap: 8,
  alignItems: "flex-start",
  maxWidth: "calc(100% - 90px)",
});

export const bar = style({
  boxSizing: "border-box",
  maxWidth: "100%",
  display: "flex",
  gap: 10,
  alignItems: "center",
  background: `color-mix(in srgb, ${vars.card} 92%, transparent)`,
  border: `1px solid ${vars.line}`,
  borderRadius: 12,
  padding: "6px 8px 6px 14px",
  boxShadow: "0 2px 10px rgba(0,0,0,.25)",
  backdropFilter: "blur(6px)",
});

export const title = style({
  flex: "1 1 auto",
  margin: 0,
  fontSize: 15,
  letterSpacing: "-.01em",
  whiteSpace: "nowrap",
  minWidth: 0,
  overflow: "hidden",
  textOverflow: "ellipsis",
});

export const search = style({
  font: "inherit",
  fontSize: 13,
  color: vars.fg,
  background: vars.bg,
  border: `1px solid ${vars.line}`,
  borderRadius: 8,
  padding: "4px 9px",
  width: 170,
  minWidth: 0,
  flex: "0 1 170px",
});

export const panelToggle = style({
  flex: "none",
  whiteSpace: "nowrap",
  font: "inherit",
  fontSize: 12.5,
  color: vars.fg,
  background: vars.chip,
  border: `1px solid ${vars.line}`,
  borderRadius: 8,
  padding: "4px 10px",
  cursor: "pointer",
  selectors: {
    '&[aria-expanded="true"]': { borderColor: vars.fg },
  },
});

export const modeButton = style({
  font: "inherit",
  fontSize: 12.5,
  color: vars.mut,
  background: vars.chip,
  border: 0,
  padding: "4px 10px",
  cursor: "pointer",
  whiteSpace: "nowrap",
  selectors: {
    "& + &": { borderLeft: `1px solid ${vars.line}` },
    '&[aria-pressed="true"]': { color: vars.fg, background: vars.card, fontWeight: 600 },
  },
});

/** Hides an element from sight and from layout while it stays in the accessibility tree. */
export const visuallyHidden = style({
  position: "absolute",
  width: 1,
  height: 1,
  margin: -1,
  padding: 0,
  border: 0,
  overflow: "hidden",
  clipPath: "inset(50%)",
  whiteSpace: "nowrap",
});

export const pinButton = style({
  flex: "none",
  whiteSpace: "nowrap",
  font: "inherit",
  fontSize: 12.5,
  color: vars.fg,
  background: vars.chip,
  border: `1px solid ${vars.line}`,
  borderRadius: 8,
  padding: "4px 10px",
  cursor: "pointer",
  selectors: {
    '&[aria-pressed="true"]': { borderColor: vars.pin, color: vars.pin },
    "&:disabled": { opacity: 0.5, cursor: "default" },
  },
});

export const pinnedSection = style({
  margin: "12px 0 0",
  selectors: { "&[hidden]": { display: "none" } },
});

export const pinChip = style({
  display: "inline-flex",
  alignItems: "center",
  background: vars.chip,
  border: `1px solid ${vars.pin}`,
  borderRadius: 999,
  overflow: "hidden",
});

const pinChipButton = {
  font: "inherit",
  fontSize: 12.5,
  color: vars.fg,
  background: "none",
  border: 0,
  cursor: "pointer",
} as const;

export const pinChipName = style({ ...pinChipButton, padding: "3px 6px 3px 10px" });

export const pinChipRemove = style({ ...pinChipButton, padding: "3px 8px 3px 4px", color: vars.mut });

export const modes = style({
  flex: "none",
  display: "inline-flex",
  border: `1px solid ${vars.line}`,
  borderRadius: 8,
  overflow: "hidden",
});

export const dot = style({
  width: 10,
  height: 10,
  borderRadius: "50%",
  display: "inline-block",
  flex: "none",
});

export const areaPill = style({
  flex: "none",
  whiteSpace: "nowrap",
  maxWidth: 210,
  overflow: "hidden",
  textOverflow: "ellipsis",
  font: "inherit",
  fontSize: 12.5,
  color: vars.fg,
  background: vars.card,
  border: `1px solid ${vars.fg}`,
  borderRadius: 999,
  padding: "3px 8px 3px 8px",
  cursor: "pointer",
  display: "inline-flex",
  alignItems: "center",
  gap: 6,
  selectors: {
    "&[hidden]": { display: "none" },
  },
});

export const panel = style({
  display: "none",
  background: `color-mix(in srgb, ${vars.card} 94%, transparent)`,
  border: `1px solid ${vars.line}`,
  borderRadius: 12,
  padding: "10px 12px",
  boxShadow: "0 2px 12px rgba(0,0,0,.3)",
  backdropFilter: "blur(6px)",
  maxWidth: "min(560px, 100%)",
  selectors: {
    [`&${states.open}`]: { display: "block" },
  },
});

export const panelHeading = style({
  display: "flex",
  alignItems: "center",
  justifyContent: "space-between",
  gap: 10,
  margin: "0 0 7px",
  fontSize: 11,
  textTransform: "uppercase",
  letterSpacing: ".05em",
  color: vars.mut,
});

export const panelHeadingKey = style({ margin: "12px 0 6px" });

export const panelHeadingLabel = style({ fontWeight: 600 });

export const clearArea = style({
  font: "inherit",
  fontSize: 12,
  textTransform: "none",
  letterSpacing: 0,
  color: vars.fg,
  background: "none",
  border: 0,
  padding: 0,
  cursor: "pointer",
  textDecoration: "underline",
  selectors: {
    "&[hidden]": { display: "none" },
  },
});

export const legendCount = style({
  color: vars.mut,
  fontSize: 11.5,
  marginLeft: 2,
  fontVariantNumeric: "tabular-nums",
});

export const legend = style({ display: "flex", flexWrap: "wrap", gap: 6 });

export const legendButton = style({
  font: "inherit",
  fontSize: 12.5,
  color: vars.fg,
  background: vars.chip,
  border: "1px solid transparent",
  borderRadius: 999,
  padding: "3px 10px 3px 8px",
  cursor: "pointer",
  display: "inline-flex",
  alignItems: "center",
  gap: 6,
  selectors: {
    '&[aria-pressed="true"]': { borderColor: vars.fg, background: vars.card },
  },
});

export const key = style({
  display: "flex",
  gap: 14,
  alignItems: "center",
  fontSize: 12.5,
  color: vars.mut,
});

export const keyRule = style({
  display: "inline-block",
  width: 22,
  height: 0,
  borderTop: "3px solid",
  verticalAlign: "middle",
  marginRight: 5,
  borderRadius: 2,
});

export const keyRulePre = style({ borderColor: vars.pre });
export const keyRulePost = style({ borderColor: vars.post });

export const zoom = style({
  position: "absolute",
  right: 12,
  top: 12,
  display: "flex",
  flexDirection: "column",
  gap: 6,
});

export const zoomButton = style({
  width: 34,
  height: 34,
  font: "600 16px system-ui",
  color: vars.fg,
  background: vars.card,
  border: `1px solid ${vars.line}`,
  borderRadius: 8,
  cursor: "pointer",
});

export const zoomFit = style({ fontSize: 12 });

export const detailLevel = style({
  position: "absolute",
  top: "100%",
  left: "50%",
  transform: "translateX(-50%)",
  whiteSpace: "nowrap",
  fontSize: 11,
  color: vars.mut,
  marginTop: 2,
});

export const minimapHost = style({
  position: "absolute",
  right: 12,
  bottom: 12,
});

export const minimapToggle = style({
  width: 34,
  height: 34,
  display: "flex",
  alignItems: "center",
  justifyContent: "center",
  padding: 0,
  font: "600 16px system-ui",
  color: vars.fg,
  background: vars.card,
  border: `1px solid ${vars.line}`,
  borderRadius: 8,
  cursor: "pointer",
  selectors: {
    /* open, it is a small button on the map's top left corner; minimised, it is the icon that stands in for the map */
    '&[aria-expanded="true"]': { position: "absolute", top: 8, left: 8, width: 22, height: 22, borderRadius: 6, fontSize: 14 },
  },
});

export const minimap = style({
  width: 150,
  background: vars.card,
  border: `1px solid ${vars.line}`,
  borderRadius: 8,
  padding: 4,
  opacity: 0.95,
  touchAction: "none",
  cursor: "pointer",
});

export const minimapSvg = style({ display: "block", width: "100%", height: "auto" });

export const minimapViewport = style({ fill: "none", stroke: vars.fg, strokeWidth: 14 });
