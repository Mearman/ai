import { style } from "@vanilla-extract/css";

/**
 * State classes the drawing code toggles on edges, nodes, labels and chips. Components style their own
 * appearance for a state through a selector on the component's class that names the state class.
 */
export const pre = style({});
export const post = style({});
export const dim = style({});
export const faint = style({});
export const hl = style({});
export const sel = style({});
/** A card or edge the user has pinned: it keeps its own highlight whatever is selected or dimmed. */
export const pinned = style({});
export const all = style({});
export const open = style({});
export const panning = style({});
export const portrait = style({});

/** Set on the graph's `svg` while the zoom shows the overview: cards collapse to flat coloured blocks. */
export const lod0 = style({});

/** Set on the graph's `svg` while the cards carry a pin button on their title bar, which then shows the pinned state. */
export const cardPinsShown = style({});
