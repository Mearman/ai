/** The element at `index`; an index outside the list is a programming error, so it throws. */
export function elementAt<T>(list: readonly T[], index: number): T {
  const value = list[index];
  if (value === undefined) throw new Error(`Index ${String(index)} is outside a list of ${String(list.length)}`);

  return value;
}
