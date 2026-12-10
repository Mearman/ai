import { optimisedRows } from "../../data/optimised-rows.ts";

/** Settings of the layout search. Every field has the default the shipped layout was computed with. */
export interface SearchOptions {
  /** Pixels of edge length that one crossing is worth. */
  readonly lambda?: number;
  /** Iterations of the slot annealing. */
  readonly anneal?: number;
  /** Seed of the annealing's pseudo-random generator. */
  readonly seed?: number;
  /** Let the search move cards between rows as well, instead of fixing the rows. */
  readonly freeRows?: boolean;
  /** The row of every concept when rows are fixed. */
  readonly rows?: Readonly<Record<string, number>>;
}

export interface ResolvedSearchOptions {
  readonly lambda: number;
  readonly anneal: number;
  readonly seed: number;
  readonly freeRows: boolean;
  readonly rows: Readonly<Record<string, number>>;
}

/** Pixels of edge length that one crossing is worth in the shipped layout. */
const DEFAULT_LAMBDA = 114;
/** Iterations of the slot annealing that computed the shipped layout. */
const DEFAULT_ANNEAL = 60000;
/** Seed of the annealing that computed the shipped layout. */
const DEFAULT_SEED = 99;

/** The search settings with the shipped layout's value for every one that is left out. */
export function resolveSearchOptions(options: SearchOptions): ResolvedSearchOptions {
  return {
    lambda: options.lambda ?? DEFAULT_LAMBDA,
    anneal: options.anneal ?? DEFAULT_ANNEAL,
    seed: options.seed ?? DEFAULT_SEED,
    freeRows: options.freeRows === true,
    rows: options.rows ?? optimisedRows,
  };
}
