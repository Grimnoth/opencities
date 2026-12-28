import * as THREE from "three";
import { pairs } from "../facades.ts";
import type { Ground } from "../hills.ts";
import { inPit, type Pit } from "../pit.ts";
import type { Solid } from "../pick.ts";
import { lieOf, mirrorOf } from "./puddles.ts";
import { streetFragment, streetVertex } from "../shaders.ts";

type Road = [width: number, ...line: number[]];
export type Paths = { walk: Road[]; plazas: number[][]; cycles: Road[]; blue: Road[] };
export type Skin = { defines: Record<string, number>; uniforms: Record<string, THREE.IUniform> };
/** How far streets are drawn in detail, how far someone walks before they are drawn again, and how long each piece is. */
const REACH = 280, AGAIN = 70, STEP = 3;

/** Real streets around a person: asphalt, sidewalks, lines and crossings. The map alone has only a picture of the ground. The widths come from the map, and the markings are typical. */
export function streetsOf(scene: THREE.Scene, roads: Road[], green: number[][], ground: Ground, skin: Skin, country = false, pits: Pit[] = []) {
  const cut = inPit(pits), mirror = mirrorOf();
  // Where three or more arms meet is a crossing. A street that only changes its name isn't.
  const arms = new Map<string, { n: number; half: number }>(), key = (x: number, y: number) => `${x},${y}`;
  for (const [w, ...l] of roads) for (let i = 0; i < l.length; i += 2) {
    const k = key(l[i], l[i + 1]), a = arms.get(k) ?? { n: 0, half: 0 };
    a.n += i === 0 || i === l.length - 2 ? 1 : 2; a.half = Math.max(a.half, w / 2);
    arms.set(k, a);
  }
  const parks = green.map((g) => { const ring = pairs(g); return { ring, box: new THREE.Box2().setFromPoints(ring) }; });
  const inPark = (p: THREE.Vector2) => parks.some(({ ring, box }) => { if (!box.containsPoint(p)) return false; let is = false; for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) { const a = ring[i], b = ring[j]; if (a.y > p.y !== b.y > p.y && p.x < ((b.x - a.x) * (p.y - a.y)) / (b.y - a.y) + a.x) is = !is; } return is; });
  const mesh = (order: number, walk: number) => {
    const m = new THREE.Mesh(new THREE.BufferGeometry(), new THREE.ShaderMaterial({ defines: { ...skin.defines }, vertexShader: streetVertex, fragmentShader: streetFragment, uniforms: { ...skin.uniforms, ...mirror.uniforms, uWalk: { value: walk } }, side: THREE.DoubleSide, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -8 }));
    m.renderOrder = order; m.frustumCulled = false;
    scene.add(m);
    return m;
  };
  const sides = mesh(5.1, 1), asphalt = mesh(5.2, 0);
  const layers = [sides, asphalt];
  let paths: Paths | undefined;
  let cx = Infinity, cz = Infinity, mirrored: Solid[] | undefined;

  const build = () => {
    const sets = layers.map(() => ({ position: [] as number[], road: [] as number[], lie: [] as number[], way: [] as number[], index: [] as number[] }));
    const draw = (lines: Road[], layer: number) => {
      for (const [w, ...flat] of lines) {
        // Reject distant paths before allocating vectors for their bends.
        let near = false;
        for (let i = 0; i + 3 < flat.length; i += 2) {
          const x = flat[i] / 2 - cx, z = -flat[i + 1] / 2 - cz, dx = (flat[i + 2] - flat[i]) / 2, dz = (flat[i + 1] - flat[i + 3]) / 2;
          const t = Math.max(0, Math.min(1, -(x * dx + z * dz) / (dx * dx + dz * dz || 1)));
          if (Math.hypot(x + dx * t, z + dz * t) < REACH) { near = true; break; }
        }
        if (!near) continue;
        const line = pairs(flat);
        const meets: [number, number][] = [], points: { p: THREE.Vector2; side: THREE.Vector2; s: number; lie?: ReturnType<typeof lieOf> }[] = [];
        let s = 0;
        line.forEach((p, i) => {
          const a = layer === 1 && arms.get(key(flat[i * 2], flat[i * 2 + 1]));
          if (a && a.n > 2 && a.half >= 3 && !country) meets.push([s, a.half]);
          const next = line[i + 1], prev = line[i - 1], d = (next ?? p).clone().sub(prev ?? p), one = next ? next.clone().sub(p) : p.clone().sub(prev);
          // Corners are widened, so a bend keeps its width.
          const turn = Math.max(0.5, Math.abs(d.clone().normalize().dot(one.clone().normalize()))), side = new THREE.Vector2(-d.y, d.x).normalize().divideScalar(turn);
          points.push({ p, side, s });
          if (!next) return;
          const long = one.length(), n = Math.floor(long / STEP), square = new THREE.Vector2(-one.y, one.x).normalize();
          for (let k = 1; k <= n; k++) { const t = (k * STEP) / long; if (t < 0.98) points.push({ p: p.clone().lerp(next, t), side: square, s: s + k * STEP }); }
          s += long;
        });
        const strip = (into: (typeof sets)[number], half: number) => {
          const across = Math.max(2, Math.ceil(half / 3)) * 2;
          // Lamps stand only along streets, so nothing else has a direction.
          const long = layer === 1 && !country ? s : 0;
          let before = -1;
          for (const point of points) {
            const { p, side, s: at } = point;
            if (Math.hypot(p.x - cx, -p.y - cz) > REACH + 20) { before = -1; continue; }
            const free = meets.reduce((m, [j, h]) => Math.min(m, Math.abs(at - j) - h), 99), start = into.position.length / 3, [east, south, sunken] = (point.lie ??= lieOf(ground, p.x, -p.y)), turn = Math.hypot(side.x, side.y);
            for (let k = 0; k <= across; k++) { const u = (k / across) * 2 - 1, x = p.x + side.x * half * u, z = -(p.y + side.y * half * u); into.position.push(x, ground(x, z) + 0.03, z); into.road.push(u * half, free, w / 2, at); into.lie.push(east, south, sunken); into.way.push(side.y / turn, side.x / turn, long); }
            // A street isn't draped down the walls of a pit, whose own floor is drawn.
            const open = (...corners: number[]) => !pits.length || !corners.some((c) => cut(into.position[c * 3], into.position[c * 3 + 2]));
            if (before >= 0) for (let k = 0; k < across; k++) if (open(before + k, before + k + 1, start + k, start + k + 1)) into.index.push(before + k, before + k + 1, start + k, start + k, before + k + 1, start + k + 1);
            before = start;
          }
        };
        strip(sets[layer], w / 2);
        if (layer === 1 && !country && !inPark(line[line.length >> 1])) strip(sets[0], w / 2 + (w >= 9 ? 7 : 4));
      }
    };
    draw(roads, 1);
    if (paths) {
      draw(paths.walk, 2);
      draw(paths.cycles, 3);
      draw(paths.blue, 4);
      // A mapped pedestrian area covers its interior, not just its perimeter.
      const fill = sets[2];
      for (const flat of paths.plazas) {
        const ring = pairs(flat);
        if (!ring.some((v) => Math.hypot(v.x - cx, v.y + cz) < REACH)) continue;
        const triangles = THREE.ShapeUtils.triangulateShape(ring, []), before = fill.position.length / 3;
        for (const { x, y } of ring) {
          fill.position.push(x, ground(x, -y) + 0.03, -y);
          fill.road.push(x, 0, 0, y);
          fill.lie.push(...lieOf(ground, x, -y));
          fill.way.push(0, 0, 0);
        }
        for (const [a, b, c] of triangles) fill.index.push(before + a, before + b, before + c);
      }
    }
    layers.forEach((m, i) => {
      m.geometry.dispose();
      m.geometry = new THREE.BufferGeometry().setAttribute("position", new THREE.Float32BufferAttribute(sets[i].position, 3)).setAttribute("aRoad", new THREE.Float32BufferAttribute(sets[i].road, 4)).setAttribute("aLie", new THREE.Float32BufferAttribute(sets[i].lie, 3)).setAttribute("aWay", new THREE.Float32BufferAttribute(sets[i].way, 3)).setIndex(sets[i].index);
    });
  };
  return {
    materials: () => layers.map((m) => m.material),
    paths(data: Paths) {
      if (!paths) layers.push(mesh(5.15, 2), mesh(5.25, 3), mesh(5.3, 4));
      paths = data;
      cx = Infinity;
    },
    follow(x: number, z: number, solids: Solid[]) {
      const moved = Math.hypot(x - cx, z - cz) >= AGAIN;
      if (moved) { cx = x; cz = z; build(); }
      if (moved || solids !== mirrored) { mirrored = solids; mirror.draw(solids, cx, cz); }
    },
    dispose() { mirror.dispose(); for (const m of layers) { m.removeFromParent(); m.geometry.dispose(); m.material.dispose(); } },
  };
}
