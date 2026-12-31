import * as THREE from "three";
import { addTraveler } from "../beside.ts";
import type { SceneData } from "../build.ts";
import { rollOf } from "../facades.ts";
import type { Ground } from "../hills.ts";
import type { Body } from "../traffic.ts";
import { LIMIT, loadCrowd } from "./crowd.ts";
import { footpaths, type Path } from "./walks.ts";
import type { Roads } from "./roads.ts";
import type { Paths } from "./streets.ts";

// Jetpack City's street walkers, adapted to OpenCities' local street and collision
// grids. These are scenery, never participants in a live room.
export type MapData = Pick<SceneData, "water" | "islands" | "land" | "inland" | "green" | "reach">;
type Clearance = (x: number, z: number, r: number) => boolean;
type Walker = { path: Path; who: number; way: string; rest: string; speed: number; along: number; side: number; dir: number; yaw: number; distance: number; pause: number; offset: number };
const RANGE = 100, AGAIN = 16;
/** Milliseconds of each frame that looking for new walks may take. */
const SEARCH = 1;

/** Index edges by latitude so testing a sidewalk doesn't walk the whole coastline. */
export function withinRings(rings: number[][]) {
  const rows = new Map<number, Map<number[], number[]>>();
  for (const ring of rings) for (let i = 0, j = ring.length - 2; i < ring.length; j = i, i += 2) {
    const a = Math.floor(ring[i + 1] / 32), b = Math.floor(ring[j + 1] / 32);
    for (let row = Math.min(a, b); row <= Math.max(a, b); row++) {
      let list = rows.get(row);
      if (!list) rows.set(row, list = new Map());
      let edges = list.get(ring);
      if (!edges) list.set(ring, edges = []);
      edges.push(i);
    }
  }
  return (x: number, z: number) => {
    const y = -z * 2, list = rows.get(Math.floor(y / 32));
    if (!list) return false;
    for (const [ring, edges] of list) {
      let inside = false;
      for (const i of edges) {
        const j = i ? i - 2 : ring.length - 2, a = ring[i + 1], b = ring[j + 1];
        if (a > y !== b > y && x * 2 < ring[i] + (ring[j] - ring[i]) * (y - a) / (b - a)) inside = !inside;
      }
      if (inside) return true;
    }
    return false;
  };
}

const pick = (list: string[], t: number) => list[Math.floor(t * list.length)];
const rest: Record<string, string> = { walk: "standL", run: "standR", stroll: "pockets", sip: "drink", text: "read", shelter: "brolly" };

/** A fixed seed per stretch keeps the same neighbors when the view moves. */
export function residents(paths: Path[], count: number, most: number, lawn: Clearance, rain: boolean) {
  const people: Walker[] = [];
  for (const stretch of paths) {
    if (people.length >= most) break;
    // One group per ten meters, not one per road segment. Split only after
    // checking clearance so a single post doesn't empty the rest of the block.
    const groups = Math.max(1, Math.round(stretch.long / 10)), length = stretch.long / groups;
    for (let i = 0; i < groups && people.length < most; i++) {
      const x = stretch.x + stretch.dx * length * i, z = stretch.z + stretch.dz * length * i;
      place(groups === 1 ? stretch : { ...stretch, x, z, long: length, seed: rollOf(x, z) });
    }
  }
  function place(path: Path) {
    const { x, z, dx, dz, long, seed, wide } = path, random = (k: number) => rollOf(seed, k);
    const along = long * (0.25 + random(1) * 0.5), dir = random(2) < 0.5 ? 1 : -1, yaw = Math.atan2(-dx * dir, -dz * dir);
    const add = (way: string, speed: number, side: number, facing: number, mate = 0) => {
      people.push({ path, who: (Math.floor(seed * count) + mate) % count, way, rest: rest[way] ?? way, speed, along, side, dir, yaw: facing, distance: seed, pause: 0, offset: seed * 21 + mate * 3 });
    };
    const pair = wide >= 0.6 && people.length + 2 <= most;
    const k = random(3), v = random(4);
    const verge = path.verge;
    if (!rain && k < 0.4 && lawn(x + dx * along - dz * verge, z + dz * along + dx * verge, pair ? 1.4 : 0.85)) {
      add(pick(["kneesUp", "crossLegged", "lawnPhone", "lawnCup"], v), 0, verge - (pair ? 0.55 : 0), yaw - dir * 0.4);
      if (pair) add("lawnTalk", 0, verge + 0.55, yaw + dir * 0.4, 1);
    } else if (pair && k < 0.16) {
      add(rain ? "brolly" : "talk", 0, -0.6, yaw - dir * Math.PI / 2);
      add(rain ? "pockets" : pick(["folded", "standR", "drink"], v), 0, 0.6, yaw + dir * Math.PI / 2, 1);
    } else if (k < 0.28) {
      add(rain ? "brolly" : pick(["snap", "read", "drink", "standL", "pockets"], v), 0, wide * 0.7, yaw + 1.2);
    } else {
      const way = rain && v < 0.6 ? "shelter" : !rain && wide >= 0.7 && long >= 10 && v < 0.12 ? (v < 0.07 ? "leash" : "push")
        : !rain && v < 0.2 ? "run" : v < 0.32 ? "stroll" : v < 0.42 ? "sip" : v < 0.53 ? "text" : "walk";
      const speed = way === "run" ? 2.5 + random(5) * 0.8 : (way === "text" ? 0.9 : 1.1) + random(5) * 0.5;
      const together = pair && way === "walk" && random(6) < 0.35;
      const offset = way === "leash" || way === "push" ? 0 : (random(7) * 2 - 1) * wide * 0.85;
      add(way, speed, together ? -0.5 : offset, yaw);
      if (together) add("stroll", speed, 0.5, yaw, 1);
    }
  }
  return people;
}

const spotOf = ({ path, side }: Walker, along: number) => ({ x: path.x + path.dx * along - path.dz * side, z: path.z + path.dz * along + path.dx * side });

/** Pause at a kerb or in front of someone, and turn back rather than stepping into unsignaled traffic. `others` are the people nearby. */
export function advance(p: Walker, dt: number, x: number, z: number, others: Walker[] = []) {
  if (!p.speed) return p.way;
  const { path, dir } = p, margin = p.way === "leash" || p.way === "push" ? 1.6 : 0.4;
  const ahead = p.along + dir * (dt * p.speed + margin);
  const next = spotOf(p, ahead), now = spotOf(p, p.along);
  // People on walks that cross or touch. Only somebody they are getting closer to is in the way, so they can always turn and leave.
  const meets = (q: Walker) => {
    if (q.path === path) return false;
    const u = q.path, x = u.x + u.dx * q.along - u.dz * q.side, z = u.z + u.dz * q.along + u.dx * q.side, near = Math.hypot(next.x - x, next.z - z);
    return near < 0.85 && near < Math.hypot(now.x - x, now.z - z);
  };
  const blocked = Math.hypot(next.x - x, next.z - z) < 0.85 || others.some(meets);
  if (p.pause > 0 || blocked || ahead < 0 || ahead > path.long) {
    if (!p.pause) p.pause = 0.8;
    p.pause = Math.max(0, p.pause - dt);
    if (!p.pause) p.dir = -dir;
    p.yaw += dt * Math.PI / 0.8;
    return p.rest;
  }
  p.yaw = Math.atan2(-path.dx * dir, -path.dz * dir);
  p.along += dir * dt * p.speed;
  p.distance += dt * p.speed;
  return p.way;
}

export async function walkers({ url, signal, scene, map: data, roads, paths, ground, floor, clear, small, country }: { url: string; signal: AbortSignal; scene: THREE.Scene; map: MapData; roads: Roads; paths: Paths | undefined; ground: Ground; /** The ground with its paving, which their feet stand on. */ floor: Ground; clear: Clearance; small: boolean; country: boolean }) {
  const crowd = await loadCrowd(url, signal);
  if (signal.aborted) { crowd.dispose(); return null; }
  const wet = withinRings(data.water), island = withinRings(data.islands), land = !data.inland && data.land.length ? withinRings(data.land) : null;
  const green = withinRings(data.green);
  const dry = (x: number, z: number) => ((!land || land(x, z)) && !wet(x, z)) || island(x, z);
  const safe = (x: number, z: number, r: number) => Math.max(Math.abs(x), Math.abs(z)) + r < data.reach && dry(x, z) && dry(x - r, z) && dry(x + r, z) && dry(x, z - r) && dry(x, z + r) && clear(x, z, r);
  const find = footpaths(roads, paths, ground, safe, country);
  const plaza = withinRings(paths?.plazas ?? []);
  const lawn = (x: number, z: number, r: number) => {
    if (!green(x, z) || plaza(x, z) || !safe(x, z, r) || roads.edge(x, z) < r || !find.offPath(x, z, r)) return false;
    const y = ground(x, z);
    return [[r, 0], [-r, 0], [0, r], [0, -r]].every(([a, b]) => green(x + a, z + b) && Math.abs(ground(x + a, z + b) - y) < 0.12);
  };
  const matrix = new THREE.Matrix4(), most = small ? LIMIT / 2 : LIMIT;
  const view = new THREE.Frustum(), bounds = new THREE.Sphere(new THREE.Vector3(), 1.8);
  let cx = Infinity, cz = Infinity, heading = 0, raining = false, people: Walker[] = [], time = 0, search: ReturnType<typeof find.search> | null = null;
  /** Whoever is drawn now, so animals and vehicles can keep away from them. */
  const who: Body[] = [];
  addTraveler(scene, crowd.group);
  return {
    who,
    follow(at: THREE.Vector3, dt: number, rain: boolean, yaw: number, camera?: THREE.PerspectiveCamera) {
      crowd.group.visible = Math.abs(at.y - ground(at.x, at.z)) < RANGE;
      who.length = 0;
      if (!crowd.group.visible) return;
      time += dt;
      if (!search && (rain !== raining || Math.hypot(at.x - cx, at.z - cz) >= AGAIN || Math.cos(yaw - heading) < 0.7)) {
        cx = at.x; cz = at.z; raining = rain; heading = yaw;
        search = find.search(cx, cz, most * 2, camera ? yaw : undefined);
      }
      for (const until = performance.now() + SEARCH; search && performance.now() < until;) {
        const { done, value } = search.next();
        if (!done) continue;
        search = null;
        const distance = (p: Path) => Math.hypot(p.x + p.dx * p.long / 2 - cx, p.z + p.dz * p.long / 2 - cz);
        const paths = value.sort((a, b) => distance(a) - distance(b));
        // Keep people moving outside the frame, but reserve the draw budget for those in view.
        const next = residents(paths, crowd.count, most * 6, lawn, raining);
        people = next.map((p) => people.find((old) => old.path.seed === p.path.seed && old.way === p.way && old.side === p.side && old.path.long === p.path.long) ?? p);
      }
      crowd.begin();
      if (camera) view.setFromProjectionMatrix(matrix.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse));
      let drawn = 0;
      for (const p of people) {
        const pose = advance(p, dt, at.x, at.z, people);
        if (drawn >= most) continue;
        const { x, z } = spotOf(p, p.along);
        const y = floor(x, z);
        if (Math.hypot(x - at.x, y - at.y, z - at.z) > RANGE) continue;
        bounds.center.set(x, y + 1, z);
        if (camera && !view.intersectsSphere(bounds)) continue;
        drawn++;
        who.push({ x, y, z, r: 0.35 });
        matrix.makeRotationY(p.yaw).setPosition(x, y + 0.01, z);
        crowd.put(p.who, pose, time + p.offset, p.distance, matrix, camera ? camera.position.distanceTo(bounds.center) : Math.hypot(x - at.x, z - at.z));
      }
      crowd.end();
    },
    dispose: crowd.dispose,
  };
}
