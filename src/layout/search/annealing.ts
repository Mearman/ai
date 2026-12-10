/** Multiplier of the linear congruential generator behind the search's pseudo-random numbers. */
const LCG_MULTIPLIER = 1664525;
/** Increment of the same generator. */
const LCG_INCREMENT = 1013904223;
/** Number of distinct values the generator's 32-bit state takes. */
const LCG_STATES = 4294967296;

/** A deterministic pseudo-random generator of numbers in [0, 1) from `seed`, so a search repeats exactly. */
export function createRandom(seed: number): () => number {
  let state = seed;

  return () => {
    state = (Math.imul(state, LCG_MULTIPLIER) + LCG_INCREMENT) >>> 0;

    return state / LCG_STATES;
  };
}

/** The temperature `progress` of the way (0 to 1) through a geometric cooling from `start` down to `end`. */
export function temperature(start: number, end: number, progress: number): number {
  return start * Math.pow(end / start, progress);
}
