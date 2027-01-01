import * as THREE from "three";
import { wireFragment, wireVertex } from "../rail-shaders.ts";
import type { Spot, Wire } from "./bird-seats.ts";
import type { World } from "./collide.ts";
import { grid, inWalkway, type Lanes } from "./furniture.ts";
import { nearby } from "./nearby.ts";
import { join, paintOf } from "./posts.ts";
import type { Roads } from "./roads.ts";
import { rod } from "./shapes.ts";
import { sidewalkWidth } from "./sidewalk-width.ts";
import type { Post } from "./things.ts";

type Material = "wood" | "steel" | "concrete" | "";
type Span = [id: string, from: number, to: number, kind: "minor_line" | "line" | "telecom", cables: number];
export type PowerFile = {
  poles: [id: string, lat: number, lon: number, kind: "pole" | "tower" | "telecom", height: number, material: Material, flags: number][];
  spans: Span[];
};
const REACH = 440, MOST = 640, SEGMENTS = 24_000;
const RADIUS = 0.16, CURB = 0.35;
type Sidewalk = (road: number, side: "left" | "right") => boolean;
const colors = { wood: "#79583e", concrete: "#aba8a0", steel: "#858b8c", "": "#827b70" };
const iron = "#747a7c";

/** A tapered lattice, in meters at its usual height. */
function tower() {
  const parts: Parameters<typeof join>[0] = [];
  for (let side = 0; side < 4; side++) {
    const point = (sign: number, y: number) => {
      const r = 2.4 - y * 0.065;
      return new THREE.Vector3(sign * r, y, r).applyAxisAngle(new THREE.Vector3(0, 1, 0), side * Math.PI / 2);
    };
    parts.push([rod(point(1, 0), point(1, 30), 0.13, 4), iron]);
    for (let y = 0; y < 30; y += 5) for (const sign of [-1, 1]) parts.push([rod(point(sign, y), point(-sign, y + 5), 0.065, 4), iron]);
  }
  return join(parts);
}

/** The middle of the cable hangs below the straight chord between the two insulators. */
function cable(a: Spot, b: Spot, sag: number) {
  const steps = Math.min(32, Math.max(6, Math.ceil(Math.hypot(b.x - a.x, b.z - a.z) / 10) * 2));
  return Array.from({ length: steps + 1 }, (_, i) => {
    const t = i / steps;
    return { x: a.x + t * (b.x - a.x), y: a.y + t * (b.y - a.y) - 4 * sag * t * (1 - t), z: a.z + t * (b.z - a.z) };
  });
}

/** Keep the position along the street, but leave the full walking band behind the pole. */
function curbside(x: number, z: number, roads: Roads, paths: Lanes | undefined, sidewalk: Sidewalk) {
  let best = Infinity, foot = { x, z };
  for (const p of roads.near(x, z, 16)) {
    const u = x - p.ax, v = z - p.az, along = u * p.dx + v * p.dz;
    if (along < 0 || along > p.long) continue;
    const across = u * p.dz - v * p.dx, gap = Math.abs(across) - p.width / 2;
    if (gap < 0) return null;
    if (gap >= best || gap > sidewalkWidth(p.width) || !sidewalk(p.road, across > 0 ? "left" : "right")) continue;
    const shift = (CURB - gap) * Math.sign(across);
    foot = { x: x + shift * p.dz, z: z - shift * p.dx };
    best = gap;
  }
  if (paths && paths.net.edge(foot.x, foot.z) < RADIUS) return null;
  if (best < Infinity && inWalkway(foot.x, foot.z, RADIUS, roads, paths)) return null;
  return foot;
}

/** Only the visible drawing supplies perches and solid posts. Wires never block flight. */
export function powerOf(scene: THREE.Scene, roads: Roads, world: Pick<World, "ground" | "fits" | "bridge">, uniforms: Record<string, THREE.IUniform>, file: PowerFile, spot: (at: [number, number]) => readonly [number, number], stand: (posts: Post[]) => void, paths?: Lanes, sidewalk: Sidewalk = () => true) {
  const counts = { wood: 0, concrete: 0, steel: 0 };
  const poles = file.poles.map(([, lat, lon, kind, height, material, flags]) => {
    const [x, z] = spot([lat, lon]);
    if (material && kind !== "tower") counts[material]++;
    return { x, z, kind, height, material, flags, turn: 0, tiers: 0, major: false };
  });
  const total = counts.wood + counts.steel + counts.concrete;
  const usual = total >= 30 ? (Object.keys(counts) as (keyof typeof counts)[]).find((k) => counts[k] > total / 2) : undefined;
  type Pole = typeof poles[number];
  // Resolve only nearby supports, without moving the points in the spatial index.
  const feet = new Map<Pole, Pole | null>();
  const placed = (p: Pole) => {
    const cached = feet.get(p);
    if (cached !== undefined) return cached;
    const at = p.kind === "tower" ? p : curbside(p.x, p.z, roads, paths, sidewalk);
    const pole = at && roads.edge(at.x, at.z) >= RADIUS ? { ...p, x: at.x, z: at.z } : null;
    feet.set(p, pole);
    return pole;
  };
  const supports = grid<Pole>(), routes = grid<{ x: number; z: number; span: Span }>();
  for (const p of poles) supports.add(p);
  const conductors = ([,,, kind, cables]: Span) => cables || (kind === "telecom" ? 1 : 3);
  for (const span of file.spans) {
    const [, i, j, kind] = span, a = poles[i], b = poles[j], dx = b.x - a.x, dz = b.z - a.z;
    for (const p of [a, b]) {
      if (!p.tiers) p.turn = Math.atan2(dx, dz);
      p.tiers = Math.max(p.tiers, Math.ceil(conductors(span) / 3));
      if (kind === "line") p.major = true;
    }
    // Include long crossings even when neither end is nearby.
    const n = Math.max(1, Math.ceil(Math.hypot(dx, dz) / 100));
    for (let k = 0; k < n; k++) routes.add({ x: a.x + dx * (k + 0.5) / n, z: a.z + dz * (k + 0.5) / n, span });
  }
  const paint = paintOf(uniforms), thread = new THREE.ShaderMaterial({ uniforms, vertexShader: wireVertex, fragmentShader: wireFragment, transparent: true, depthWrite: false });
  const pose = new THREE.Object3D(), tint = new THREE.Color();
  const make = () => {
    const posts: Post[] = [], seats = new Map<Span, Spot[]>();
    const batch = (shape: THREE.BufferGeometry, capacity = MOST) => {
      const mesh = new THREE.InstancedMesh(shape, paint, capacity);
      mesh.frustumCulled = mesh.visible = false; mesh.renderOrder = 10; mesh.count = 0;
      return mesh;
    };
    const shaft = batch(join([[new THREE.CylinderGeometry(0.105, RADIUS, 1, 8).translate(0, 0.5, 0), "#ffffff"]]));
    shaft.setColorAt(0, tint);
    const mast = batch(tower());
    const arm = batch(join([[new THREE.BoxGeometry(2.3, 0.13, 0.14).translate(0, -0.23, 0), "#65594c"],
      ...[-1, 0, 1].map((x): [THREE.BufferGeometry, string] => [new THREE.CylinderGeometry(0.065, 0.08, 0.18, 6).translate(x, -0.09, 0), "#505757"])]), MOST * 4);
    const transformer = batch(join([[new THREE.CylinderGeometry(0.32, 0.32, 0.85, 10).translate(0, 0, 0.42), iron], [new THREE.CylinderGeometry(0.36, 0.36, 0.06, 10).translate(0, 0.44, 0.42), "#aaafb0"]]));
    const lamp = batch(join([[new THREE.BoxGeometry(0.08, 0.08, 1.8).translate(0, 0, 0.9), iron], [new THREE.BoxGeometry(0.28, 0.12, 0.62).translate(0, -0.06, 1.8), "#c1c1b8", 3]]));
    const meshes = [shaft, mast, arm, transformer, lamp], position = new THREE.BufferAttribute(new Float32Array(SEGMENTS * 6), 3);
    const lines = new THREE.LineSegments(new THREE.BufferGeometry().setAttribute("position", position), thread);
    lines.frustumCulled = lines.visible = false;
    scene.add(...meshes, lines);
    return { shaft, mast, arm, transformer, lamp, posts, seats, position, used: 0,
      hide() { for (const m of meshes) m.visible = false; lines.visible = false; },
      clear() { for (const m of meshes) m.count = 0; posts.length = this.used = 0; seats.clear(); },
      show() {
        for (const m of meshes) {
          m.visible = m.count > 0; m.instanceMatrix.needsUpdate = true;
          if (m.instanceColor) m.instanceColor.needsUpdate = true;
        }
        lines.visible = this.used > 0;
        lines.geometry.setDrawRange(0, this.used);
        position.clearUpdateRanges(); position.addUpdateRange(0, this.used * 3); position.needsUpdate = true;
      },
      dispose() { for (const m of meshes) { m.removeFromParent(); m.dispose(); m.geometry.dispose(); } lines.removeFromParent(); lines.geometry.dispose(); },
    };
  };
  const put = (mesh: THREE.InstancedMesh, p: Pole, y: number, width = 1, scale = 1) => {
    pose.position.set(p.x, y, p.z); pose.rotation.y = p.turn; pose.scale.set(width, scale, 1); pose.updateMatrix();
    mesh.setMatrixAt(mesh.count++, pose.matrix);
  };
  let visible = new Map<Span, Spot[]>();
  const drawing = nearby({
    make, any: (x, z) => !supports.near(x, z, REACH).next().done || !routes.near(x, z, REACH + 50).next().done,
    *draw(page, x, z) {
      page.clear();
      const tops = new Map<Pole, number | null>();
      const top = (p: Pole) => {
        if (tops.has(p)) return tops.get(p)!;
        const y = world.ground(p.x, p.z), high = p.height || (p.kind === "tower" ? 30 : p.major ? 16 : p.kind === "telecom" ? 8 : 10);
        const okay = world.fits(p.x, y, p.z, RADIUS, high);
        const h = okay ? y + high : null;
        tops.set(p, h);
        return h;
      };
      const radius = (p: Pole) => p.kind === "tower" ? 4 : 1;
      const level = (p: Pole, h: number, tier: number) => h - (0.35 + tier * 0.85) * radius(p);
      const dist = (p: { x: number; z: number }) => (p.x - x) ** 2 + (p.z - z) ** 2;
      for (const mapped of [...supports.near(x, z, REACH)].sort((a, b) => dist(a) - dist(b))) {
        yield;
        const p = placed(mapped);
        if (!p) continue;
        const h = top(p);
        if (h === null) continue;
        if (page.posts.length >= MOST) { tops.set(p, null); continue; }
        const y = world.ground(p.x, p.z), tall = h - y;
        if (p.kind === "tower") put(page.mast, p, y, 1, tall / 30);
        else {
          page.shaft.setColorAt(page.shaft.count, tint.setStyle(colors[p.material || usual || ""], THREE.LinearSRGBColorSpace));
          put(page.shaft, p, y - 0.3, 1, tall + 0.3);
        }
        for (let i = 0; i < p.tiers; i++) put(page.arm, p, level(p, h, i), radius(p));
        if (p.flags & 1) put(page.transformer, p, h - 2);
        if (p.flags & 2) put(page.lamp, p, Math.min(y + 8, h - 1));
        page.posts.push({ x: p.x, z: p.z, r: RADIUS, tall, utility: true });
      }
      const spans = new Map<Span, number>();
      for (const p of routes.near(x, z, REACH + 50)) spans.set(p.span, Math.min(spans.get(p.span) ?? Infinity, dist(p)));
      for (const [span] of [...spans].sort((a, b) => a[1] - b[1])) {
        yield;
        const [, i, j, kind] = span, a = placed(poles[i]), b = placed(poles[j]);
        if (!a || !b) continue;
        const ha = top(a), hb = top(b);
        if (ha === null || hb === null) continue;
        const length = Math.hypot(b.x - a.x, b.z - a.z), sag = Math.min(length * 0.021, kind === "line" ? 8 : 1.8);
        const count = conductors(span), flip = Math.cos(a.turn - b.turn) < 0 ? -1 : 1;
        const pin = (p: Pole, h: number, side: number, tier: number) => ({ x: p.x + Math.cos(p.turn) * side * radius(p), z: p.z - Math.sin(p.turn) * side * radius(p), y: level(p, h, tier) });
        for (let k = 0; k < count; k++) {
          const tier = Math.floor(k / 3), side = [0, -1, 1][k % 3];
          const line = cable(pin(a, ha, side, tier), pin(b, hb, side * flip, tier), sag);
          if (page.used + (line.length - 1) * 2 > page.position.count) return;
          if (line.some(({ x, y, z }) => y < Math.max(world.ground(x, z), world.bridge(x, y + 2, z)) + 4 || !world.fits(x, y, z, 0.04, 0.1))) continue;
          for (let m = 1; m < line.length; m++) {
            const u = line[m - 1], v = line[m];
            page.position.setXYZ(page.used++, u.x, u.y, u.z);
            page.position.setXYZ(page.used++, v.x, v.y, v.z);
          }
          if (k === 0 && kind !== "line") page.seats.set(span, line);
        }
      }
    },
    done(page) { visible = page.seats; stand(page.posts); },
  });
  return {
    follow: drawing.follow,
    wires(x: number, z: number, far: number): Wire[] {
      const nearby = new Map<Span, Wire & { distance: number }>();
      for (const { span } of routes.near(x, z, far + 50)) {
        const line = visible.get(span);
        if (!line || nearby.has(span)) continue;
        const last = line.length - 1, a = line[0], b = line[last], dx = b.x - a.x, dz = b.z - a.z, length = Math.hypot(dx, dz);
        if (!length) continue;
        const t = Math.max(0, Math.min(1, ((x - a.x) * dx + (z - a.z) * dz) / (length * length)));
        const distance = Math.hypot(a.x + t * dx - x, a.z + t * dz - z);
        if (distance > far) continue;
        // Interpolate the actual drawn segments so feet touch the wire between vertices.
        nearby.set(span, { length, distance, along: t * length, yaw: Math.atan2(-dz, dx), present: () => visible.has(span),
          at(d) {
            const step = d / length * last, i = Math.min(last - 1, Math.floor(step)), u = line[i], v = line[i + 1], f = step - i;
            return { x: u.x + f * (v.x - u.x), y: u.y + f * (v.y - u.y), z: u.z + f * (v.z - u.z) };
          },
        });
      }
      return [...nearby.values()].sort((a, b) => a.distance - b.distance);
    },
    dispose() { for (const page of drawing.stop()) page.dispose(); visible.clear(); stand([]); paint.dispose(); thread.dispose(); },
  };
}
