/** The element at `index`; throws when there is none, so a broken invariant fails where it breaks. */
export function at<T>(items: readonly T[], index: number): T {
  const item = items[index];
  if (item === undefined) throw new Error(`index ${String(index)} out of range of ${String(items.length)}`);

  return item;
}
