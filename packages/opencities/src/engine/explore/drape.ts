// Lays the paving of the streets on the ground's own shape. The ground is made of flat triangles, and paving that spans the fold between two of them would cut through it, so the ground stuck up through the asphalt. Here each triangle of paving is cut along the folds under it.
import type { Folds } from "../hills.ts";

type List = [numbers: number[], each: number];

/** Paving this close to the ground's own shape stays in one piece, in meters. It lies 0.03 m over the ground, so nothing shows through. */
const NEAR = 0.01;
/** How far off a fold still counts as on it, in parts of a square. */
const ON = 1e-4;

/** Cuts a layer of paving along the folds of the ground. A new corner keeps its height over the ground, and lies between its neighbors in all else. It stops often, so the work can go on in the next frame. `lists` holds what else a corner has, and how many numbers each. */
export function* drape({ position, index }: { position: number[]; index: number[] }, lists: List[], { plain, half, cell, small, fine }: Folds): Generator<void, void> {
  // Squares have folds along both sides, and across from the northeast to the southwest corner. For each corner: how far along the three kinds, in squares, and how high it lies over the ground.
  const kinds: number[][] = [[], [], []], [east, south, slant] = kinds, over: number[] = [], made = new Map<number, number>();
  const know = (i: number) => {
    const e = (position[i * 3] + half) / cell, s = (position[i * 3 + 2] + half) / cell;
    east.push(e); south.push(s); slant.push(e + s); over.push(NaN);
  };
  // Most corners belong to no triangle that is cut, so this is worked out only when asked.
  const lift = (i: number) => { const known = over[i]; return known === known ? known : (over[i] = position[i * 3 + 1] - plain(position[i * 3], position[i * 3 + 2])); };
  const corners = position.length / 3;
  for (let i = 0; i < corners; i++) { if (i % 3000 === 0) yield; know(i); }
  /** Two pieces that share a side get the same new corner there, so no gap opens. */
  const between = (a: number, b: number, t: number) => {
    const key = Math.min(a, b) * 0x4000000 + Math.max(a, b), known = made.get(key);
    if (known !== undefined) return known;
    const c = position.length / 3, x = position[a * 3] + (position[b * 3] - position[a * 3]) * t, z = position[a * 3 + 2] + (position[b * 3 + 2] - position[a * 3 + 2]) * t;
    position.push(x, plain(x, z) + lift(a) + (lift(b) - lift(a)) * t, z);
    know(c);
    for (const [numbers, each] of lists) for (let k = 0; k < each; k++) { const p = numbers[a * each + k]; numbers.push(p + (numbers[b * each + k] - p) * t); }
    made.set(key, c);
    return c;
  };
  /** Cuts a shape along every fold of one kind that runs under it. There are `many` folds to a square. */
  const along = (shape: number[], at: number[], many: number, pieces: number[][]) => {
    for (;;) {
      let least = Infinity, most = -Infinity;
      for (const i of shape) { const v = at[i] * many; if (v < least) least = v; if (v > most) most = v; }
      const fold = Math.floor(least + ON) + 1;
      if (most <= fold + ON) { pieces.push(shape); return; }
      const low: number[] = [], high: number[] = [];
      for (let i = 0; i < shape.length; i++) {
        const a = shape[i], b = shape[(i + 1) % shape.length], p = at[a] * many - fold, q = at[b] * many - fold;
        if (p < ON) low.push(a);
        if (p > -ON) high.push(a);
        if ((p <= -ON && q >= ON) || (p >= ON && q <= -ON)) { const c = between(a, b, p / (p - q)); low.push(c); high.push(c); }
      }
      if (low.length > 2) pieces.push(low);
      shape = high;
    }
  };
  const cut = (shape: number[], many: number) => {
    let pieces = [shape];
    for (const at of kinds) { const next: number[][] = []; for (const p of pieces) along(p, at, many, next); pieces = next; }
    return pieces;
  };
  const finer = (shape: number[]) => {
    let e = 0, s = 0;
    for (const i of shape) { e += east[i]; s += south[i]; }
    return fine!(Math.floor(e / shape.length), Math.floor(s / shape.length));
  };
  const crosses = (at: number[], a: number, b: number, c: number) => Math.max(at[a], at[b], at[c]) > Math.floor(Math.min(at[a], at[b], at[c]) + ON) + 1 + ON;
  /** How far the ground lies from a spot on a triangle's side or in its middle. */
  const off = (a: number, b: number, c: number, u: number, v: number, w: number) => {
    const A = a * 3, B = b * 3, C = c * 3;
    return Math.abs(u * (position[A + 1] - lift(a)) + v * (position[B + 1] - lift(b)) + w * (position[C + 1] - lift(c)) - plain(u * position[A] + v * position[B] + w * position[C], u * position[A + 2] + v * position[B + 2] + w * position[C + 2])) > NEAR;
  };
  const wide = (at: number[], a: number, b: number, c: number) => Math.max(at[a], at[b], at[c]) - Math.min(at[a], at[b], at[c]) > 1;
  const bends = (a: number, b: number, c: number) => {
    // A paved square can span many folds, and looking at a few spots would miss some.
    if (wide(east, a, b, c) || wide(south, a, b, c)) return true;
    for (let t = 0.25; t < 0.9; t += 0.25) if (off(a, b, c, t, 1 - t, 0) || off(a, b, c, 0, t, 1 - t) || off(a, b, c, 1 - t, 0, t)) return true;
    return off(a, b, c, 1 / 3, 1 / 3, 1 / 3);
  };
  const shapes: number[][] = [];
  for (let i = 0; i < index.length; i += 3) {
    if (i % 600 === 0) yield;
    const a = index[i], b = index[i + 1], c = index[i + 2], shape = [a, b, c];
    // Most lie on one flat piece of the ground.
    if ((!crosses(east, a, b, c) && !crosses(south, a, b, c) && !crosses(slant, a, b, c) && !(fine && finer(shape))) || !bends(a, b, c)) { shapes.push(shape); continue; }
    for (const piece of cut(shape, 1)) if (fine && finer(piece)) shapes.push(...cut(piece, cell / small)); else shapes.push(piece);
  }
  const cutAt = (a: number, b: number) => made.get(Math.min(a, b) * 0x4000000 + Math.max(a, b));
  /** All corners along a side, without its end. A side can be cut for the shape beyond it. */
  const side = (a: number, b: number, to: number[]) => {
    const c = cutAt(a, b);
    if (c === undefined) to.push(a); else { side(a, c, to); side(c, b, to); }
  };
  // The pieces take the place of their triangle in the list: where two streets overlap, the later one lies on top.
  index.length = 0;
  let done = 0;
  for (const shape of shapes) {
    if (done++ % 1000 === 0) yield;
    const n = shape.length, open = shape.findIndex((a, i) => cutAt(a, shape[(i + 1) % n]) !== undefined);
    if (open < 0) { for (let k = 2; k < n; k++) index.push(shape[0], shape[k - 1], shape[k]); continue; }
    // A neighbor has corners along this shape's sides. Meeting them all leaves no crack.
    const ring: number[] = [], middle = between(cutAt(shape[open], shape[(open + 1) % n])!, shape[(open + 2) % n], 0.5);
    shape.forEach((a, i) => side(a, shape[(i + 1) % n], ring));
    ring.forEach((a, i) => index.push(middle, a, ring[(i + 1) % ring.length]));
  }
}
