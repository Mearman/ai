/** The progress at which the ease turns from speeding up to slowing down. */
const EASE_MIDPOINT = 0.5;

/** The cubic's factor on the way in, and its power on the way out. */
const EASE_IN_FACTOR = 4;
const EASE_OUT_POWER = 3;

/** The weight of the cubic term in the smooth ease: `t * t * (3 - 2 * t)`. */
const SMOOTHSTEP_CUBIC_WEIGHT = 3;

/** Whether the visitor has asked for reduced motion, in which case movement is replaced by a jump. */
export function prefersReducedMotion(): boolean {
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

/** Eases a progress `u` from 0 to 1 in and out along a cubic. */
export function easeInOutCubic(u: number): number {
  return u < EASE_MIDPOINT ? EASE_IN_FACTOR * u * u * u : 1 - Math.pow(2 - 2 * u, EASE_OUT_POWER) / 2;
}

/** Eases a progress `t` from 0 to 1 along the smoothstep curve, which starts and ends flat. */
export function smoothstep(t: number): number {
  return t * t * (SMOOTHSTEP_CUBIC_WEIGHT - 2 * t);
}
