import type { Point } from "./types.ts";

/** Twice the signed area of the triangle `a`, `b`, `c`: positive when `c` lies to the left of the line from `a` to `b`. */
export function orient(a: Point, b: Point, c: Point): number {
  return (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
}
