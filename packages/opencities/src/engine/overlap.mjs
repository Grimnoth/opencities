/** Each square measures longitude at its own center. The order cannot affect who is a neighbor. */
export function touch(a, b) {
  const half = (area) => area.reach / Math.cos(area.center[0] * Math.PI / 180);
  return Math.abs(a.center[0] - b.center[0]) * 111320 < a.reach + b.reach
    && Math.abs(a.center[1] - b.center[1]) * 111320 < half(a) + half(b);
}
