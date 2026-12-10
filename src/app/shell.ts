import { svgElement, htmlElement } from "./dom.ts";
import * as graph from "../styles/graph.css.ts";
import * as hud from "../styles/hud.css.ts";

export interface Shell {
  readonly stage: HTMLDivElement;
  readonly svg: SVGSVGElement;
  readonly viewport: SVGGElement;
  readonly edges: SVGGElement;
  readonly timeline: SVGGElement;
  readonly timelineAxis: SVGGElement;
  readonly timelineEdges: SVGGElement;
  readonly edgeHits: SVGGElement;
  readonly nodes: SVGGElement;
  readonly hud: HTMLDivElement;
  readonly search: HTMLInputElement;
  readonly modeButtons: readonly HTMLButtonElement[];
  readonly panelToggle: HTMLButtonElement;
  readonly areaPill: HTMLButtonElement;
  readonly panel: HTMLDivElement;
  readonly clearArea: HTMLButtonElement;
  readonly legend: HTMLDivElement;
  readonly key: HTMLDivElement;
  readonly zoomIn: HTMLButtonElement;
  readonly zoomOut: HTMLButtonElement;
  readonly zoomFit: HTMLButtonElement;
  readonly detailLevel: HTMLDivElement;
  readonly labels: HTMLDivElement;
  readonly minimap: HTMLDivElement;
  readonly minimapSvg: SVGSVGElement;
  readonly endChips: HTMLDivElement;
  readonly timelineColumns: HTMLDivElement;
}

const GRAPH_LABEL =
  'Layered dependency graph of machine learning and neural network concepts, with large language models as the most prevalent application. Edges point from prerequisite concepts at the top to the concepts that build on them below. Select a concept to highlight what it needs and what it unlocks.';

/** Builds the page's fixed structure inside `root` and returns handles to the parts the app drives. */
export function buildShell(root: HTMLElement): Shell {
  const svg = svgElement("svg", { id: "svg", role: "img", "aria-label": GRAPH_LABEL });
  svg.classList.add(graph.canvas);
  const viewport = svgElement("g", { id: "vp" }, svg);
  const edges = svgElement("g", { id: "edges" }, viewport);
  const timeline = svgElement("g", { id: "tl" }, viewport);
  timeline.classList.add(graph.timeline);
  const timelineAxis = svgElement("g", { id: "tlaxis" }, timeline);
  const timelineEdges = svgElement("g", { id: "tledges" }, timeline);
  const edgeHits = svgElement("g", { id: "ehits" }, viewport);
  const nodes = svgElement("g", { id: "nodes" }, viewport);

  const title = htmlElement("h1", {}, ["Machine learning & neural networks, from first principles"]);
  title.classList.add(hud.title);
  const search = htmlElement("input", {
    id: "q",
    type: "search",
    placeholder: "Search concepts\u2026",
    "aria-label": "Search concepts",
    autocomplete: "off",
  });
  search.classList.add(hud.search);
  const modes = htmlElement("span", { id: "modes", role: "group", "aria-label": "Arrange concepts by" });
  modes.classList.add(hud.modes);
  const modeButtons = [
    modeButton("deps", "Dependencies", true),
    modeButton("time", "Timeline", false),
  ];
  modes.append(...modeButtons);
  const panelToggle = htmlElement("button", { id: "tog", "aria-expanded": "false" }, ["Areas"]);
  panelToggle.classList.add(hud.panelToggle);
  const areaPill = htmlElement("button", { id: "catpill", type: "button" });
  areaPill.classList.add(hud.areaPill);
  areaPill.hidden = true;
  const bar = htmlElement("div", {}, [title, search, modes, panelToggle, areaPill]);
  bar.classList.add(hud.bar);

  const clearArea = htmlElement("button", { id: "clr", type: "button" }, ["Show all"]);
  clearArea.classList.add(hud.clearArea);
  clearArea.hidden = true;
  const filterHeading = panelHeading([panelLabel("Filter by area"), clearArea]);
  const legend = htmlElement("div", { id: "legend", role: "group", "aria-label": "Filter by area" });
  legend.classList.add(hud.legend);
  const keyHeading = panelHeading([panelLabel("Colours when a concept is selected")]);
  keyHeading.classList.add(hud.panelHeadingKey);
  const key = htmlElement("div", { id: "keyrow" });
  key.classList.add(hud.key);
  const panel = htmlElement("div", {}, [filterHeading, legend, keyHeading, key]);
  panel.classList.add(hud.panel);
  panel.id = "panel";
  panelToggle.setAttribute("aria-controls", panel.id);
  const hudElement = htmlElement("div", { id: "hud" }, [bar, panel]);
  hudElement.classList.add(hud.hud);

  const zoomIn = zoomButton("zin", "Zoom in", "+");
  const zoomOut = zoomButton("zout", "Zoom out", "\u2212");
  const zoomFit = zoomButton("zfit", "Fit whole graph", "Fit");
  zoomFit.classList.add(hud.zoomFit);
  const detailLevel = htmlElement("div", { id: "lod", "aria-hidden": "true" });
  detailLevel.classList.add(hud.detailLevel);
  const zoom = htmlElement("div", {}, [zoomIn, zoomOut, zoomFit, detailLevel]);
  zoom.classList.add(hud.zoom);

  const labels = htmlElement("div", { id: "elabs" });
  labels.classList.add(graph.labels);
  const minimapSvg = svgElement("svg", { id: "minisvg" });
  minimapSvg.classList.add(hud.minimapSvg);
  const minimap = htmlElement("div", { id: "mini", "aria-hidden": "true" });
  minimap.classList.add(hud.minimap);
  minimap.append(minimapSvg);

  const timelineColumns = htmlElement("div", { id: "tlcols" });
  timelineColumns.classList.add(graph.timelineColumns);
  const endChips = htmlElement("div", { id: "eends" });
  endChips.classList.add(graph.endChips);
  const stage = htmlElement("div", { id: "stage" }, [svg, hudElement, zoom, labels, minimap, timelineColumns, endChips]);
  stage.classList.add(graph.stage);
  const main = htmlElement("main", {}, [stage]);
  main.classList.add(graph.main);
  root.append(main);

  return {
    stage, svg, viewport, edges, timeline, timelineAxis, timelineEdges, edgeHits, nodes,
    hud: hudElement, search, modeButtons, panelToggle, areaPill, panel, clearArea, legend, key,
    zoomIn, zoomOut, zoomFit, detailLevel, labels, minimap, minimapSvg, endChips, timelineColumns,
  };
}

function modeButton(mode: string, text: string, pressed: boolean): HTMLButtonElement {
  const button = htmlElement("button", { type: "button", "data-m": mode, "aria-pressed": String(pressed) }, [text]);
  button.classList.add(hud.modeButton);

  return button;
}

function panelLabel(text: string): HTMLElement {
  const label = htmlElement("b", {}, [text]);
  label.classList.add(hud.panelHeadingLabel);
  return label;
}

function panelHeading(children: readonly (Node | string)[]): HTMLDivElement {
  const heading = htmlElement("div", {}, children);
  heading.classList.add(hud.panelHeading);

  return heading;
}

function zoomButton(id: string, label: string, text: string): HTMLButtonElement {
  const button = htmlElement("button", { id, "aria-label": label }, [text]);
  button.classList.add(hud.zoomButton);

  return button;
}
