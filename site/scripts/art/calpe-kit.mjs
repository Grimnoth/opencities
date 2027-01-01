// Tools that the drawings of Calpe share: walls with frames, arches, tiled roofs and painted letters for small buildings, and cuts in the ground.
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { groundFrom } from "../../../packages/opencities/src/builder/bridges.mjs";
import { project } from "../../../packages/opencities/src/builder/geo.mjs";
import { addLandmark } from "../../../packages/opencities/src/builder/landmark.mjs";
import { glb } from "./tools.mjs";

const { PI, ceil, cos, hypot, max, sin } = Math;

/** A place's files, its ground, and meters east and north of its center for a latitude and longitude. */
export function town(folder) {
  const read = (f) => JSON.parse(readFileSync(join(folder, f), "utf8")), map = project(read("place.json").center), up = groundFrom(read("scene.json").hills);
  return { read, ground: ([e, n]) => up([e * 2, n * 2]), flat: ([lat, lon]) => map.exact({ lat, lon }).map((v) => v / 2), spot: ([e, n]) => { const { lat, lon } = map.from([e * 2, n * 2]); return [lat, lon].map((v) => Math.round(v * 1e6) / 1e6); } };
}
/** Puts a drawing on the map. */
export async function put(folder, drawing, o) {
  const temp = mkdtempSync(join(tmpdir(), "calpe-")), file = join(temp, `${o.id}.glb`);
  try { writeFileSync(file, glb(drawing)); await addLandmark(folder, file, { credit: "OpenStreetMap contributors", license: "ODbL-1.0", source: "https://www.openstreetmap.org/copyright", ...o }, console.log); } finally { rmSync(temp, { recursive: true }); }
}

/** Letters as strokes, on a grid 4 wide and 6 high. */
const LETTERS = { "&": [[4, 0, 0.8, 4.6], [0.8, 4.6, 1.6, 6], [1.6, 6, 2.6, 4.8], [2.6, 4.8, 0, 1.6], [0, 1.6, 1.2, 0], [1.2, 0, 4, 2.4]], V: [[0, 6, 2, 0], [2, 0, 4, 6]], A: [[0, 0, 2, 6], [2, 6, 4, 0], [0.8, 2.2, 3.2, 2.2]], C: [[4, 5.2, 3, 6], [3, 6, 1, 6], [1, 6, 0, 5], [0, 5, 0, 1], [0, 1, 1, 0], [1, 0, 3, 0], [3, 0, 4, 0.8]], D: [[0, 0, 0, 6], [0, 6, 2.4, 6], [2.4, 6, 4, 4.4], [4, 4.4, 4, 1.6], [4, 1.6, 2.4, 0], [2.4, 0, 0, 0]], E: [[4, 0, 0, 0], [0, 0, 0, 6], [0, 6, 4, 6], [0, 3, 3, 3]], F: [[0, 0, 0, 6], [0, 6, 4, 6], [0, 3, 3, 3]], I: [[2, 0, 2, 6]], J: [[3.4, 6, 3.4, 1], [3.4, 1, 2.4, 0], [2.4, 0, 1, 0], [1, 0, 0, 1.2]], L: [[0, 6, 0, 0], [0, 0, 3.8, 0]], N: [[0, 0, 0, 6], [0, 6, 4, 0], [4, 0, 4, 6]], O: [[1, 0, 3, 0], [3, 0, 4, 1], [4, 1, 4, 5], [4, 5, 3, 6], [3, 6, 1, 6], [1, 6, 0, 5], [0, 5, 0, 1], [0, 1, 1, 0]], P: [[0, 0, 0, 6], [0, 6, 3, 6], [3, 6, 4, 5.2], [4, 5.2, 4, 3.6], [4, 3.6, 3, 2.8], [3, 2.8, 0, 2.8]], R: [[0, 0, 0, 6], [0, 6, 3, 6], [3, 6, 4, 5.2], [4, 5.2, 4, 3.6], [4, 3.6, 3, 2.8], [3, 2.8, 0, 2.8], [1.8, 2.8, 4, 0]], S: [[0, 0.8, 1, 0], [1, 0, 3, 0], [3, 0, 4, 1], [4, 1, 4, 2.2], [4, 2.2, 0, 3.8], [0, 3.8, 0, 5], [0, 5, 1, 6], [1, 6, 3, 6], [3, 6, 4, 5.2]] };

/** A building's own frame: `u` runs along `turn` (radians, counterclockwise from east) from `at`, `v` to its left, and `y` up from the model's foot. */
export function house(s, at, turn, o = at) {
  const e = [cos(turn), sin(turn)], P = (u, v, y) => [at[0] - o[0] + e[0] * u - e[1] * v, y, -(at[1] - o[1] + e[1] * u + e[0] * v)];
  const h = {
    P,
    block(m, u0, u1, v0, v1, y0, y1) { s.skin(m, [y0, y1].map((y) => [P(u0, v0, y), P(u1, v0, y), P(u1, v1, y), P(u0, v1, y)]), { base: true }); },
    bar(m, a, b, w, t) { s.bar(m, P(...a), P(...b), w, t); },
    /** One side of a building, seen from outside: `x` runs to the right, `y` up and `d` out of the wall. `side` is left, right, front (+u) or back, and `off` its distance from the frame's line. */
    wall(side, off) {
      const Q = { left: (x, y, d) => P(-x, off + d, y), right: (x, y, d) => P(x, -off - d, y), front: (x, y, d) => P(off + d, x, y), back: (x, y, d) => P(-off - d, -x, y) }[side];
      const w = {
        Q,
        /** A flat shape, its corners counterclockwise, `d` in front of the wall, with edges back to it. */
        panel(m, ring, d) { const n = ring.length, c = [0, 1].map((j) => ring.reduce((t, p) => t + p[j], 0) / n); ring.forEach((p, i) => { const q = ring[(i + 1) % n]; s.tri(m, Q(...c, d), Q(...p, d), Q(...q, d)); if (d > 0.02) s.quad(m, Q(...p, 0), Q(...q, 0), Q(...q, d), Q(...p, d)); }); },
        rect(m, x0, x1, y0, y1, d) { w.panel(m, [[x0, y0], [x1, y0], [x1, y1], [x0, y1]], d); },
        /** An opening with an arch on top: `rise` is how much of its height is arch. */
        arch(m, x, wide, y0, y1, rise, d) { const N = 10, r = wide / 2; w.panel(m, [[x - r, y0], [x + r, y0], ...Array.from({ length: N + 1 }, (_, i) => { const a = (i / N) * PI; return [x + r * cos(a), y1 - rise + rise * sin(a)]; })], d); },
        disc(m, x, y, r, d) { w.panel(m, Array.from({ length: 16 }, (_, i) => [x + r * cos((i / 8) * PI), y + r * sin((i / 8) * PI)]), d); },
        /** Painted letters, `high` meters high, around the middle `x`. */
        write(m, text, x, y, high, d, thick = high * 0.16) { const k = high / 6, step = 5.6 * k, from = x - ([...text].length * step - 1.6 * k) / 2; [...text].forEach((c, i) => (LETTERS[c] ?? []).forEach(([a, b, f, g]) => { const at = from + i * step, [p, q] = [[at + a * k, y + b * k], [at + f * k, y + g * k]], l = hypot(q[0] - p[0], q[1] - p[1]), n = [(-(q[1] - p[1]) / l) * thick * 0.5, ((q[0] - p[0]) / l) * thick * 0.5], t = [((q[0] - p[0]) / l) * thick * 0.4, ((q[1] - p[1]) / l) * thick * 0.4]; s.quad(m, Q(p[0] - t[0] - n[0], p[1] - t[1] - n[1], d), Q(q[0] + t[0] - n[0], q[1] + t[1] - n[1], d), Q(q[0] + t[0] + n[0], q[1] + t[1] + n[1], d), Q(p[0] - t[0] + n[0], p[1] - t[1] + n[1], d)); })); },
      };
      return w;
    },
    /** One slope of a tiled roof between its low edge a-b and its high edge d-c, counterclockwise seen from above, with rows of round tiles running down it. */
    tiles(m, dark, a, b, c, d, step = 0.42) {
      const mix = (p, q, t) => p.map((v, j) => v + (q[j] - v) * t), up = (p, k) => [p[0], p[1], p[2] + k], T = (l) => l.map((p) => P(...p));
      s.quad(m, ...T([a, b, c, d])); s.quad(dark, ...T([up(a, -0.12), up(d, -0.12), up(c, -0.12), up(b, -0.12)])); s.quad(m, ...T([up(a, -0.12), up(b, -0.12), b, a])); s.quad(m, ...T([up(b, -0.12), up(c, -0.12), c, b])); s.quad(m, ...T([up(d, -0.12), up(a, -0.12), a, d]));
      const n = max(1, ceil(hypot(b[0] - a[0], b[1] - a[1]) / step)); for (let i = 0; i <= n; i++) s.bar(i % 3 ? m : dark, P(...up(mix(a, b, i / n), 0.03)), P(...up(mix(d, c, i / n), 0.03)), 0.17, 0.1);
    },
  };
  return h;
}

const PLACE = new URL("../../../places/es/calpe/place.json", import.meta.url).pathname;
/** Writes cuts into the ground in place.json, one piece of floor to a line, so nothing else in the file changes. Cuts that `own` doesn't name belong to another drawing and stay. */
export function putPits(own, pits) {
  const text = readFileSync(PLACE, "utf8"), all = [...(JSON.parse(text).pits ?? []).filter((p) => !own(p.name)), ...pits];
  const lines = `  "pits": [\n${all.map((p) => `    {\n      "name": ${JSON.stringify(p.name)},\n      "edge": ${JSON.stringify(p.edge)},\n      "floor": [\n${p.floor.map((f) => `        ${JSON.stringify(f)}`).join(",\n")}\n      ]\n    }`).join(",\n")}\n  ],\n`;
  writeFileSync(PLACE, text.replace(/ {2}"pits": \[\n[^]*?\n {2}\],\n/, "").replace('  "sources": [', () => `${lines}  "sources": [`));
}
