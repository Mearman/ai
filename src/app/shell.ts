import { svgElement, htmlElement } from "./dom.ts";
import * as graph from "../styles/graph.css.ts";
import * as hud from "../styles/hud.css.ts";
import { themePreferences } from "./theme.ts";
import type { ThemePreference } from "./theme.ts";

export interface Shell {
  readonly stage: HTMLDivElement;
  /** The plane the map lives on: takes the pointer and the wheel and carries the state classes. */
  readonly plane: HTMLDivElement;
  /** The edge layer's svg root: edges, timeline and edge hit areas. */
  readonly svg: SVGSVGElement;
  /** The edge layer's own transform, which follows the camera. */
  readonly viewport: SVGGElement;
  readonly edges: SVGGElement;
  readonly timeline: SVGGElement;
  readonly timelineAxis: SVGGElement;
  readonly timelineEdges: SVGGElement;
  readonly edgeHits: SVGGElement;
  /** The cards' coordinate space, moved and scaled by one CSS transform that follows the camera. */
  readonly world: HTMLDivElement;
  /** Holds each card as its own svg root, in drawing order. */
  readonly nodes: HTMLDivElement;
  /** An svg root over the cards, for what is drawn on them. */
  readonly overlay: SVGSVGElement;
  readonly hud: HTMLDivElement;
  readonly search: HTMLInputElement;
  readonly modeButtons: readonly HTMLButtonElement[];
  readonly pinButton: HTMLButtonElement;
  readonly themeButtons: ReadonlyMap<ThemePreference, HTMLButtonElement>;
  readonly panelToggle: HTMLButtonElement;
  readonly areaPill: HTMLButtonElement;
  readonly panel: HTMLDivElement;
  readonly clearArea: HTMLButtonElement;
  readonly legend: HTMLDivElement;
  readonly pinned: HTMLDivElement;
  readonly pinnedList: HTMLDivElement;
  readonly clearPins: HTMLButtonElement;
  readonly key: HTMLDivElement;
  readonly zoomIn: HTMLButtonElement;
  readonly zoomOut: HTMLButtonElement;
  readonly zoomFit: HTMLButtonElement;
  readonly detailLevel: HTMLDivElement;
  readonly labels: HTMLDivElement;
  /** The corner the minimap lives in: the map itself and the button that minimises it to an icon. */
  readonly minimapHost: HTMLDivElement;
  readonly minimap: HTMLDivElement;
  readonly minimapToggle: HTMLButtonElement;
  readonly minimapSvg: SVGSVGElement;
  readonly endChips: HTMLDivElement;
  readonly timelineColumns: HTMLDivElement;
  /** A polite live region that says what a pin or unpin did, for assistive technology; it is visually hidden. */
  readonly announcer: HTMLDivElement;
}

const GRAPH_LABEL =
  'Layered dependency graph of machine learning and neural network concepts, with large language models as the most prevalent application. Edges point from prerequisite concepts at the top to the concepts that build on them below. Select a concept to highlight what it needs and what it unlocks.';

/** Builds the page's fixed structure inside `root` and returns handles to the parts the app drives. */
export function buildShell(root: HTMLElement): Shell {
  const svg = svgElement("svg", { id: "svg", role: "none" });
  svg.classList.add(graph.edgeLayer);
  const viewport = svgElement("g", { id: "vp" }, svg);
  const edges = svgElement("g", { id: "edges" }, viewport);
  const timeline = svgElement("g", { id: "tl" }, viewport);
  timeline.classList.add(graph.timeline);
  const timelineAxis = svgElement("g", { id: "tlaxis" }, timeline);
  const timelineEdges = svgElement("g", { id: "tledges" }, timeline);
  const edgeHits = svgElement("g", { id: "ehits" }, viewport);
  const nodes = htmlElement("div", { attributes: { id: "nodes" } });
  nodes.classList.add(graph.cardLayer);
  const overlay = svgElement("svg", { id: "overlay", role: "none", "aria-hidden": "true" });
  overlay.classList.add(graph.overlay);
  const world = htmlElement("div", { attributes: { id: "world" }, children: [nodes, overlay] });
  world.classList.add(graph.world);
  const plane = htmlElement("div", { attributes: { id: "plane", role: "group", "aria-label": GRAPH_LABEL }, children: [svg, world] });
  plane.classList.add(graph.canvas);

  const title = htmlElement("h1", { children: ["Machine learning & neural networks, from first principles"] });
  title.classList.add(hud.title);
  const search = htmlElement("input", {
    attributes: {
      id: "q",
      type: "search",
      placeholder: "Search concepts\u2026",
      "aria-label": "Search concepts",
      autocomplete: "off",
    },
  });
  search.classList.add(hud.search);
  const modes = htmlElement("span", { attributes: { id: "modes", role: "group", "aria-label": "Arrange concepts by" } });
  modes.classList.add(hud.modes);
  const modeButtons = [
    modeButton("deps", "Dependencies", true),
    modeButton("time", "Timeline", false),
  ];
  modes.append(...modeButtons);
  const themeGroup = htmlElement("span", { attributes: { id: "theme", role: "group", "aria-label": "Colour theme" } });
  themeGroup.classList.add(hud.modes);
  const themeButtons = new Map<ThemePreference, HTMLButtonElement>(
    themePreferences.map((preference) => [preference, themeButton(preference)]),
  );
  themeGroup.append(...themeButtons.values());
  const pinButton = htmlElement("button", { attributes: { id: "pin", type: "button", "aria-pressed": "false", disabled: "" }, children: ["Pin"] });
  pinButton.classList.add(hud.pinButton);
  const panelToggle = htmlElement("button", { attributes: { id: "tog", "aria-expanded": "false" }, children: ["Areas"] });
  panelToggle.classList.add(hud.panelToggle);
  const areaPill = htmlElement("button", { attributes: { id: "catpill", type: "button" } });
  areaPill.classList.add(hud.areaPill);
  areaPill.hidden = true;
  const bar = htmlElement("div", { children: [title, search, modes, themeGroup, pinButton, panelToggle, areaPill] });
  bar.classList.add(hud.bar);

  const clearArea = htmlElement("button", { attributes: { id: "clr", type: "button" }, children: ["Show all"] });
  clearArea.classList.add(hud.clearArea);
  clearArea.hidden = true;
  const filterHeading = panelHeading([panelLabel("Filter by area"), clearArea]);
  const legend = htmlElement("div", { attributes: { id: "legend", role: "group", "aria-label": "Filter by area" } });
  legend.classList.add(hud.legend);
  const clearPins = htmlElement("button", { attributes: { id: "clrpins", type: "button" }, children: ["Clear pins"] });
  clearPins.classList.add(hud.clearArea);
  const pinnedList = htmlElement("div", { attributes: { id: "pinned-list" } });
  pinnedList.classList.add(hud.legend);
  const pinned = htmlElement("div", { attributes: { id: "pinned" }, children: [panelHeading([panelLabel("Pinned"), clearPins]), pinnedList] });
  pinned.classList.add(hud.pinnedSection);
  pinned.hidden = true;
  const keyHeading = panelHeading([panelLabel("Colours when a concept is selected")]);
  keyHeading.classList.add(hud.panelHeadingKey);
  const key = htmlElement("div", { attributes: { id: "keyrow" } });
  key.classList.add(hud.key);
  const panel = htmlElement("div", { children: [filterHeading, legend, pinned, keyHeading, key] });
  panel.classList.add(hud.panel);
  panel.id = "panel";
  panelToggle.setAttribute("aria-controls", panel.id);
  const hudElement = htmlElement("div", { attributes: { id: "hud" }, children: [bar, panel] });
  hudElement.classList.add(hud.hud);

  const zoomIn = zoomButton("zin", "Zoom in", "+");
  const zoomOut = zoomButton("zout", "Zoom out", "\u2212");
  const zoomFit = zoomButton("zfit", "Fit whole graph", "Fit");
  zoomFit.classList.add(hud.zoomFit);
  const detailLevel = htmlElement("div", { attributes: { id: "lod", "aria-hidden": "true" } });
  detailLevel.classList.add(hud.detailLevel);
  const zoom = htmlElement("div", { children: [zoomIn, zoomOut, zoomFit, detailLevel] });
  zoom.classList.add(hud.zoom);

  const labels = htmlElement("div", { attributes: { id: "elabs" } });
  labels.classList.add(graph.labels);
  const minimapSvg = svgElement("svg", { id: "minisvg" });
  minimapSvg.classList.add(hud.minimapSvg);
  const minimap = htmlElement("div", { attributes: { id: "mini", "aria-hidden": "true" } });
  minimap.classList.add(hud.minimap);
  minimap.append(minimapSvg);
  const minimapToggle = htmlElement("button", { attributes: { id: "minitog", type: "button", "aria-controls": minimap.id, "aria-expanded": "true", "aria-label": "Hide minimap" }, children: ["\u2212"] });
  minimapToggle.classList.add(hud.minimapToggle);
  const minimapHost = htmlElement("div", { attributes: { id: "minihost" }, children: [minimap, minimapToggle] });
  minimapHost.classList.add(hud.minimapHost);

  const timelineColumns = htmlElement("div", { attributes: { id: "tlcols" } });
  timelineColumns.classList.add(graph.timelineColumns);
  const endChips = htmlElement("div", { attributes: { id: "eends" } });
  endChips.classList.add(graph.endChips);
  const announcer = htmlElement("div", { attributes: { id: "announce", role: "status", "aria-live": "polite" } });
  announcer.classList.add(hud.visuallyHidden);
  /* The controls come before the graph in the document so keyboard focus reaches them before the cards. What is drawn over the graph
     is either given a z-index or comes after it, since the plane is positioned and so is painted in document order among those. */
  const stage = htmlElement("div", { attributes: { id: "stage" }, children: [hudElement, zoom, plane, labels, minimapHost, timelineColumns, endChips, announcer] });
  stage.classList.add(graph.stage);
  const main = htmlElement("main", { children: [stage] });
  main.classList.add(graph.main);
  root.append(main);

  return {
    stage, plane, svg, viewport, edges, timeline, timelineAxis, timelineEdges, edgeHits, world, nodes, overlay,
    hud: hudElement, search, modeButtons, themeButtons, pinButton, panelToggle, areaPill, panel, clearArea, legend, pinned, pinnedList, clearPins, key,
    zoomIn, zoomOut, zoomFit, detailLevel, labels, minimapHost, minimap, minimapToggle, minimapSvg, endChips, timelineColumns, announcer,
  };
}

function modeButton(mode: string, text: string, pressed: boolean): HTMLButtonElement {
  const button = htmlElement("button", { attributes: { type: "button", "data-m": mode, "aria-pressed": String(pressed) }, children: [text] });
  button.classList.add(hud.modeButton);

  return button;
}

const THEME_LABELS: Readonly<Record<ThemePreference, string>> = { auto: "Auto", light: "Light", dark: "Dark" };

function themeButton(preference: ThemePreference): HTMLButtonElement {
  const button = htmlElement("button", { attributes: { type: "button", "aria-pressed": "false" }, children: [THEME_LABELS[preference]] });
  button.classList.add(hud.modeButton);

  return button;
}

function panelLabel(text: string): HTMLElement {
  const label = htmlElement("b", { children: [text] });
  label.classList.add(hud.panelHeadingLabel);

  return label;
}

function panelHeading(children: readonly (Node | string)[]): HTMLDivElement {
  const heading = htmlElement("div", { children: children });
  heading.classList.add(hud.panelHeading);

  return heading;
}

function zoomButton(id: string, label: string, text: string): HTMLButtonElement {
  const button = htmlElement("button", { attributes: { id, "aria-label": label }, children: [text] });
  button.classList.add(hud.zoomButton);

  return button;
}
