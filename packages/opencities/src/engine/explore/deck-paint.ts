import * as THREE from "three";
import type { Deck, DeckPaths } from "../hills.ts";
import type { Box } from "../own-lines.ts";
import { type Marks, markUniforms } from "../road-marks.ts";
import { streetFragment, streetVertex } from "../shaders.ts";
import { FOUR_LANES } from "../traffic.ts";
import { darkens } from "../tunnel-light.ts";
import { mirrorOf } from "./puddles.ts";
import type { Skin } from "./streets.ts";

/** As far as streets are drawn in detail, how far someone goes before they are drawn again, and how far lines end before another road joins. */
const REACH = 280, AGAIN = 70, OPEN = 3;
/** Narrower ones are paths. From LINED on they get lines: most between the two are ramps, and the place's list of one-way roads leaves those out. */
const LEAST = 5, LINED = 9;
/** How far the drawn road reaches past its width on each side. The same as in `decksOf` in hills.ts. */
const EDGE = 0.8;
/** How much sooner the paint ends, inside the walls, or it shows as a thin dark line on their outer side. Beside another raised road it doesn't, or the bare road shows between the two. */
const INSET = 0.05;
/** How far apart the spots are where that is looked up, along a road with another one near its edge, and how much higher or lower the other may be. */
const STEP = 2, LEVEL = 0.3;
/** The size of the squares in which roads side by side are looked up. */
const CELL = 30;
/** How far the paint of a road reaches under the next one, so no gap shows where two meet at an angle. */
const LAP = 0.5;
/** Which part of a straight piece of road lies in a box, from 0 to 1. */
function within(a: THREE.Vector3, b: THREE.Vector3, { x, z, tx, tz, low, high }: Box): [number, number] | null {
  const from = [(a.x - x) * tx + (a.z - z) * tz, (a.z - z) * tx - (a.x - x) * tz], to = [(b.x - x) * tx + (b.z - z) * tz, (b.z - z) * tx - (b.x - x) * tz];
  let start = 0, end = 1;
  for (const i of [0, 1]) {
    const run = to[i] - from[i];
    if (Math.abs(run) < 1e-6) { if (from[i] < low[i] || from[i] > high[i]) return null; continue; }
    const [p, q] = [(low[i] - from[i]) / run, (high[i] - from[i]) / run];
    start = Math.max(start, Math.min(p, q)); end = Math.min(end, Math.max(p, q));
  }
  return end > start ? [start, end] : null;
}

type Strip = { width: number; lined: boolean; line: THREE.Vector3[]; side: THREE.Vector3[]; at: number[]; /** Where another raised road joins, as [how far along, half of the widest]. */ meets: [at: number, half: number][]; oneWay: number };

/** The raised roads that get lines, cut a little before and after each spot where others join. */
export function stripsOf(decks: Deck[], single?: ReadonlySet<number>, paths?: DeckPaths): Strip[] {
  const key = (d: Deck, i: number) => `${d[i]},${d[i + 1]},${d[i + 2]}`, arms = new Map<string, { n: number; half: number }>();
  const own = decks.map((d, i) => d[0] >= LEAST && !paths?.[i]);
  decks.forEach((d, n) => {
    if (own[n]) for (let i = 1; i < d.length; i += 3) {
      const k = key(d, i), a = arms.get(k) ?? { n: 0, half: 0 };
      a.n += i === 1 || i === d.length - 3 ? 1 : 2; a.half = Math.max(a.half, d[0] / 2);
      arms.set(k, a);
    }
  });
  // The list of one-way roads misses some pieces. One that only carries on from a one-way piece as wide as itself is one-way too.
  const way = new Set(decks.flatMap((d, n) => (own[n] && (single ? single.has(n) : d[0] >= FOUR_LANES) ? [n] : []))), ends = new Map<string, number[]>(), tips = (n: number) => [key(decks[n], 1), key(decks[n], decks[n].length - 3)];
  decks.forEach((d, n) => { if (own[n] && d[0] >= LINED) for (const k of tips(n)) ends.set(k, [...(ends.get(k) ?? []), n]); });
  for (const n of way) if (decks[n][0] >= LINED) for (const k of tips(n)) if (arms.get(k)!.n === 2) for (const o of ends.get(k)!) if (decks[o][0] === decks[n][0]) way.add(o);
  return decks.flatMap((d, n) => {
    if (!own[n]) return [];
    const line: THREE.Vector3[] = [], at = [0], meets: Strip["meets"] = [];
    for (let i = 1; i < d.length; i += 3) {
      line.push(new THREE.Vector3(d[i] / 2, d[i + 2] / 2, -d[i + 1] / 2));
      const j = line.length - 1, a = arms.get(key(d, i))!;
      if (j) at.push(at[j - 1] + line[j].distanceTo(line[j - 1]));
      if (a.n > 2) meets.push([at[j], a.half]);
    }
    const side = line.map((_, i) => { const t = line[Math.min(line.length - 1, i + 1)].clone().sub(line[Math.max(0, i - 1)]); return new THREE.Vector3(-t.z, 0, t.x).normalize(); });
    for (const [end, next] of [[0, 1], [line.length - 1, line.length - 2]]) if (line[next] && arms.get(key(d, 1 + 3 * end))!.n > 1) {
      const out = line[end].clone().sub(line[next]), long = out.length();
      if (long) { line[end].addScaledVector(out, LAP / long); at[end] += end ? LAP : -LAP; }
    }
    return [{ width: d[0], lined: d[0] >= LINED, line, side, at, meets, oneWay: Number(way.has(n)) }];
  });
}

type Piece = { n: number; i: number; a: THREE.Vector3; b: THREE.Vector3; half: number };

/** Finds the pieces of other raised roads that reach the edges of a piece, and says whether one of them lies at a spot. */
function besides(pieces: Piece[]) {
  const squares = new Map<string, Piece[]>();
  const around = (a: THREE.Vector3, b: THREE.Vector3, half: number) => {
    const keys: string[] = [], [x0, x1, z0, z1] = [Math.min(a.x, b.x) - half, Math.max(a.x, b.x) + half, Math.min(a.z, b.z) - half, Math.max(a.z, b.z) + half].map((v) => Math.floor(v / CELL));
    for (let x = x0; x <= x1; x++) for (let z = z0; z <= z1; z++) keys.push(`${x},${z}`);
    return keys;
  };
  for (const p of pieces) for (const k of around(p.a, p.b, p.half)) {
    const l = squares.get(k);
    if (l) l.push(p); else squares.set(k, [p]);
  }
  const reaches = (p: Piece, x: number, y: number, z: number) => {
    const dx = p.b.x - p.a.x, dz = p.b.z - p.a.z, t = Math.max(0, Math.min(1, ((x - p.a.x) * dx + (z - p.a.z) * dz) / (dx * dx + dz * dz || 1)));
    return Math.hypot(p.a.x + dx * t - x, p.a.z + dz * t - z) < p.half && Math.abs(p.a.y + (p.b.y - p.a.y) * t - y) < LEVEL;
  };
  return ({ n, a, b, half }: Piece) => {
    const near = [...new Set(around(a, b, half).flatMap((k) => squares.get(k) ?? []))].filter((p) => p.n !== n);
    return near.length ? (at: THREE.Vector3) => near.some((p) => reaches(p, at.x, at.y, at.z)) : null;
  };
}

/** Asphalt and lane lines on the raised roads around a person, in the style of the place. No crosswalks: nobody crosses there. */
export function deckPaint(scene: THREE.Scene, decks: Deck[], skin: Skin, marks: Marks, { single, paths, ownLines = [] }: { single?: ReadonlySet<number>; paths?: DeckPaths; ownLines?: Box[] } = {}) {
  const strips = stripsOf(decks, single, paths), mirror = mirrorOf(true);
  // The offset has no slope factor: that would pull the paint through the walls beside it, by two pixels at any distance.
  // Openings in the ground are far below, so they cut nothing here. Puddles up here mirror no lamps, as on a phone.
  const { PITS: _, PIT_BOXES: __, TUNNELS: ___, ...defines } = skin.defines as Record<string, unknown>;
  const mesh = new THREE.Mesh(new THREE.BufferGeometry(), new THREE.ShaderMaterial({ defines: { ...defines, ...darkens(skin.uniforms), SMALL: 1, RAISED: 1 }, vertexShader: streetVertex, fragmentShader: streetFragment, side: THREE.DoubleSide, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: 0, polygonOffsetUnits: -8,
    uniforms: { ...skin.uniforms, ...mirror.uniforms, ...markUniforms(marks), uWalk: { value: 0 }, uSett: { value: new THREE.Vector2(1, 1) }, uSettDark: { value: new THREE.Vector3() }, uSettLight: { value: new THREE.Vector3() } } }));
  mesh.renderOrder = 5.2; mesh.frustumCulled = false; mesh.visible = false;
  scene.add(mesh);
  let cx = Infinity, cz = Infinity;
  const build = () => {
    const position: number[] = [], along: number[] = [], road: number[] = [], lie: number[] = [], mark: number[] = [], index: number[] = [], near = new THREE.Line3(), here = new THREE.Vector3(), spot = new THREE.Vector3();
    const pieces = strips.flatMap(({ width, line, at }, n) => line.slice(1).flatMap((b, i): Piece[] => {
      const a = line[i];
      near.set(a, b).closestPointToPoint(here.set(cx, (a.y + b.y) / 2, cz), true, spot);
      return at[i + 1] === at[i] || Math.hypot(spot.x - cx, spot.z - cz) > REACH ? [] : [{ n, i, a, b, half: width / 2 + EDGE }];
    })), beside = besides(pieces);
    for (const piece of pieces) {
      const { n, i, a, b, half } = piece, { width, lined, side, at, meets, oneWay } = strips[n], long = at[i + 1] - at[i];
      // Lines stop where others join, so the piece is cut there. In between it is flat, as the road below it is.
      const cuts = [0, long];
      for (const [m, half] of meets) for (const s of [m - half - OPEN, m - half - OPEN + 0.1, m + half + OPEN - 0.1, m + half + OPEN]) if (s > at[i] && s < at[i + 1]) cuts.push(s - at[i]);
      const bare = lined ? ownLines.flatMap((box) => { const part = within(a, b, box); return part ? [[part[0] * long, part[1] * long]] : []; }) : [];
      for (const [from, to] of bare) for (const s of [from - 0.1, from, to, to + 0.1]) if (s > 0 && s < long) cuts.push(s);
      const other = beside(piece);
      if (other) for (let s = STEP; s < long; s += STEP) cuts.push(s);
      cuts.sort((p, q) => p - q);
      const flat = Math.hypot(b.x - a.x, b.z - a.z) || 1, grade = (b.y - a.y) / flat, east = (grade * (b.x - a.x)) / flat, south = (grade * (b.z - a.z)) / flat, first = position.length / 3;
      cuts.forEach((s, k) => {
        const u = s / long, open = !lined || bare.some(([from, to]) => s > from - 0.05 && s < to + 0.05) || meets.some(([m, h]) => Math.abs(at[i] + s - m) < h + OPEN - 0.05);
        for (const way of [-1, 1]) {
          const middle = spot.lerpVectors(a, b, u), out = here.lerpVectors(side[i], side[i + 1], u).multiplyScalar(way), past = out.clone().multiplyScalar(half + INSET).add(middle);
          // Just past the edge, so a road that only carries on in another piece doesn't count.
          const reach = other?.(past) ? half : half - INSET;
          position.push(middle.x + reach * out.x, middle.y + 0.03, middle.z + reach * out.z);
          along.push(at[i] + s);
          road.push(way * reach * 512, (width / 2) * 512, (open ? 6 : 99) * 128);
          lie.push(east, south, 0);
          mark.push(0, 1, oneWay);
        }
        if (k) { const v = first + 2 * k; index.push(v - 2, v - 1, v + 1, v - 2, v + 1, v); }
      });
    }
    mesh.geometry.dispose();
    mesh.visible = index.length > 0;
    mesh.geometry = new THREE.BufferGeometry()
      .setAttribute("position", new THREE.Float32BufferAttribute(position, 3)).setAttribute("aAlong", new THREE.Float32BufferAttribute(along, 1)).setAttribute("aRoad", new THREE.Float32BufferAttribute(road, 3))
      .setAttribute("aLie", new THREE.Float32BufferAttribute(lie, 3)).setAttribute("aWay", new THREE.Float32BufferAttribute(new Float32Array(position.length), 3)).setAttribute("aMark", new THREE.Int8BufferAttribute(mark, 3)).setIndex(index);
  };
  return {
    mesh,
    follow(x: number, z: number) { if (Math.hypot(x - cx, z - cz) >= AGAIN) { cx = x; cz = z; build(); } },
    dispose() { mirror.dispose(); mesh.removeFromParent(); mesh.geometry.dispose(); mesh.material.dispose(); },
  };
}
