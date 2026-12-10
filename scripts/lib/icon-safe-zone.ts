/** What {@link measureSafeZone} found in an icon. */
export interface SafeZoneReport {
  readonly width: number;
  readonly height: number;
  /** Pixels in the corner blocks that differ from the background colour. */
  readonly cornerMismatches: number;
  /** Pixels that differ from the background colour and lie outside the safe circle. */
  readonly outsideSafeZone: number;
  /** Pixels that differ from the background colour anywhere: the glyph itself. */
  readonly glyphPixels: number;
}

/** What {@link measureSafeZone} needs; plain data, because the function runs inside the page. */
export interface SafeZoneArguments {
  readonly src: string;
  readonly background: readonly [number, number, number];
  /** Largest per-channel difference that still counts as the background colour. */
  readonly tolerance: number;
  /** Radius of the safe circle as a fraction of the icon width. */
  readonly safeRadiusRatio: number;
  /** Side of the square blocks in each corner that must hold only the background colour. */
  readonly cornerBlock: number;
}

/**
 * Reads an icon image and measures where its glyph is. It runs in the browser (it is passed to
 * `page.evaluate`), so it uses nothing from this module except its own arguments and parameters.
 * @param args - The icon address, background colour and the safe-zone geometry.
 * @returns Counts of corner, outside-the-circle and glyph pixels.
 * @throws Error - When the icon cannot be fetched or decoded.
 */
export async function measureSafeZone(args: SafeZoneArguments): Promise<SafeZoneReport> {
  const response = await fetch(args.src);
  if (!response.ok) throw new Error(`Cannot fetch ${args.src}: ${String(response.status)}`);
  const bitmap = await createImageBitmap(await response.blob());
  const canvas = new OffscreenCanvas(bitmap.width, bitmap.height);
  const context = canvas.getContext("2d");
  if (context === null) throw new Error("No 2d context");
  context.drawImage(bitmap, 0, 0);
  const { data, width, height } = context.getImageData(0, 0, bitmap.width, bitmap.height);
  const channel = (index: number): number => {
    const value = data[index];
    if (value === undefined) throw new Error(`Pixel data ends before index ${String(index)}`);

    return value;
  };
  const radius = args.safeRadiusRatio * width;
  const pixelCentre = 1 / 2;
  const channels = 4;
  let cornerMismatches = 0;
  let outsideSafeZone = 0;
  let glyphPixels = 0;
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const base = (y * width + x) * channels;
      const differs = args.background.some((expected, offset) => Math.abs(channel(base + offset) - expected) > args.tolerance);
      if (!differs) continue;
      glyphPixels++;
      const inCorner = (x < args.cornerBlock || x >= width - args.cornerBlock) && (y < args.cornerBlock || y >= height - args.cornerBlock);
      if (inCorner) cornerMismatches++;
      // A pixel centre within one pixel of the circle still counts as inside, for anti-aliasing.
      if (Math.hypot(x + pixelCentre - width / 2, y + pixelCentre - height / 2) > radius + 1) outsideSafeZone++;
    }
  }

  return { width, height, cornerMismatches, outsideSafeZone, glyphPixels };
}
