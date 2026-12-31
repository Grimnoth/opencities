import * as THREE from "three";
import { lieOf } from "./puddles.ts";
import type { Ground } from "../hills.ts";
import type { Roads } from "./roads.ts";
import type { Post } from "./things.ts";

/** Half the side of an ordinary bed, the least soil that shows around a trunk, and the width of the curb stone, which stays whole. All in meters. */
const HALF = 0.84, AROUND = 0.45, STONE = 0.38;
/** An opening in the paving: its middle, the way along the street, and half its length and width. */
export type Bed = { x: number; z: number; dx: number; dz: number; along: number; across: number };

/** The square of soil around a trunk that stands in a sidewalk, or null where it doesn't. `paved` tells whether a spot is paved. */
export function bedOf(tree: Post, net: Roads, paved: (x: number, z: number) => boolean): Bed | null {
  if (!paved(tree.x, tree.z)) return null;
  let edge = Infinity, dx = 1, dz = 0, side = 1;
  for (const p of net.near(tree.x, tree.z, 12)) {
    const gap = net.away(p, tree.x, tree.z) - p.width / 2;
    if (gap < edge) { edge = gap; dx = p.dx; dz = p.dz; side = (tree.z - p.az) * dx - (tree.x - p.ax) * dz < 0 ? -1 : 1; }
  }
  if (edge < 0) return null;
  const half = Math.max(HALF, tree.r + AROUND), at = (u: number, v: number) => paved(tree.x + u * dx - v * side * dz, tree.z + u * dz + v * side * dx);
  // `u` runs along the street and `v` away from it. Each side stops where the paving does.
  const reach = (most: number, test: (d: number) => boolean) => { let d = 0; while (d + 0.12 <= most && test(d + 0.12)) d += 0.12; return d + 0.12 > most ? most : d; };
  const back = reach(Math.min(half, Math.max(0, edge - STONE)), (d) => at(0, -d)), front = reach(half, (d) => at(0, d)), left = reach(half, (d) => at(-d, 0)), right = reach(half, (d) => at(d, 0));
  if (left + right < 0.6 || back + front < 0.6) return null;
  const u = (right - left) / 2, v = ((front - back) / 2) * side;
  return { x: tree.x + u * dx - v * dz, z: tree.z + u * dz + v * dx, dx, dz, along: (left + right) / 2, across: (back + front) / 2 };
}

/** Writes the beds as squares that lie on the paving, in the form that `streetVertex` reads. */
export function bedGeometry(beds: Bed[], top: (x: number, z: number) => number, ground: Ground) {
  const n = beds.length * 4, at = new Float32Array(n * 3), axis = new Float32Array(n), road = new Int16Array(n * 3), lie = new Float32Array(n * 3), way = new Float32Array(n * 3), index = new Uint32Array(beds.length * 6);
  beds.forEach((b, i) => {
    const slope = lieOf(ground, b.x, b.z);
    [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(([s, t], k) => {
      const j = i * 4 + k, u = s * b.along, v = t * b.across, x = b.x + u * b.dx - v * b.dz, z = b.z + u * b.dz + v * b.dx;
      at.set([x, top(x, z), z], j * 3);
      axis[j] = u;
      road.set([v * 512, b.across * 512, b.along * 128], j * 3);
      lie.set(slope, j * 3);
    });
    index.set([0, 1, 2, 0, 2, 3].map((k) => i * 4 + k), i * 6);
  });
  return new THREE.BufferGeometry().setAttribute("position", new THREE.BufferAttribute(at, 3)).setAttribute("aAlong", new THREE.BufferAttribute(axis, 1)).setAttribute("aRoad", new THREE.BufferAttribute(road, 3))
    .setAttribute("aLie", new THREE.BufferAttribute(lie, 3)).setAttribute("aWay", new THREE.BufferAttribute(way, 3)).setIndex(new THREE.BufferAttribute(index, 1));
}
