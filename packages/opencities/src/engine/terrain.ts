import * as THREE from "three";
import type { Ground, Hills } from "./hills.ts";

export const PATCH_CELLS = 32;
const COARSE_STEP = 4;
const MAX_FINE = 9;
/** Level ground is drawn in blocks of this many cells, an even number. The open sea was two thirds of Santorini's ground, and its corners went to the graphics chip in one piece of 17 MB, which held up the first picture for 0.2 s. */
const LEVEL = 16;
const LEFT_OUT = 0xffffffff;

type Bounds = { x0: number; z0: number; x1: number; z1: number };
type Point = { x: number; z: number };

const geometryOf = (positions: Float32Array, normals: Float32Array, indices: Uint16Array | Uint32Array) =>
  new THREE.BufferGeometry()
    .setAttribute("position", new THREE.BufferAttribute(positions, 3))
    .setAttribute("normal", new THREE.BufferAttribute(normals, 3))
    .setIndex(new THREE.BufferAttribute(indices, 1));

export function terrainGrid({ half, across, fine }: Hills, heights: Float32Array, finer?: Map<number, Float32Array>) {
  const last = across - 1, cell = (2 * half) / last;
  const at = (i: number, j: number) => heights[Math.min(last, Math.max(0, j)) * across + Math.min(last, Math.max(0, i))];
  const vertex = (position: Float32Array | number[], normal: Float32Array | number[], k: number, i: number, j: number) => {
    position[k] = i * cell - half;
    position[k + 1] = at(i, j);
    position[k + 2] = j * cell - half;
    const x = at(i - 1, j) - at(i + 1, j), z = at(i, j - 1) - at(i, j + 1), long = Math.sqrt(x * x + 4 * cell * cell + z * z);
    normal[k] = x / long;
    normal[k + 1] = 2 * cell / long;
    normal[k + 2] = z / long;
  };

  function exact({ x0, z0, x1, z1 }: Bounds, compact = false) {
    const width = x1 - x0 + 1, depth = z1 - z0 + 1, n = fine?.across ?? 1, w = n + 1;
    const inside: [number, number][] = [];
    if (finer?.size) for (let j = z0; j < z1; j++) for (let i = x0; i < x1; i++) if (finer.has(j * across + i)) inside.push([i, j]);
    // A level block looks the same as a fan from its middle. It keeps every corner on its edge, so no gap opens beside it. One cell more on each side has to be level too, or the light would change.
    const blocks: [number, number][] = [], inBlock = new Uint8Array((width - 1) * (depth - 1));
    for (let z = 0; z + LEVEL < depth; z += LEVEL) for (let x = 0; x + LEVEL < width; x += LEVEL) {
      const up = at(x0 + x, z0 + z);
      let level = true;
      for (let j = z - 1; level && j <= z + LEVEL + 1; j++) for (let i = x - 1; level && i <= x + LEVEL + 1; i++) level = at(x0 + i, z0 + j) === up && !finer?.has((z0 + j) * across + x0 + i);
      if (!level) continue;
      blocks.push([x, z]);
      for (let j = z; j < z + LEVEL; j++) inBlock.fill(1, j * (width - 1) + x, j * (width - 1) + x + LEVEL);
    }
    /** Where each corner of the grid went, once some are left out. */
    const place = blocks.length ? new Uint32Array(width * depth) : null, spare = blocks.length * ((LEVEL - 1) ** 2 - 1);
    if (place) {
      for (const [x, z] of blocks) {
        for (let j = z + 1; j < z + LEVEL; j++) place.fill(1, j * width + x + 1, j * width + x + LEVEL);
        place[(z + LEVEL / 2) * width + x + LEVEL / 2] = 0;
      }
      for (let c = 0, n = 0; c < place.length; c++) place[c] = place[c] ? LEFT_OUT : n++;
    }
    const corners = width * depth - spare + inside.length * w * w;
    const positions = new Float32Array(corners * 3), normals = new Float32Array(positions.length);
    const indices = new (compact && corners < 65536 ? Uint16Array : Uint32Array)(((width - 1) * (depth - 1) - blocks.length * (LEVEL ** 2 - LEVEL * 2) + inside.length * (n * n - 1)) * 6);
    let k = 0, next = width * depth - spare;
    for (let j = 0; j < depth; j++) for (let i = 0; i < width; i++) {
      const c = j * width + i, a = place ? place[c] : c;
      if (a === LEFT_OUT) continue;
      vertex(positions, normals, a * 3, x0 + i, z0 + j);
      if (i + 1 === width || j + 1 === depth || inBlock[j * (width - 1) + i] || finer?.has((z0 + j) * across + x0 + i)) continue;
      const b = a + 1, d = place ? place[c + width] : c + width, e = d + 1;
      indices[k++] = a;
      indices[k++] = d;
      indices[k++] = b;
      indices[k++] = b;
      indices[k++] = d;
      indices[k++] = e;
    }
    for (const [x, z] of blocks) {
      const ring: number[] = [], corner = (i: number, j: number) => place![(z + j) * width + x + i], middle = corner(LEVEL / 2, LEVEL / 2);
      for (let t = 0; t < LEVEL; t++) ring.push(corner(0, t));
      for (let t = 0; t < LEVEL; t++) ring.push(corner(t, LEVEL));
      for (let t = LEVEL; t > 0; t--) ring.push(corner(LEVEL, t));
      for (let t = LEVEL; t > 0; t--) ring.push(corner(t, 0));
      ring.forEach((c, t) => { indices[k++] = middle; indices[k++] = c; indices[k++] = ring[(t + 1) % ring.length]; });
    }
    const small = cell / n;
    // A corner beside finer ground takes its light from the finer heights, or a riverbank one square away would darken the water.
    const step = (i: number, j: number, di: number, dj: number) => {
      const key = (dj < 0 ? j - 1 : j) * across + (di < 0 ? i - 1 : i);
      const first = finer!.get(key), along = di < 0 || dj < 0 ? n - 1 : 1;
      if (first) return first[di ? along : along * w];
      const second = finer!.get(key - (di ? across : 1));
      if (second) return second[di ? n * w + along : along * w + n];
      return at(i, j) + (at(i + di, j + dj) - at(i, j)) / n;
    };
    const lit = new Set(inside.flatMap(([i, j]) => [j * across + i, j * across + i + 1, (j + 1) * across + i, (j + 1) * across + i + 1]));
    for (const c of lit) {
      const i = c % across, j = Math.floor(c / across), own = (j - z0) * width + i - x0, p = (place ? place[own] : own) * 3, x = step(i, j, -1, 0) - step(i, j, 1, 0), z = step(i, j, 0, -1) - step(i, j, 0, 1), long = Math.hypot(x, 2 * small, z);
      normals[p] = x / long; normals[p + 1] = (2 * small) / long; normals[p + 2] = z / long;
    }
    for (const [i, j] of inside) {
      const square = j * across + i, own = finer!.get(square)!;
      // Heights one small step past the square come from the next one, so the light doesn't break at its sides.
      const outside = (a: number, b: number) => {
        const side = a < 0 ? -1 : a > n ? 1 : 0, down = b < 0 ? -1 : b > n ? 1 : 0, beside = finer!.get(square + side + down * across);
        if (beside) return beside[(b - down * n) * w + a - side * n];
        const u = (a - side * n) / n, v = (b - down * n) / n;
        return (at(i + side, j + down) * (1 - u) + at(i + side + 1, j + down) * u) * (1 - v) + (at(i + side, j + down + 1) * (1 - u) + at(i + side + 1, j + down + 1) * u) * v;
      };
      for (let b = 0; b < w; b++) for (let a = 0; a < w; a++) {
        const r = b * w + a, c = next + r;
        const x = (a ? own[r - 1] : outside(-1, b)) - (a < n ? own[r + 1] : outside(w, b));
        const z = (b ? own[r - w] : outside(a, -1)) - (b < n ? own[r + w] : outside(a, w));
        const long = Math.hypot(x, 2 * small, z);
        const p = c * 3;
        positions[p] = (i + a / n) * cell - half; positions[p + 1] = own[r]; positions[p + 2] = (j + b / n) * cell - half;
        normals[p] = x / long; normals[p + 1] = (2 * small) / long; normals[p + 2] = z / long;
        if (a === n || b === n) continue;
        const d = c + w;
        indices[k++] = c;
        indices[k++] = d;
        indices[k++] = c + 1;
        indices[k++] = c + 1;
        indices[k++] = d;
        indices[k++] = d + 1;
      }
      next += w * w;
    }
    return geometryOf(positions, normals, indices);
  }

  function coarse({ x0, z0, x1, z1 }: Bounds, ground: Ground) {
    const positions: number[] = [], normals: number[] = [], indices: number[] = [];
    const seen = new Map<number, number>();
    const corner = (i: number, j: number) => {
      const key = j * across + i;
      const prior = seen.get(key);
      if (prior !== undefined) return prior;
      const next = positions.length / 3;
      vertex(positions, normals, next * 3, i, j);
      seen.set(key, next);
      return next;
    };
    for (let z = z0; z < z1; z += COARSE_STEP) for (let x = x0; x < x1; x += COARSE_STEP) {
      const east = Math.min(x + COARSE_STEP, x1), south = Math.min(z + COARSE_STEP, z1);
      const a = corner(x, z), b = corner(east, z), d = corner(x, south), e = corner(east, south);
      if (x !== x0 && z !== z0 && east !== x1 && south !== z1) {
        indices.push(a, d, b, b, d, e);
        continue;
      }
      // Every perimeter sample remains on both levels of detail. Fan each
      // boundary cell toward its center so the edge segments are never skipped.
      const ring = [a];
      if (x === x0) for (let j = z + 1; j < south; j++) ring.push(corner(x, j));
      ring.push(d);
      if (south === z1) for (let i = x + 1; i < east; i++) ring.push(corner(i, south));
      ring.push(e);
      if (east === x1) for (let j = south - 1; j > z; j--) ring.push(corner(east, j));
      ring.push(b);
      if (z === z0) for (let i = east - 1; i > x; i--) ring.push(corner(i, z));
      const midX = (x + east) * cell / 2 - half, midZ = (z + south) * cell / 2 - half;
      const nx = ground(midX - cell, midZ) - ground(midX + cell, midZ);
      const nz = ground(midX, midZ - cell) - ground(midX, midZ + cell), length = Math.hypot(nx, 2 * cell, nz);
      const middle = positions.length / 3;
      positions.push(midX, ground(midX, midZ), midZ);
      normals.push(nx / length, 2 * cell / length, nz / length);
      for (let i = 0; i < ring.length; i++) indices.push(middle, ring[i], ring[(i + 1) % ring.length]);
    }
    return geometryOf(new Float32Array(positions), new Float32Array(normals), new Uint16Array(indices));
  }

  return { exact, coarse };
}

function distanceTo({ min, max }: THREE.Box3, { x, z }: Point) {
  return Math.hypot(Math.max(min.x - x, 0, x - max.x), Math.max(min.z - z, 0, z - max.z));
}

export function terrainPatches(hills: Hills, grid: ReturnType<typeof terrainGrid>, ground: Ground, material: THREE.ShaderMaterial) {
  const mesh = new THREE.Group(), last = hills.across - 1;
  const patches: { bounds: Bounds; mesh: THREE.Mesh; fine: boolean }[] = [];
  let closed = false, close = false;
  for (let z = 0; z < last; z += PATCH_CELLS) for (let x = 0; x < last; x += PATCH_CELLS) {
    const bounds = { x0: x, z0: z, x1: Math.min(last, x + PATCH_CELLS), z1: Math.min(last, z + PATCH_CELLS) };
    const geometry = grid.coarse(bounds, ground);
    geometry.computeBoundingBox();
    const patch = new THREE.Mesh(geometry, material);
    patch.renderOrder = 5;
    mesh.add(patch);
    patches.push({ bounds, mesh: patch, fine: false });
  }

  return {
    mesh,
    follow(eye: Point, target: Point, distance: number) {
      if (closed) return;
      close = distance <= (close ? 2000 : 1700);
      const radius = Math.min(780, 360 + distance / 3), wanted = new Set<number>();
      if (close) {
        const sorted = patches.map((patch, i) => {
          const box = patch.mesh.geometry.boundingBox!;
          const away = Math.min(distanceTo(box, target), distanceTo(box, eye) + 160);
          // Retain patches a little longer at the edge of the radius without
          // giving a resident neighbor priority over the ground under the target.
          return { i, away: away === 0 ? -1 : Math.max(0, away - (patch.fine ? 48 : 0)) };
        }).filter(({ away }) => away <= radius).sort((a, b) => a.away - b.away);
        for (const { i } of sorted.slice(0, MAX_FINE)) wanted.add(i);
      }
      patches.forEach((patch, i) => {
        const fine = wanted.has(i);
        if (fine === patch.fine) return;
        const g = fine ? grid.exact(patch.bounds, true) : grid.coarse(patch.bounds, ground);
        g.computeBoundingBox();
        patch.mesh.geometry.dispose();
        patch.mesh.geometry = g;
        patch.fine = fine;
      });
    },
    status() {
      let fine = 0, bytes = 0;
      for (const patch of patches) {
        fine += Number(patch.fine);
        const g = patch.mesh.geometry;
        bytes += g.index!.array.byteLength + g.attributes.position.array.byteLength + g.attributes.normal.array.byteLength;
      }
      return { fine, coarse: patches.length - fine, bytes, pending: 0 };
    },
    dispose() {
      if (closed) return;
      closed = true;
      for (const patch of patches) patch.mesh.geometry.dispose();
      patches.length = 0;
      mesh.clear();
      material.dispose();
    },
  };
}
