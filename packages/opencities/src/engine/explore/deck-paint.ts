import * as THREE from "three";
import type { Deck, DeckPaths } from "../hills.ts";
import type { Box } from "../own-lines.ts";
import { type Marks, markUniforms } from "../road-marks.ts";
import { streetFragment, streetVertex } from "../shaders.ts";
import { FOUR_LANES } from "../traffic.ts";
import { mirrorOf } from "./puddles.ts";
import type { Skin } from "./streets.ts";

/** As far as streets are drawn in detail, how far someone goes before they are drawn again, and how far lines end before another road joins. */
const REACH = 280, AGAIN = 70, OPEN = 3;
/** Narrower ones are paths. From LINED on they get lines: most between the two are ramps, and the place's list of one-way roads leaves those out. */
const LEAST = 5, LINED = 9;
/** How far the drawn road reaches past its width on each side. The same as in `decksOf` in hills.ts, so both lie in one plane. */
const EDGE = 0.8;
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

/** Asphalt and lane lines on the raised roads around a person, in the style of the place. No crosswalks: nobody crosses there. */
export function deckPaint(scene: THREE.Scene, decks: Deck[], skin: Skin, marks: Marks, { single, paths, ownLines = [] }: { single?: ReadonlySet<number>; paths?: DeckPaths; ownLines?: Box[] } = {}) {
  const strips = stripsOf(decks, single, paths), mirror = mirrorOf(true);
  // Openings in the ground are far below, so they cut nothing here. Puddles up here mirror no lamps, as on a phone.
  const { PITS: _, PIT_BOXES: __, TUNNELS: ___, ...defines } = skin.defines as Record<string, unknown>;
  const mesh = new THREE.Mesh(new THREE.BufferGeometry(), new THREE.ShaderMaterial({ defines: { ...defines, SMALL: 1 }, vertexShader: streetVertex, fragmentShader: streetFragment, side: THREE.DoubleSide, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -8,
    uniforms: { ...skin.uniforms, ...mirror.uniforms, ...markUniforms(marks), uWalk: { value: 0 }, uSett: { value: new THREE.Vector2(1, 1) }, uSettDark: { value: new THREE.Vector3() }, uSettLight: { value: new THREE.Vector3() } } }));
  mesh.renderOrder = 5.2; mesh.frustumCulled = false; mesh.visible = false;
  scene.add(mesh);
  let cx = Infinity, cz = Infinity;
  const build = () => {
    const position: number[] = [], along: number[] = [], road: number[] = [], lie: number[] = [], mark: number[] = [], index: number[] = [], near = new THREE.Line3(), here = new THREE.Vector3(), spot = new THREE.Vector3();
    for (const { width, lined, line, side, at, meets, oneWay } of strips) for (let i = 0; i + 1 < line.length; i++) {
      const [a, b] = [line[i], line[i + 1]], long = at[i + 1] - at[i];
      near.set(a, b).closestPointToPoint(here.set(cx, (a.y + b.y) / 2, cz), true, spot);
      if (!long || Math.hypot(spot.x - cx, spot.z - cz) > REACH) continue;
      // Lines stop where others join, so the piece is cut there. In between it is flat, as the road below it is.
      const cuts = [0, long];
      for (const [m, half] of meets) for (const s of [m - half - OPEN, m - half - OPEN + 0.1, m + half + OPEN - 0.1, m + half + OPEN]) if (s > at[i] && s < at[i + 1]) cuts.push(s - at[i]);
      const bare = lined ? ownLines.flatMap((box) => { const part = within(a, b, box); return part ? [[part[0] * long, part[1] * long]] : []; }) : [];
      for (const [from, to] of bare) for (const s of [from - 0.1, from, to, to + 0.1]) if (s > 0 && s < long) cuts.push(s);
      cuts.sort((p, q) => p - q);
      const flat = Math.hypot(b.x - a.x, b.z - a.z) || 1, grade = (b.y - a.y) / flat, east = (grade * (b.x - a.x)) / flat, south = (grade * (b.z - a.z)) / flat, first = position.length / 3, half = width / 2 + EDGE;
      cuts.forEach((s, k) => {
        const u = s / long, open = !lined || bare.some(([from, to]) => s > from - 0.05 && s < to + 0.05) || meets.some(([m, h]) => Math.abs(at[i] + s - m) < h + OPEN - 0.05);
        for (const way of [-1, 1]) {
          position.push(...[0, 1, 2].map((c) => { const [p, q] = [a, b].map((v, e) => v.getComponent(c) + way * half * side[i + e].getComponent(c)); return p + (q - p) * u + (c === 1 ? 0.03 : 0); }));
          along.push(at[i] + s);
          road.push(way * half * 512, (width / 2) * 512, (open ? 6 : 99) * 128);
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
