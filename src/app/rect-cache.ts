const cache = new WeakMap<Element, DOMRect>();
const watching = new WeakSet<Element>();

/** Made when the first rectangle is read, so that importing this module needs no browser. */
let observer: ResizeObserver | undefined;

/**
 * The rectangle of an element that holds still while the map moves (the element, the drawing, the controls, the minimap).
 * Reading a rectangle from the document forces the browser to lay the page out again whenever something was written
 * since, and a zoom writes hundreds of attributes per frame, so the rectangle is kept and read again only after the
 * element changes size or the window is resized. Never use it for an element that moves without resizing.
 */
export function cachedRect(element: Element): DOMRect {
  const known = cache.get(element);
  if (known !== undefined) return known;
  const rect = element.getBoundingClientRect();
  cache.set(element, rect);
  if (!watching.has(element)) {
    watching.add(element);
    observer ??= new ResizeObserver((entries) => {
      for (const entry of entries) cache.delete(entry.target);
    });
    observer.observe(element);
    window.addEventListener("resize", () => { cache.delete(element); });
  }

  return rect;
}
