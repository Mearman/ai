export const SVG_NS = "http://www.w3.org/2000/svg";

type Attributes = Readonly<Record<string, string | number>>;

/** Creates an SVG element with the given attributes and appends it to `parent` when one is given. */
export function svgElement<K extends keyof SVGElementTagNameMap>(
  tag: K,
  attributes: Attributes,
  parent?: Element,
): SVGElementTagNameMap[K] {
  const element = document.createElementNS(SVG_NS, tag);
  for (const [name, value] of Object.entries(attributes)) element.setAttribute(name, String(value));
  parent?.appendChild(element);

  return element;
}

/** The attributes and children (text or elements) an HTML element is created with. */
interface HtmlElementOptions {
  readonly attributes?: Attributes;
  readonly children?: readonly (Node | string)[];
}

/** Creates an HTML element with the given attributes and children (text or elements). */
export function htmlElement<K extends keyof HTMLElementTagNameMap>(
  tag: K,
  { attributes = {}, children = [] }: HtmlElementOptions = {},
): HTMLElementTagNameMap[K] {
  const element = document.createElement(tag);
  for (const [name, value] of Object.entries(attributes)) element.setAttribute(name, String(value));
  element.append(...children);

  return element;
}

/** Finds the first element matching `selector`; a missing element is a programming error, so it throws. */
export function required<E extends Element>(root: ParentNode, selector: string, type: new () => E): E {
  const found = root.querySelector(selector);
  if (!(found instanceof type)) throw new Error(`Missing ${type.name} for selector ${selector}`);

  return found;
}
