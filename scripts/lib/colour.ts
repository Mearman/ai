const HEX_RADIX = 16;
const HEX_COLOUR = /^#(..)(..)(..)$/;

/**
 * The form of a six-digit hex colour that `getComputedStyle` reports, so a token from the palette can be compared with a computed colour.
 * @param hex - A colour written as `#rrggbb`.
 * @returns The colour written as `rgb(r, g, b)`.
 * @throws Error - When `hex` is not a six-digit hex colour.
 */
export function computedRgb(hex: string): string {
  const match = HEX_COLOUR.exec(hex);
  if (match === null) throw new Error(`not a six-digit hex colour: ${hex}`);

  return `rgb(${match.slice(1).map((part) => Number.parseInt(part, HEX_RADIX)).join(", ")})`;
}
