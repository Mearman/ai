/** Width of a concept card. */
export const NODEW = 176;
/** Height of a concept card. */
export const NODEH = 99;
/** Width of the gutter between two slots. */
export const GUT = 52;
/** Horizontal distance between two neighbouring slots. */
export const SLOTW = NODEW + GUT;
/** Vertical distance the cost model charges for crossing one row. */
export const LEVELH = 60;
/** Margin around the drawing. */
export const PAD = 40;

/** Size of a 45-degree jog. */
export const D = 10;
/** Distance between two horizontal tracks of a channel. */
export const TP = 7;
/** Distance between two vertical lanes of a gutter. */
export const LP = 9;
/** Number of vertical lanes in a gutter. */
export const KL = 6;
/** Spacing between the anchors of a card. */
export const PP = 9;
/** Clear space between two runs on one track. */
export const MARG = 6;
/** Rounds of lane improvement in the search. */
export const LROUNDS = 3;
/** Gutters either side of an edge's ends that the lane search considers. */
export const LWIN = 6;
/** Distance below which two edges read as touching. */
export const TOUCH = 3.4;
/** Radius of the hop drawn where one edge crosses another. */
export const HOP = 4;

/** Distance below which a vertical run reads as grazing another one or a bend. */
export const CLEARANCE = 5;
/** Least spacing between two ports on one side of a card. */
export const PORT_PITCH = 7;
/** Width of a card that no port may use: ports keep this much clear in total. */
export const PORT_SPARE_WIDTH = 20;
/** Sideways step by which a port is nudged away from another vertical. */
export const NUDGE_STEP = 3;
/** Smallest horizontal travel in a channel that counts as a jog rather than a straight vertical. */
export const JOG_THRESHOLD = 0.01;
/** Tolerance when comparing coordinates for equality. */
export const EPSILON = 1e-6;
/** Space between a channel's edge and its outermost track, beyond the jog. */
export const TRACK_MARGIN = 5;
/** Height of a channel with no horizontal track. */
export const EMPTY_CHANNEL_HEIGHT = 18;
/** Jog sizes tried when the full jog would put a vertical right at a bend, widest first after `D`. */
export const SMALLER_JOGS = { wide: 8, medium: 6, narrow: 5, tight: 4, fine: 3, least: 2 } as const;
/** Cost of a crossing so close to a bend that its hop cannot be drawn cleanly. */
export const BEND_CROSSING_COST = 5;
/** Cost of two segments grazing or merging, worse than a clean crossing. */
export const GRAZE_COST = 4;
/** Passes over the track order before the swap search gives up. */
export const MAX_TRACK_SWAP_PASSES = 60;
/** Passes of the track-row polish. */
export const TRACK_POLISH_PASSES = 6;
/** Distance from either end of a card within which anchors are not nudged. */
export const ANCHOR_INSET = 6;
/** Gutter lanes are indexed into a flat key as `gutter * LANE_KEY_STRIDE + lane`; larger than any lane index. */
export const LANE_KEY_STRIDE = 10;
