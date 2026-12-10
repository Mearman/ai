import { abbreviations } from "../data/abbreviations.ts";
import type { CategoryKey } from "../data/categories.ts";
import { concepts } from "../data/concepts.ts";

export interface GraphNode {
  readonly id: string;
  readonly label: string;
  /** The label followed by its standard abbreviation in parentheses, when it has one. */
  readonly full: string;
  readonly area: CategoryKey;
  readonly description: string;
  /** Ids of the concepts this one needs, in source order. */
  readonly deps: readonly string[];
  /** Ids of the concepts that need this one, in the order their edges are listed. */
  readonly kids: readonly string[];
  /** Length of the longest chain of prerequisites below this concept; 0 for a root. */
  readonly depth: number;
}

export interface GraphEdge {
  /** Position in {@link Graph.edges}. */
  readonly index: number;
  /** Id of the prerequisite. */
  readonly from: string;
  /** Id of the concept that needs it. */
  readonly to: string;
}

export interface Graph {
  readonly nodes: readonly GraphNode[];
  readonly edges: readonly GraphEdge[];
  /** Nodes with every prerequisite before the nodes that need it. */
  readonly order: readonly GraphNode[];
  /** The ids and edges, which identify the graph a stored layout was computed for. */
  readonly signature: string;
  /** The node with this id; throws when there is none. */
  node: (id: string) => GraphNode;
  has: (id: string) => boolean;
  /** Every concept a concept transitively needs. */
  ancestors: (id: string) => ReadonlySet<string>;
  /** Every concept that transitively needs a concept. */
  descendants: (id: string) => ReadonlySet<string>;
}

interface MutableNode {
  id: string;
  label: string;
  full: string;
  area: CategoryKey;
  description: string;
  deps: string[];
  kids: string[];
  depth: number;
}

/** Builds the graph from the concept data. Throws on a duplicate id, a missing prerequisite or a cycle. */
export function buildGraph(): Graph {
  const built: MutableNode[] = concepts.map((concept) => {
    const abbreviation = abbreviations[concept.id];

    return {
      id: concept.id,
      label: concept.label,
      full: concept.label + (abbreviation === undefined ? "" : ` (${abbreviation})`),
      area: concept.area,
      description: concept.description,
      deps: [...concept.prerequisites],
      kids: [],
      depth: 0,
    };
  });
  const byId = new Map<string, MutableNode>();
  for (const node of built) {
    if (byId.has(node.id)) throw new Error(`dup ${node.id}`);
    byId.set(node.id, node);
  }
  const lookup = (id: string): MutableNode => {
    const node = byId.get(id);
    if (node === undefined) throw new Error(`no concept ${id}`);

    return node;
  };
  const edges: GraphEdge[] = [];
  for (const node of built) {
    for (const dep of node.deps) {
      if (!byId.has(dep)) throw new Error(`missing dep ${dep} of ${node.id}`);
      lookup(dep).kids.push(node.id);
      edges.push({ index: edges.length, from: dep, to: node.id });
    }
  }

  /* topological order with cycle check */
  const order: MutableNode[] = [];
  const state = new Map<string, 1 | 2>();
  const visit = (node: MutableNode): void => {
    const seen = state.get(node.id);
    if (seen === 2) return;
    if (seen === 1) throw new Error(`cycle at ${node.id}`);
    state.set(node.id, 1);
    for (const dep of node.deps) visit(lookup(dep));
    state.set(node.id, 2);
    order.push(node);
  };
  for (const node of built) visit(node);

  /* depth: earliest level */
  for (const node of order) {
    node.depth = node.deps.length > 0 ? 1 + Math.max(...node.deps.map((dep) => lookup(dep).depth)) : 0;
  }

  const reachCache = { deps: new Map<string, Set<string>>(), kids: new Map<string, Set<string>>() };
  const reach = (id: string, key: "deps" | "kids"): Set<string> => {
    const cache = reachCache[key];
    const cached = cache.get(id);
    if (cached !== undefined) return cached;
    const seen = new Set<string>();
    const stack = lookup(id)[key].slice();
    while (stack.length > 0) {
      const next = stack.pop();
      if (next === undefined || seen.has(next)) continue;
      seen.add(next);
      for (const further of lookup(next)[key]) stack.push(further);
    }
    cache.set(id, seen);

    return seen;
  };

  return {
    nodes: built,
    edges,
    order,
    signature: `${built.map((node) => node.id).join(",")}|${edges.map((edge) => `${edge.from}>${edge.to}`).join(",")}`,
    node: lookup,
    has: (id) => byId.has(id),
    ancestors: (id) => reach(id, "deps"),
    descendants: (id) => reach(id, "kids"),
  };
}
