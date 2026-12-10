import type { GraphEdge, GraphNode } from "../graph/graph.ts";

export type Point = readonly [x: number, y: number];

/** A card's place in the layout: its row (`col`), its slot within the row, and its top-left corner. */
export interface Placed {
  readonly node: GraphNode;
  col: number;
  s: number;
  x: number;
  y: number;
}

/** The vertical lane of a gutter that a long edge uses to cross the rows between its ends. */
export interface Lane {
  /** Horizontal position of the lane. */
  x: number;
  /** Gutter index, counted from the leftmost used slot. */
  g: number;
  /** Lane index within the gutter. */
  k: number;
}

/** The part of an edge's route that lies in one channel between two rows. */
export interface Pass {
  /** Channel index: the row above it. */
  readonly c: number;
  xin: number;
  xout: number;
  /** Horizontal track within the channel, or -1 for a straight vertical. */
  t: number;
  /** Size of the 45-degree jog at each end of the horizontal run. */
  d: number;
}

export class Route {
  readonly i: number;

  readonly e: GraphEdge;

  readonly a: Placed;

  readonly b: Placed;

  readonly ra: number;

  readonly rb: number;

  readonly span: number;

  lane: Lane | undefined = undefined;

  /** Where the edge leaves its source card. */
  px1 = 0;

  /** Where the edge enters its target card. */
  px2 = 0;

  /** The horizontal position the edge heads for, used to order anchors. */
  fx = 0;

  passes: Pass[] = [];

  pts: Point[] = [];

  constructor(i: number, e: GraphEdge, a: Placed, b: Placed) {
    this.i = i;
    this.e = e;
    this.a = a;
    this.b = b;
    this.ra = a.col;
    this.rb = b.col;
    this.span = b.col - a.col;
  }

  /** Moves one end of the route to `x` along its card: `px1` leaves the source, `px2` enters the target. */
  setAnchor(key: "px1" | "px2", x: number): void {
    this[key] = x;
  }

  /** Moves the route onto `lane`. */
  setLane(lane: Readonly<Lane>): void {
    this.lane = lane;
  }
}

export interface ChannelItem {
  readonly ps: Pass;
  readonly r: Route;
}

/** The settings of the search that produced a stored layout, so running it again reproduces the layout exactly. */
export interface StoredOptions {
  /** Pixels of edge length that one crossing is worth. */
  readonly lambda: number;
  /** Iterations of the slot annealing. */
  readonly anneal: number;
  /** Seed of the annealing's pseudo-random generator. */
  readonly seed: number;
  /** Whether the search moved cards between rows as well, instead of keeping the rows of `rows`. */
  readonly freeRows: boolean;
}

/** A stored layout: the result of the search for the graph named by `sig`. */
export interface StoredLayout {
  readonly sig: string;
  readonly options: StoredOptions;
  readonly slots: Readonly<Record<string, number>>;
  readonly rows: Readonly<Record<string, number>>;
  readonly lanes: Readonly<Record<string, readonly [number, number]>>;
  readonly ports: Readonly<Record<string, readonly [number, number]>>;
  readonly metrics: Readonly<Record<string, number>>;
}

export interface RouteStats {
  readonly crossings: number;
  readonly hopped: number;
  readonly nonOctilinear: number;
  readonly bends: number;
}

/** The drawn route of one edge. */
export interface EdgeRoute {
  readonly edge: GraphEdge;
  /** SVG path data with a hop wherever the edge crosses another. */
  readonly d: string;
  /** SVG path data of the same route without hops. */
  readonly dPlain: string;
  readonly points: readonly Point[];
  /** Where the edge leaves its source card. */
  readonly sourceAnchor: number;
  /** Where the edge enters its target card. */
  readonly targetAnchor: number;
  readonly lane: Readonly<Lane> | undefined;
}

export interface NodePlacement {
  readonly node: GraphNode;
  /** The row, counted from the top. */
  readonly row: number;
  /** The slot within the row. */
  readonly slot: number;
  /** Top-left corner of the card. */
  readonly x: number;
  readonly y: number;
}

export interface Layout {
  /** One per graph node, in graph node order. */
  readonly nodes: readonly NodePlacement[];
  /** One per graph edge, in graph edge order. */
  readonly edges: readonly EdgeRoute[];
  placement: (id: string) => NodePlacement;
  readonly width: number;
  readonly height: number;
  /** Top of each row. */
  readonly rowY: readonly number[];
  /** Height of the channel below each row except the last. */
  readonly channelHeight: readonly number[];
  readonly stats: RouteStats;
}
