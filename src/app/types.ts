import type { CategoryKey } from "../data/categories.ts";
import type { Graph, GraphEdge, GraphNode } from "../graph/graph.ts";
import type { EdgeRoute, Layout, Point } from "../layout/types.ts";
import type { Shell } from "./shell.ts";

export type Mode = "deps" | "time";

/** Bounding box of a picture's content, in the picture's own 320x180 units. */
export interface Box {
  readonly x: number;
  readonly y: number;
  readonly w: number;
  readonly h: number;
}

/** The maximised-card layout of one card, built when the card first fills the window. */
export interface InfoView {
  /** The foreignObject holding the layout. */
  readonly fo: SVGForeignObjectElement;
  readonly group: SVGGElement;
  readonly background: SVGRectElement;
  readonly clipRect: SVGRectElement;
  /** The box holding the two columns, whose size the text is fitted to. */
  readonly box: HTMLDivElement;
  /** Holds the picture's place in the layout. */
  readonly slot: HTMLDivElement;
  /** Holds the heading's place in the layout. */
  readonly heading: HTMLHeadingElement;
  /** The pin button beside the heading. */
  readonly pinButton: HTMLButtonElement;
  /** The links inside the prose, by the id of the concept they name. */
  readonly links: ReadonlyMap<string, HTMLAnchorElement>;
  fitKey: string;
  /** The text's top and bottom padding last applied, which keeps it clear of the edge labels. */
  padTop: number | undefined;
  padBottom: number | undefined;
  /** Width and height last given to the foreignObject. */
  width: number | undefined;
  height: number | undefined;
}

/** One concept card on the map: its drawing, its two positions and the state the drawing code keeps for it. */
export interface NodeView {
  readonly node: GraphNode;
  readonly id: string;
  readonly label: string;
  readonly area: CategoryKey;
  /** Where the card is drawn now: between the dependency and timeline positions while the arrangement changes. */
  x: number;
  y: number;
  /** The dependency layout's position. */
  readonly dx: number;
  readonly dy: number;
  /** The timeline layout's position, set when the timeline is laid out. */
  tx: number;
  ty: number;
  year: number;
  row: number;
  /** The card's own svg root, placed in the world by a CSS transform. */
  readonly el: SVGSVGElement;
  readonly bodyEl: SVGRectElement;
  readonly artClip: SVGGElement;
  readonly artBg: SVGRectElement;
  readonly art: SVGGElement;
  /** Whether the picture is left out of the drawing because the card is well outside the window, which spares the browser laying it out. */
  artCulled: boolean;
  readonly stripGroup: SVGGElement;
  readonly stripBg: SVGRectElement;
  readonly stripAccent: SVGRectElement;
  /** The pin marker, present only while the card is pinned. */
  pinMark: SVGGElement | undefined;
  /** The pin button on the card's title bar, created the first time the view is zoomed in far enough to show it. */
  cardPin: SVGSVGElement | undefined;
  readonly titleEl: SVGTextElement;
  /** The estimated width of the label at 12px. */
  readonly titleEstimate: number;
  readonly overviewLabel: SVGTextElement;
  readonly minimapRect: SVGRectElement;
  /** Whether the title bar is currently drawn by the sticky-title pass. */
  stuck: boolean;
  /** Whether the picture has been drawn. */
  built: boolean;
  /** The extent of the picture's content, once measured. */
  contentBox: Box | undefined;
  /** Whether the picture and title bar are currently moved into the maximised layout. */
  artMoved: boolean;
  info: InfoView | undefined;
}

export interface EdgeView {
  readonly edge: GraphEdge;
  readonly route: EdgeRoute;
  readonly el: SVGPathElement;
  readonly hit: SVGPathElement;
  /** The timeline route, set while the edge is drawn in the timeline. */
  timelinePoints: readonly Point[] | null;
  /** The x of the source and target anchors in the timeline. */
  timelineAnchors: readonly [number, number] | null;
  timelinePath: string | null;
}

export interface ViewTransform {
  x: number;
  y: number;
  k: number;
}

export interface Rect {
  readonly x: number;
  readonly y: number;
  readonly w: number;
  readonly h: number;
}

/** Where an edge leaves the window. */
export interface Exit {
  readonly x: number;
  readonly y: number;
  readonly side: "left" | "right" | "top" | "bottom";
}

/** An edge label: the concept's own card shrunk into a chip. */
export interface Chip {
  readonly el: HTMLDivElement;
  readonly id: string;
  /** The label's natural width. */
  readonly naturalWidth: number;
  /** 0 is the card, 1 is the chip. */
  morph: number | undefined;
  time: number | undefined;
  want: boolean;
  dim: boolean;
  animating: boolean;
  targetX: number | undefined;
  targetY: number | undefined;
  targetWidth: number | undefined;
  offsetX: number | undefined;
  offsetY: number | undefined;
  offsetWidth: number | undefined;
  glideStart: number | undefined;
  placedX: number;
  placedY: number;
  placedWidth: number;
  drawnWidth: number | undefined;
}

export interface Dock {
  readonly p: number;
  readonly rects: Map<string, Rect>;
  arrival: Map<string, number> | undefined;
}

export interface TimelineEdgeElements {
  readonly group: SVGGElement;
  readonly halo: SVGPathElement;
  readonly line: SVGPathElement;
}

export interface PointerState {
  x: number;
  y: number;
}

export interface Drag {
  readonly x: number;
  readonly y: number;
  readonly tx: number;
  readonly ty: number;
  moved: boolean;
  readonly node: string | null;
  readonly edge: number | null;
  readonly id: number;
}

/** The whole state of the running page. */
export interface Ctx {
  readonly graph: Graph;
  readonly layout: Layout;
  readonly shell: Shell;
  readonly nodes: readonly NodeView[];
  readonly nodeById: ReadonlyMap<string, NodeView>;
  readonly edges: readonly EdgeView[];
  readonly defs: SVGDefsElement;
  readonly cardClipRect: SVGRectElement;
  readonly overviewLabels: SVGGElement;
  readonly minimapViewport: SVGRectElement;
  readonly view: ViewTransform;
  /** The drawing's current size, which changes with the arrangement. */
  width: number;
  height: number;
  readonly dependencyWidth: number;
  readonly dependencyHeight: number;
  timelineWidth: number;
  timelineHeight: number;
  mode: Mode;
  morphing: boolean;
  lod: number;
  plainEdges: boolean | null;
  cornerRadius: number;
  focusProgress: number;
  focusNode: NodeView | null;
  lastFocus: NodeView | null;
  selected: string | null;
  /** The ids of the pinned cards, and the keys (`from~to`) of the pinned edges. */
  pinnedNodes: ReadonlySet<string>;
  pinnedEdges: ReadonlySet<string>;
  hovered: string | null;
  selectedEdge: EdgeView | null;
  hoveredEdge: EdgeView | null;
  query: string;
  area: CategoryKey | null;
  hoveredArea: CategoryKey | null;
  flight: number;
  settleTimer: number;
  readonly pointers: Map<number, PointerState>;
  drag: Drag | null;
  pinch: { d: number } | null;
  minimapDragging: boolean;
  /** What the user chose for the minimap, or null to leave it to the view: it minimises itself while a card fills the window. */
  minimapChoice: "open" | "closed" | null;
  /** Whether a card fills the window, as of the last time the minimap was laid out. */
  minimapFocused: boolean;
  /** Whether the minimap is minimised to its icon. */
  minimapCollapsed: boolean;
  readonly chips: Map<string, Chip>;
  chipFrame: number;
  glideAll: boolean;
  dock: Dock | null;
  labelFocus: string | null;
  readonly endChipEls: Readonly<Record<"from" | "to", HTMLDivElement>>;
  focusedEdge: EdgeView | null;
  readonly timelineEdgeEls: Map<number, TimelineEdgeElements>;
  readonly areaButtons: Map<CategoryKey, HTMLButtonElement>;
}
