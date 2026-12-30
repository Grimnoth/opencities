import * as THREE from "three";
import { OPENED } from "./paved.ts";
import type { Ground } from "./hills.ts";
import type { Corners, Point } from "./rails.ts";

/** Tracks in a cutting: the opening in the ground, its walls, and the mouths of tunnels. */

/** The room beside a track, over its rails in a tunnel, and what a train needs at least. The thickness of a roof and of a wall, and how high a wall stands over the street. */
export const APART = 2.3;
/** Tracks in a cutting this near to each other have no walls or ground between them. */
export const BASIN = 12;
export const SLAB = 0.6;
/** How far a tunnel's wall goes on past its end, in meters, where the track beside it is drawn a little farther. */
const PAST = 8;
const HEADROOM = 4.8, LEAST = 4, THICK = 0.3, PARAPET = 0.9, WALL = 18, EARTH = 19;
/** How far the light of day reaches into a tunnel, in meters. */
export const LIGHT = 32;
/** What a corner belongs to, and in its fraction how dark it is there, from 0 to 1. */
export const dim = (kind: number, dark: number) => kind + 0.45 * Math.max(0, Math.min(1, dark));
/** How far a track's bed lies below the highest ground across it, or 0. */
export const sunken = (ground: Ground, p: Point, [u, v]: number[]) => Math.max(0, Math.max(ground(p.x, p.z), ground(p.x + u * 1.9, p.z + v * 1.9), ground(p.x - u * 1.9, p.z - v * 1.9)) - p.y + 0.2);

/** How high the underside of a roof is over rails at `y`, with the ground at `land`. Under a street it is as low as it has to be. */
export const roofAt = (y: number, land: number) => { const free = land - 0.35; return Math.max(y + LEAST, Math.min(y + HEADROOM, free)); };

export type Edge = { wide: number; up: number; shared: boolean };
type Four = [number, number, number, number];
type Piece = { line: Point[]; edges: [Edge, Edge][]; sides: number[][]; mouths?: [boolean, boolean]; dark: number[] };

/** How dark it is along a track under a roof, which is open at its `mouths`. */
export function darkness(line: Point[], mouths: [boolean, boolean]) {
  const at = [0]; for (let i = 1; i < line.length; i++) at.push(at[i - 1] + Math.hypot(line[i].x - line[i - 1].x, line[i].z - line[i - 1].z));
  return at.map((d) => Math.min(1, Math.min(mouths[0] ? d : Infinity, mouths[1] ? at[at.length - 1] - d : Infinity) / LIGHT));
}

export function cuttings(ground: Ground, solid: (p: Point) => Corners) {
  /** The spots where the ground is open, as triangles just over it that face up. From below nothing of the ground is drawn, so there is no need to open it. */
  const lids: number[] = [];
  return {
    lids,
    add({ line, edges, sides, mouths, dark }: Piece) {
      const roofed = Boolean(mouths), n = line.length, at = [0]; for (let i = 1; i < n; i++) at.push(at[i - 1] + Math.hypot(line[i].x - line[i - 1].x, line[i].z - line[i - 1].z));
      const beside = (i: number, off: number, y: number): Point => ({ x: line[i].x + sides[i][0] * off, y, z: line[i].z + sides[i][1] * off });
      const land = (i: number, off: number) => ground(line[i].x + sides[i][0] * off, line[i].z + sides[i][1] * off);
      const wide = (i: number, way: number) => edges[i][way < 0 ? 0 : 1].wide, shared = (i: number, way: number) => edges[i][way < 0 ? 0 : 1].shared;
      const bed = line.map((p) => p.y - 0.2), under = line.map((p, i) => sunken(ground, p, sides[i]));
      /** The lowest ground over a point and halfway to the next ones, so a roof between two points stays under it as well. */
      const lowest = (i: number) => { let low = Infinity; for (const j of [i - 1, i + 1]) if (line[j]) for (const t of [0, 0.25, 0.5, 0.75]) for (const way of [-1, 0, 1]) { const [p, q] = [i, j].map((k) => beside(k, way && way * wide(k, way), 0)); low = Math.min(low, ground(p.x + (q.x - p.x) * t, p.z + (q.z - p.z) * t)); } return low; };
      const roof = line.map((p, i) => roofAt(p.y, roofed ? lowest(i) : land(i, 0)));
      /** Earth covers a roof that stands out of the ground a little, and slopes down beside it. A high one is a building of its own. */
      const earth = line.every((_, i) => [-1, 1].every((way) => roof[i] + SLAB - land(i, way * (wide(i, way) + THICK)) < 3));
      /** A lid over half the bed from one point to the next, in as many pieces as the ground needs. */
      const lid = (i: number, way: number, from = 0, to = 1) => {
        // Over a tunnel only as far as its roof stands out of the ground, or someone could look past the end of the roof.
        if (roofed && to - from > 0.1) { const half = (from + to) / 2; lid(i, way, from, half); lid(i, way, half, to); return; }
        const spot = (t: number, k: number): Point => { const p = beside(i, way * wide(i, way) * k, 0), q = beside(i + 1, way * wide(i + 1, way) * k, 0), x = p.x + (q.x - p.x) * t, z = p.z + (q.z - p.z) * t; return { x, y: ground(x, z) + 0.18, z }; };
        const mid = (from + to) / 2;
        if (to - from > 0.1 && [0, 0.5, 1].some((k) => [0.25, 0.5, 0.75].some((t) => { const a = spot(from, k).y, b = spot(to, k).y; return spot(from + (to - from) * t, k).y - a - (b - a) * t > 0.12; }))) { lid(i, way, from, mid); lid(i, way, mid, to); return; }
        if (roofed && spot(mid, 0.5).y + 0.17 > roof[i] + (roof[i + 1] - roof[i]) * mid + SLAB) return;
        const four = [spot(from, 0), spot(from, 1), spot(to, 1), spot(to, 0)]; const [a, b, c] = four, up = (b.z - a.z) * (c.x - a.x) - (b.x - a.x) * (c.z - a.z) > 0;
        for (const k of up ? [0, 1, 2, 0, 2, 3] : [0, 2, 1, 0, 3, 2]) lids.push(four[k].x, four[k].y, four[k].z);
      };
      for (let i = 0; i + 1 < n; i++) {
        const j = i + 1, v: Four = [at[i], at[j], at[j], at[i]], c = solid(line[i]), kinds = [i, j, j, i].map((k) => dim(WALL, dark[k] ?? 0)) as [number, number, number, number], none: [number, number, number, number] = [0, 0, 0, 0];
        const open = roofed ? [i, j].some((k) => land(k, 0) > bed[k] && land(k, 0) < roof[k] + 0.1) : under[i] > 0 || under[j] > 0;
        // Between its points the ground can rise over the bed a little before the cutting begins.
        if (open || (!roofed && ((under[i - 1] ?? 0) > 0 || (under[j + 1] ?? 0) > 0))) { lid(i, -1); lid(i, 1); }
        if (!roofed && !open) continue;
        for (const way of [-1, 1]) {
          const lone = !(shared(i, way) && shared(j, way)), out: [number, number, number] = [sides[i][0] * way, 0, sides[i][1] * way], back = out.map((v) => -v) as [number, number, number];
          /** An upright face along the track, `more` meters behind the edge of its bed. */
          const face = (more: number, low: number[], high: number[], normal: [number, number, number], kind: typeof kinds | number) => c.quad(beside(i, way * (wide(i, way) + more), low[0]), beside(j, way * (wide(j, way) + more), low[1]), beside(j, way * (wide(j, way) + more), high[1]), beside(i, way * (wide(i, way) + more), high[0]), normal, none, [low[0], low[1], high[1], high[0]], kind);
          const cap = (high: number[]) => c.quad(beside(i, way * wide(i, way), high[0]), beside(j, way * wide(j, way), high[1]), beside(j, way * (wide(j, way) + THICK), high[1]), beside(i, way * (wide(i, way) + THICK), high[0]), [0, 1, 0], none, none, WALL);
          const low = [bed[i] - 0.1, bed[j] - 0.1], edge = [i, j].map((k) => land(k, way * (wide(k, way) + THICK)));
          if (roofed) {
            const wide4 = [i, j, j, i].map((k) => way * wide(k, way)) as Four, over4 = [line[i].y, line[j].y, line[j].y, line[i].y];
            if (lone) c.quad(beside(i, wide4[0], low[0]), beside(j, wide4[1], low[1]), beside(j, wide4[1], roof[j]), beside(i, wide4[0], roof[i]), back, wide4, v, kinds, [low[0], low[1], roof[j], roof[i]].map((y, k) => y - over4[k]));
            // Where a wall begins between two tunnels, the one beside it sees the wall's other side, in the same dark.
            if (shared(i, way) !== shared(j, way)) { const off = way * 0.1; c.quad(beside(i, wide4[0] + off, low[0]), beside(j, wide4[1] + off, low[1]), beside(j, wide4[1] + off, roof[j]), beside(i, wide4[0] + off, roof[i]), out, wide4, v, kinds, [low[0], low[1], roof[j], roof[i]].map((y, k) => y - over4[k])); }
            c.quad(beside(i, 0, roof[i]), beside(j, 0, roof[j]), beside(j, way * wide(j, way), roof[j]), beside(i, way * wide(i, way), roof[i]), [0, -1, 0], [0, 0, wide4[1], wide4[0]], v, kinds, [roof[i], roof[j], roof[j], roof[i]].map((y, k) => y - over4[k]));
            const top = [roof[i] + SLAB, roof[j] + SLAB]; if ([i, j].every((k, m) => top[m] < Math.min(edge[m], land(k, 0)) + 0.35)) continue;
            const high = [i, j].map((k, m) => Math.max(0, top[m] - Math.min(edge[m], top[m]))), kind = earth ? EARTH : WALL, over = lone ? THICK : 0;
            c.quad(beside(i, 0, top[0]), beside(j, 0, top[1]), beside(j, way * (wide(j, way) + over), top[1]), beside(i, way * (wide(i, way) + over), top[0]), [0, 1, 0], none, none, kind);
            if (!lone) continue;
            if (!earth) { face(THICK, [edge[0] - 0.4, edge[1] - 0.4], top, out, WALL); continue; }
            const foot = [i, j].map((k, m) => { const off = way * (wide(k, way) + THICK + high[m] * 1.8 + 0.3); return beside(k, off, Math.min(top[m], land(k, off)) - 0.1); });
            c.quad(foot[0], foot[1], beside(j, way * (wide(j, way) + THICK), top[1]), beside(i, way * (wide(i, way) + THICK), top[0]), [0, 1, 0], none, none, EARTH);
          } else if (lone) {
            // The wall stands a little over the street, and is lower where the cutting begins.
            const high = [i, j].map((k, m) => Math.max(bed[k], edge[m] + PARAPET * Math.min(1, under[k] / 1.2)));
            face(0, low, high, back, WALL); cap(high); face(THICK, [edge[0] - 0.4, edge[1] - 0.4], high, out, WALL);
          }
        }
      }
      if (!mouths) return;
      for (const [k, last] of [[0, false], [n - 1, true]] as const) {
        const c = solid(line[k]), a = last ? 1 : -1, out: [number, number, number] = [sides[k][1] * a, 0, -sides[k][0] * a], across = (y: number, way: number, more: number, off = 0): Point => { const p = beside(k, way * (wide(k, way) + more), y); return { x: p.x - out[0] * off, y, z: p.z - out[2] * off }; };
        const four: [number, number, number, number] = [0, 0, 0, 0];
        if (!mouths[last ? 1 : 0]) {
          if (dark[k] < 1) continue;
          c.quad(across(bed[k] - 0.1, -1, 0), across(bed[k] - 0.1, 1, 0), across(roof[k], 1, 0), across(roof[k], -1, 0), out.map((v) => -v) as [number, number, number], four, four, dim(WALL, 1));
          // The track beside it may go on for a few meters more. Its tunnel has a wall there too, so nobody looks out between the two ends.
          for (const way of [-1, 1]) if (shared(k, way)) c.quad(across(bed[k] - 0.3, way, 0), across(bed[k] - 0.3, way, 0, -PAST), across(roof[k], way, 0, -PAST), across(roof[k], way, 0), [sides[k][0] * way, 0, sides[k][1] * way], four, four, dim(WALL, 1));
          continue;
        }
        const more = [-1, 1].map((way) => (shared(k, way) ? 0 : THICK)), top = Math.max(roof[k] + SLAB, land(k, 0), land(k, -wide(k, -1)), land(k, wide(k, 1))) + PARAPET;
        const [l, r] = more; c.quad(across(roof[k], -1, l), across(roof[k], 1, r), across(top, 1, r), across(top, -1, l), out, four, [roof[k], roof[k], top, top], WALL);
        c.quad(across(roof[k], -1, l, 0.5), across(roof[k], 1, r, 0.5), across(top, 1, r, 0.5), across(top, -1, l, 0.5), out.map((v) => -v) as [number, number, number], four, [roof[k], roof[k], top, top], WALL);
        c.quad(across(top, -1, l), across(top, 1, r), across(top, 1, r, 0.5), across(top, -1, l, 0.5), [0, 1, 0], four, four, WALL);
        // The ends of the tunnel's own walls, so no gap shows where they meet those of the cutting.
        for (const [way, m] of [[-1, l], [1, r]] as const) if (m) c.quad(across(bed[k] - 0.1, way, 0), across(bed[k] - 0.1, way, m), across(roof[k], way, m), across(roof[k], way, 0), out, four, [bed[k], bed[k], roof[k], roof[k]], WALL);
        for (const [way, m] of [[-1, l], [1, r]] as const) if (m) c.quad(across(roof[k] - 0.5, way, m), across(roof[k] - 0.5, way, m, 0.5), across(top, way, m, 0.5), across(top, way, m), [sides[k][0] * way, 0, sides[k][1] * way], four, [roof[k], roof[k], top, top], WALL);
      }
    },
  };
}

/** Opens the ground under the lids: where one can be seen, whatever was drawn there counts as far away, so what lies below shows. Those pixels keep the number `OPENED` in the stencil, so neither a shadow nor the paving of a street covers them. */
export function openGround(lids: number[], flat: boolean) {
  const shape = new THREE.BufferGeometry().setAttribute("position", new THREE.Float32BufferAttribute(lids, 3));
  const ink = (code: string, more: THREE.ShaderMaterialParameters) => new THREE.ShaderMaterial({ vertexShader: "void main() { gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }", fragmentShader: `void main() { ${code} }`, stencilWrite: true, ...more });
  // The first pass finds where a lid can be seen. On a map without hills nothing hides one yet when it is drawn. The second one takes away what was drawn there, and turns the number in the stencil around, into `OPENED`.
  const found = ink("gl_FragColor = vec4(1.0);", { colorWrite: false, depthWrite: false, depthTest: !flat, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -4, stencilRef: 255 - OPENED, stencilZPass: THREE.ReplaceStencilOp });
  const gone = ink("gl_FragColor = vec4(0.16, 0.155, 0.15, 1.0); gl_FragDepth = 1.0;", { depthFunc: THREE.AlwaysDepth, stencilFunc: THREE.EqualStencilFunc, stencilRef: 255 - OPENED, stencilZPass: THREE.InvertStencilOp });
  const made: THREE.Mesh[] = [found, gone].map((paint, i) => { const m = new THREE.Mesh(shape, paint); m.renderOrder = 6.9 + i * 0.02; m.frustumCulled = false; return m; });
  // A map without hills paints its ground without depth, so what lies below it would show everywhere.
  if (flat) {
    // Rings around the viewer, wider the farther they are. One plane that large has a depth that is off by meters close by, and hides walls and openings there.
    const rings = new THREE.BufferGeometry(), at: number[] = [0, 0, 0], index: number[] = [], AROUND = 12, wide = [2, 8, 30, 120, 500, 2_000, 8_000, 40_000];
    wide.forEach((r, k) => { for (let i = 0; i < AROUND; i++) { const turn = (i / AROUND) * Math.PI * 2, a = 1 + k * AROUND + i, b = 1 + k * AROUND + (i + 1) % AROUND; at.push(Math.cos(turn) * r, 0, -Math.sin(turn) * r); if (k) index.push(a - AROUND, a, b, a - AROUND, b, b - AROUND); else index.push(0, a, b); } });
    rings.setAttribute("position", new THREE.Float32BufferAttribute(at, 3)).setIndex(index);
    const floor = new THREE.Mesh(rings, new THREE.ShaderMaterial({ vertexShader: "void main() { gl_Position = projectionMatrix * viewMatrix * vec4(position.x + cameraPosition.x, -0.05, position.z + cameraPosition.z, 1.0); }", fragmentShader: "void main() { gl_FragColor = vec4(0.0); }", colorWrite: false, polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 4 }));
    floor.renderOrder = 6.8; floor.frustumCulled = false; made.push(floor);
  }
  return made;
}
