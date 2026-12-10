import { assignVars, createGlobalTheme, createGlobalThemeContract, globalStyle, style } from "@vanilla-extract/css";

/** The colour tokens the visuals draw with. `bg` and `card` are surfaces, the rest are inks. */
export const tokens = ["bg", "card", "ink", "mut", "a", "b", "c", "d", "e"] as const;
export type Token = (typeof tokens)[number];

/** The `--v-<token>` custom properties that carry the visual palette. */
export const visualVars = createGlobalThemeContract({
  bg: "v-bg",
  card: "v-card",
  ink: "v-ink",
  mut: "v-mut",
  a: "v-a",
  b: "v-b",
  c: "v-c",
  d: "v-d",
  e: "v-e",
});

createGlobalTheme(":root", visualVars, {
  bg: "#f1f2ec",
  card: "#ffffff",
  ink: "#25252c",
  mut: "#b3b3bd",
  a: "#3b82f6",
  b: "#f59e0b",
  c: "#10b981",
  d: "#ec4899",
  e: "#8b5cf6",
});

globalStyle(":root", {
  "@media": {
    "(prefers-color-scheme: dark)": {
      vars: assignVars(visualVars, {
        bg: "#24252d",
        card: "#31323d",
        ink: "#ececf2",
        mut: "#6a6b7b",
        a: "#6aa8ff",
        b: "#fbbf24",
        c: "#34d399",
        d: "#f472b6",
        e: "#a78bfa",
      }),
    },
  },
});

const noneFill = style({ fill: "none" });
const noneStroke = style({ stroke: "none" });

/** Fill classes by token, plus `none`. */
export const fillClass: Record<Token | "none", string> = {
  none: noneFill,
  bg: style({ fill: visualVars.bg }),
  card: style({ fill: visualVars.card }),
  ink: style({ fill: visualVars.ink }),
  mut: style({ fill: visualVars.mut }),
  a: style({ fill: visualVars.a }),
  b: style({ fill: visualVars.b }),
  c: style({ fill: visualVars.c }),
  d: style({ fill: visualVars.d }),
  e: style({ fill: visualVars.e }),
};

/** Stroke classes by token, plus `none`. */
export const strokeClass: Record<Token | "none", string> = {
  none: noneStroke,
  bg: style({ stroke: visualVars.bg }),
  card: style({ stroke: visualVars.card }),
  ink: style({ stroke: visualVars.ink }),
  mut: style({ stroke: visualVars.mut }),
  a: style({ stroke: visualVars.a }),
  b: style({ stroke: visualVars.b }),
  c: style({ stroke: visualVars.c }),
  d: style({ stroke: visualVars.d }),
  e: style({ stroke: visualVars.e }),
};

/** Root of a drawn visual: every shape inside gets round caps and joins, every text element the UI font. */
export const visualRoot = style({});
globalStyle(`${visualRoot} *`, { strokeLinecap: "round", strokeLinejoin: "round" });
globalStyle(`${visualRoot} text`, {
  fontFamily: "system-ui,-apple-system,'Segoe UI',Roboto,sans-serif",
  stroke: "none",
});

/** Set on an ancestor of `visualRoot` to show the detail layers; they are hidden by default. */
export const detailVisible = style({});

/** A group of labels shown only when `detailVisible` is set on an ancestor of the visual. */
export const detailLayer = style({
  selectors: {
    [`${visualRoot} &`]: { display: "none" },
    [`${detailVisible} &`]: { display: "inline" },
  },
});
