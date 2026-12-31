import * as THREE from "three";
import { cornersOf } from "./corners.ts";
import { BAY } from "./facades.ts";
import { DIRT, RUBBLE, STEEL } from "./fence.mjs";
import { FACADE } from "./shaders.ts";

/** A building's true shape: walls and roof as triangles. Corners are east, up and north in decimeters, each written as the change from the one before it. */
export type Model = {
  /** Construction outlines in half meters, so shared tiles can rebuild the yard on their own ground. */
  site?: number[][];
  /** People can walk through it, as on a bridge. */ open?: boolean; /** Other buildings stand inside its outline, as within a city wall, so only the shape itself can be tapped. */ hollow?: boolean; /** Ways through it on foot, such as a gate under a wall: how wide and how high above the street, then the two ends, all in decimeters. */ gates?: [width: number, height: number, ax: number, ay: number, bx: number, by: number][]; /** A detailed version waits in the `near` folder: how far east and north of the center its own spot is, in decimeters. */ near?: [east: number, north: number]; name?: string; id?: string; /** The houses of a row, to tap one by one: each with its map id, how high it is, and its outline as east and north, all in decimeters. */ houses?: [id: string, high: number, ...ring: number[]][]; /** The street, in decimeters. */ foot: number; corners: number[]; faces: [color: string, kind: keyof typeof KINDS, ...corner: number[]][] };
/** Plain walls have no windows, lit ones glow warmly after dark, and flood ones stand in white floodlight. */
const KINDS = { plain: FACADE.plain, windows: FACADE.punched, glass: FACADE.glass, stone: FACADE.piers, bands: FACADE.ribbon, lit: FACADE.lit, flood: FACADE.flood } as const;
/** Stands where a roof has 0 on what lies on the ground of a building site, so snow treats it as ground. `buildingFragment` reads it. */
const YARD = -2, LYING = new Set<string>([DIRT, STEEL, ...RUBBLE]);
/** Faces that meet more gently than this share their light, so domes look round. */
const GENTLE = Math.cos((38 * Math.PI) / 180);

const BARE = [-1, -1, -1];

export function modelGeometry(models: Model[], known: (id: string | 0) => number, numbers = models.map((_, i) => i), packed = false) {
  const all = cornersOf({ position: 3, normal: 3, aWall: 2, aBuild: 4, aPaint: 3 }, 24);
  models.forEach(({ id, site, foot, corners, faces }, index) => {
    // Plain numbers instead of vectors, because a detailed landmark has thousands of corners and the opening view waits for them.
    const at = new Float64Array(corners.length), sum = [0, 0, 0];
    let high = 0, count = 0;
    for (let i = 0; i < corners.length; i += 3) {
      for (let j = 0; j < 3; j++) sum[j] += corners[i + j];
      at[i] = sum[0] / 10;
      at[i + 1] = sum[1] / 10;
      at[i + 2] = -sum[2] / 10;
      high = Math.max(high, at[i + 1]);
    }
    for (const face of faces) count += (face.length - 2) / 3;
    const street = foot / 10, tall = high - street;
    /** Which way each triangle faces, as long as twice its area, and how long that is. */
    const out = new Float64Array(count * 3), long = new Float64Array(count);
    /** The triangles around each corner: those of corner `v` are in `around` from `first[v]` to `first[v + 1]`. */
    const first = new Uint32Array(corners.length / 3 + 1), around = new Uint32Array(count * 3);
    let t = 0;
    for (const face of faces) for (let i = 2; i < face.length; i += 3, t++) {
      const a = (face[i] as number) * 3, b = (face[i + 1] as number) * 3, c = (face[i + 2] as number) * 3;
      const ux = at[b] - at[a], uy = at[b + 1] - at[a + 1], uz = at[b + 2] - at[a + 2], vx = at[c] - at[a], vy = at[c + 1] - at[a + 1], vz = at[c + 2] - at[a + 2];
      const x = uy * vz - uz * vy, y = uz * vx - ux * vz, z = ux * vy - uy * vx;
      out[t * 3] = x; out[t * 3 + 1] = y; out[t * 3 + 2] = z;
      long[t] = Math.sqrt(x * x + y * y + z * z);
      first[a / 3 + 1]++; first[b / 3 + 1]++; first[c / 3 + 1]++;
    }
    for (let v = 1; v < first.length; v++) first[v] += first[v - 1];
    const next = first.slice();
    t = 0;
    for (const face of faces) for (let i = 2; i < face.length; i++) around[next[face[i] as number]++] = Math.floor((t++) / 3);
    t = 0;
    for (const face of faces) {
      const [color, kind] = face, yard = site && LYING.has(color), tint = color ? new THREE.Color(color).toArray() : BARE, facade = KINDS[kind], about = [11 + (numbers[index] % 89), known(id ?? 0), facade, tall];
      for (let i = 2; i < face.length; i += 3, t++) {
        const one = 1 / (long[t] || 1), nx = out[t * 3] * one, ny = out[t * 3 + 1] * one, nz = out[t * 3 + 2] * one;
        // A flat roof over windows shows the aerial photo.
        const paint = ny > 0.95 && facade < FACADE.plain ? BARE : tint, side = Math.max(0.2, Math.hypot(nx, nz));
        for (let j = 0; j < 3; j++) {
          const v = face[i + j] as number, x = at[v * 3], y = at[v * 3 + 1], z = at[v * 3 + 2];
          let sx = 0, sy = 0, sz = 0;
          for (let k = first[v]; k < first[v + 1]; k++) {
            const o = around[k], ox = out[o * 3], oy = out[o * 3 + 1], oz = out[o * 3 + 2];
            if (ox * nx + oy * ny + oz * nz > GENTLE * long[o]) { sx += ox; sy += oy; sz += oz; }
          }
          const soft = 1 / (Math.sqrt(sx * sx + sy * sy + sz * sz) || 1);
          // Windows are counted along the wall. Anything that faces the sky is a roof.
          if (ny > 0.25) all.put(x, y, z, sx * soft, sy * soft, sz * soft, yard ? YARD : 0, -1, about, paint);
          else all.put(x, y, z, sx * soft, sy * soft, sz * soft, (x * nz - z * nx) / side / (BAY[facade] ?? 3), Math.max(0, y - street), about, paint);
        }
      }
    }
  });
  return all.done(packed);
}
