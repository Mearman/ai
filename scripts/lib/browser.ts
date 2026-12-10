/** The window every captured page is rendered in, so positions and wrapping are the same on every run. */
export const VIEWPORT = { width: 1400, height: 900 } as const;

/** Colour schemes the page is captured in. */
export const COLOUR_SCHEMES = ["light", "dark"] as const;

export type ColourScheme = (typeof COLOUR_SCHEMES)[number];

/** How the concept graph can be arranged. */
export const ARRANGEMENTS = ["deps", "time"] as const;

export type Arrangement = (typeof ARRANGEMENTS)[number];

/** Indent of the JSON fixtures the scripts write. */
export const FIXTURE_INDENT = 1;
