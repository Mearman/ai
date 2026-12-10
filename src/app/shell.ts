import { svgElement, htmlElement } from "./dom.ts";
import * as graph from "../styles/graph.css.ts";
import * as hud from "../styles/hud.css.ts";
import * as states from "../styles/states.css.ts";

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
}

const GRAPH_LABEL =
  'Layered dependency graph of machine learning and neural network concepts, with large language models as the most prevalent application. Edges point from prerequisite concepts at the top to the concepts that build on them below. Select a concept to highlight what it needs and what it unlocks.';

/** Builds the page's fixed structure inside `root` and returns handles to the parts the app drives. */
export function buildShell(root: HTMLElement): Shell {
  const svg = svgElement("svg", { role: "img", "aria-label": GRAPH_LABEL });
  svg.classList.add(graph.canvas);
  const viewport = svgElement("g", {}, svg);
  const edges = svgElement("g", {}, viewport);
  const timeline = svgElement("g", {}, viewport);
  timeline.classList.add(graph.timeline);
  const timelineAxis = svgElement("g", {}, timeline);
  const timelineEdges = svgElement("g", {}, timeline);
  const edgeHits = svgElement("g", {}, viewport);
  const nodes = svgElement("g", {}, viewport);

  const title = htmlElement("h1", {}, ["Machine learning & neural networks, from first principles"]);
  title.classList.add(hud.title);
  const search = htmlElement("input", {
    type: "search",
    placeholder: "Search concepts\u2026",
    "aria-label": "Search concepts",
    autocomplete: "off",
  });
  search.classList.add(hud.search);
  const modes = htmlElement("span", { role: "group", "aria-label": "Arrange concepts by" });
  modes.classList.add(hud.modes);
  const modeButtons = [
    modeButton("deps", "Dependencies", true),
    modeButton("time", "Timeline", false),
  ];
  modes.append(...modeButtons);
  const panelToggle = htmlElement("button", { "aria-expanded": "false" }, ["Areas"]);
  panelToggle.classList.add(hud.panelToggle);
  const areaPill = htmlElement("button", { type: "button" });
  areaPill.classList.add(hud.areaPill);
  areaPill.hidden = true;
  const bar = htmlElement("div", {}, [title, search, modes, panelToggle, areaPill]);
  bar.classList.add(hud.bar);

  const clearArea = htmlElement("button", { type: "button" }, ["Show all"]);
  clearArea.classList.add(hud.clearArea);
  clearArea.hidden = true;
  const filterHeading = panelHeading([htmlElement("b", {}, ["Filter by area"]), clearArea]);
  const legend = htmlElement("div", { role: "group", "aria-label": "Filter by area" });
  legend.classList.add(hud.legend);
  const keyHeading = panelHeading([htmlElement("b", {}, ["Colours when a concept is selected"])]);
  keyHeading.classList.add(hud.panelHeadingKey);
  const key = htmlElement("div");
  key.classList.add(hud.key);
  const panel = htmlElement("div", {}, [filterHeading, legend, keyHeading, key]);
  panel.classList.add(hud.panel);
  panel.id = "panel";
  panelToggle.setAttribute("aria-controls", panel.id);
  const hudElement = htmlElement("div", {}, [bar, panel]);
  hudElement.classList.add(hud.hud);

  const zoomIn = zoomButton("Zoom in", "+");
  const zoomOut = zoomButton("Zoom out", "\u2212");
  const zoomFit = zoomButton("Fit whole graph", "Fit");
  zoomFit.classList.add(hud.zoomFit);
  const detailLevel = htmlElement("div", { "aria-hidden": "true" });
  detailLevel.classList.add(hud.detailLevel);
  const zoom = htmlElement("div", {}, [zoomIn, zoomOut, zoomFit, detailLevel]);
  zoom.classList.add(hud.zoom);

  const labels = htmlElement("div");
  labels.classList.add(graph.labels);
  const minimapSvg = svgElement("svg", {});
  minimapSvg.classList.add(hud.minimapSvg);
  const minimap = htmlElement("div", { "aria-hidden": "true" });
  minimap.classList.add(hud.minimap);
  minimap.append(minimapSvg);

  const stage = htmlElement("div", {}, [svg, hudElement, zoom, labels, minimap]);
  stage.classList.add(graph.stage);
  const main = htmlElement("main", {}, [stage]);
  main.classList.add(graph.main);
  root.append(main);

  return {
    stage, svg, viewport, edges, timeline, timelineAxis, timelineEdges, edgeHits, nodes,
    hud: hudElement, search, modeButtons, panelToggle, areaPill, panel, clearArea, legend, key,
    zoomIn, zoomOut, zoomFit, detailLevel, labels, minimap, minimapSvg,
  };
}

function modeButton(mode: string, text: string, pressed: boolean): HTMLButtonElement {
  const button = htmlElement("button", { type: "button", "data-m": mode, "aria-pressed": String(pressed) }, [text]);
  button.classList.add(hud.modeButton);

  return button;
}

function panelHeading(children: readonly (Node | string)[]): HTMLDivElement {
  const heading = htmlElement("div", {}, children);
  heading.classList.add(hud.panelHeading);

  return heading;
}

function zoomButton(label: string, text: string): HTMLButtonElement {
  const button = htmlElement("button", { "aria-label": label }, [text]);
  button.classList.add(hud.zoomButton);

  return button;
}

export { states };
