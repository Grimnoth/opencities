const holds = (r: number[], x: number, y: number) => { let c = false; for (let i = 0, j = r.length - 2; i < r.length; j = i, i += 2) if (r[i + 1] > y !== r[j + 1] > y && x < ((r[j] - r[i]) * (y - r[i + 1])) / (r[j + 1] - r[i + 1]) + r[i]) c = !c; return c; };
const boxOf = (r: number[]) => { const b = [Infinity, Infinity, -Infinity, -Infinity]; for (let i = 0; i < r.length; i += 2) { b[0] = Math.min(b[0], r[i]); b[1] = Math.min(b[1], r[i + 1]); b[2] = Math.max(b[2], r[i]); b[3] = Math.max(b[3], r[i + 1]); } return b; };
/** How many spots to try across the box that a beach and an island share. */
const TRIES = 12;

/**
 * The beaches on islands. Islands are painted after water, and would cover their sand, so these are painted once more on top.
 * The others stay below the water, because a beach around a lagoon is often drawn right across it.
 */
export function sandOnIslands(sand: number[][] = [], islands: number[][] = []) {
  const shores = islands.map((r) => [r, boxOf(r)] as const);
  return sand.filter((s) => {
    const a = boxOf(s);
    return shores.some(([r, b]) => {
      const x0 = Math.max(a[0], b[0]), y0 = Math.max(a[1], b[1]), wide = Math.min(a[2], b[2]) - x0, deep = Math.min(a[3], b[3]) - y0;
      if (wide <= 0 || deep <= 0) return false;
      for (let i = 0; i < TRIES; i++) for (let j = 0; j < TRIES; j++) { const x = x0 + ((i + 0.5) / TRIES) * wide, y = y0 + ((j + 0.5) / TRIES) * deep; if (holds(s, x, y) && holds(r, x, y)) return true; }
      return false;
    });
  });
}
