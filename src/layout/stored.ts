import { z } from "zod";
import { precomputedLayout } from "../data/precomputed-layout.ts";
import type { StoredLayout } from "./types.ts";

const pair = z.tuple([z.number(), z.number()]);

export const storedLayoutSchema = z.object({
  sig: z.string(),
  options: z.object({ lambda: z.number(), anneal: z.number(), seed: z.number(), freeRows: z.boolean() }),
  slots: z.record(z.string(), z.number()),
  rows: z.record(z.string(), z.number()),
  lanes: z.record(z.string(), pair),
  ports: z.record(z.string(), pair),
  metrics: z.record(z.string(), z.number()),
});

/** The layout search result shipped with the page, checked against its schema on load. */
export const storedLayout: StoredLayout = storedLayoutSchema.parse(precomputedLayout);
