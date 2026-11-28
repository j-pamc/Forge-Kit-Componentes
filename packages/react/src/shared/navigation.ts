/** Shared list navigation: find the next enabled row, wrapping around. */

export function nextEnabledIndex(
  from: number,
  delta: number,
  count: number,
  isDisabled: (index: number) => boolean
): number {
  if (count === 0) return -1;
  let index = from;
  for (let visited = 0; visited < count; visited += 1) {
    index += delta;
    if (index < 0) index = count - 1;
    else if (index >= count) index = 0;
    if (!isDisabled(index)) return index;
  }
  return -1;
}
