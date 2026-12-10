/** Separates the source and target ids in a pinned edge's key. */
const EDGE_SEPARATOR = "~";

/** The names of the hash parameters that carry the view state. */
const SELECTED_PARAM = "sel";
const NODES_PARAM = "pin";
const EDGES_PARAM = "edge";

/** The pinned cards and edges. An edge is named by `edgeKey`. */
export interface Pins {
  readonly nodes: ReadonlySet<string>;
  readonly edges: ReadonlySet<string>;
}

/** What the address's fragment says: the selected card and the pinned cards and edges. */
export interface HashState {
  readonly selected: string | null;
  readonly pins: Pins;
}

/** The ids the fragment may name, in the order the fragment lists them. */
export interface KnownIds {
  readonly nodes: readonly string[];
  readonly edges: readonly string[];
}

/**
 * The key of the edge from `from` to `to`.
 * @param from - The prerequisite's id.
 * @param to - The dependant's id.
 * @returns The key that names the edge in a `Pins` and in the address.
 */
export function edgeKey(from: string, to: string): string {
  return `${from}${EDGE_SEPARATOR}${to}`;
}

/**
 * Whether the pin set has nothing pinned.
 * @param pins - The pins to test.
 * @returns True when no card and no edge is pinned.
 */
export function isEmpty(pins: Pins): boolean {
  return pins.nodes.size === 0 && pins.edges.size === 0;
}

/**
 * The set with `key` added when it was absent, or removed when it was present.
 * @param set - The set to start from, which is not changed.
 * @param key - The id or edge key to toggle.
 * @returns A new set.
 */
export function toggled(set: ReadonlySet<string>, key: string): Set<string> {
  const next = new Set(set);
  if (!next.delete(key)) next.add(key);

  return next;
}

/** The members of a comma separated parameter that are known, once each. */
function knownMembers(value: string | null, known: ReadonlySet<string>): Set<string> {
  const members = new Set<string>();
  if (value === null) return members;
  for (const member of value.split(",")) {
    if (known.has(member)) members.add(member);
  }

  return members;
}

/**
 * Reads the view state out of an address fragment. A fragment without `=` is a bare card id, which is how a
 * selected card was always written, and a fragment with parameters carries `sel`, `pin` and `edge`.
 * Anything that names an unknown card or edge is ignored.
 * @param fragment - The address's fragment, with or without the leading `#`.
 * @param known - The ids and edge keys that exist.
 * @returns The selected card and the pins the fragment names.
 */
export function parseFragment(fragment: string, known: KnownIds): HashState {
  const text = fragment.startsWith("#") ? fragment.slice(1) : fragment;
  const nodes = new Set(known.nodes);
  const none: Pins = { nodes: new Set(), edges: new Set() };
  if (!text.includes("=")) return { selected: nodes.has(text) ? text : null, pins: none };
  const params = new URLSearchParams(text);
  const selected = params.get(SELECTED_PARAM);

  return {
    selected: selected !== null && nodes.has(selected) ? selected : null,
    pins: { nodes: knownMembers(params.get(NODES_PARAM), nodes), edges: knownMembers(params.get(EDGES_PARAM), new Set(known.edges)) },
  };
}

/** The members of `order` that are in `set`, in the order of `order`. */
function inOrder(order: readonly string[], set: ReadonlySet<string>): string {
  return order.filter((key) => set.has(key)).join(",");
}

/**
 * Writes the view state as an address fragment. With nothing pinned it is the bare card id or nothing, as it
 * always was; with pins it is `sel`, `pin` and `edge` parameters, each left out when empty and each listed in
 * the graph's own order so the same state always gives the same fragment.
 * @param state - The selected card and the pins.
 * @param order - Every id and edge key, in graph order.
 * @returns The fragment without the leading `#`, or an empty string.
 */
export function serialiseFragment(state: HashState, order: KnownIds): string {
  if (isEmpty(state.pins)) return state.selected ?? "";
  const params = new URLSearchParams();
  if (state.selected !== null) params.set(SELECTED_PARAM, state.selected);
  const nodes = inOrder(order.nodes, state.pins.nodes);
  if (nodes !== "") params.set(NODES_PARAM, nodes);
  const edges = inOrder(order.edges, state.pins.edges);
  if (edges !== "") params.set(EDGES_PARAM, edges);

  /* commas and tildes need no escaping in a fragment, and left alone the address stays readable */
  return params.toString().replaceAll("%2C", ",").replaceAll("%7E", "~");
}
