// What the drawings of Santa Cruz share: a frame in meters, plates and signs, and a way to put a model on the map.
// Everything is drawn in meters east and north of HOME, on the beach between the wharf and the Boardwalk, and in meters above the sea.
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { ShapeUtils, Vector2 } from "three";
import { groundFrom } from "../../../packages/opencities/src/builder/bridges.mjs";
import { lightShape, packNear, soup } from "../../../packages/opencities/src/builder/detail.mjs";
import { project } from "../../../packages/opencities/src/builder/geo.mjs";
import { surfaceOf } from "../../../packages/opencities/src/builder/glb.mjs";
import { addToScene, saveModel } from "../../../packages/opencities/src/builder/landmark.mjs";
import { checkModel, outlinesOf } from "../../../packages/opencities/src/check.mjs";
import { glb, shape } from "./tools.mjs";

const { PI, cos, sin, hypot, abs, max, min } = Math;
export const folder = fileURLToPath(new URL("../../../places/us/santa-cruz/", import.meta.url)), HOME = [36.9625, -122.0185], KY = 111320, KX = KY * cos((HOME[0] * PI) / 180);
export const json = (f) => JSON.parse(readFileSync(`${folder}${f}`, "utf8")), tracks = JSON.parse(readFileSync(new URL("./santa-cruz-tracks.json", import.meta.url), "utf8"));
const place = json("place.json"), flat = project(place.center);
export const latlon = ([e, n]) => [HOME[0] + n / KY, HOME[1] + e / KX].map((v) => Math.round(v * 1e6) / 1e6);
export const fromLatLon = (lat, lon) => [(lon - HOME[1]) * KX, (lat - HOME[0]) * KY];
/** The map's ground, in meters above the sea. */
export const ground = (() => { const { hills } = json("scene.json"), g = groundFrom(hills); return (e, n) => { const [lat, lon] = [HOME[0] + n / KY, HOME[1] + e / KX]; return g(flat.exact({ lat, lon })) + (hills.low ?? 0); }; })();
/** The sea's height is `-low` on the map, whose own zero can lie below it. */
export const low = json("scene.json").hills.low ?? 0;
/** A frame that is turned counterclockwise by some degrees around a spot: `f(right, forward)` gives meters east and north. */
export const frame = (e, n, degrees) => { const c = cos((degrees * PI) / 180), d = sin((degrees * PI) / 180), f = (u, v) => [e + u * c - v * d, n + u * d + v * c]; f.back = (x, y) => [(x - e) * c + (y - n) * d, (y - n) * c - (x - e) * d]; f.turn = degrees; return f; };

const turning = (r) => r.reduce((t, [x, y], i) => { const [a, b] = r[(i + 1) % r.length]; return t + x * b - a * y; }, 0);
/** Strokes of the letters on signs, on a grid 4 wide and 6 high. */
const LETTERS = {
  A: "00 26 40|12 32", B: "00 06 36 45 44 33 03|33 42 41 30 00", C: "45 36 16 05 01 10 30 41", D: "00 06 26 45 41 20 00", E: "40 00 06 46|03 33", F: "00 06 46|03 33", G: "45 36 16 05 01 10 30 41 43 23", H: "00 06|40 46|03 43", I: "20 26", K: "00 06|46 03 40", L: "06 00 40", M: "00 06 23 46 40", N: "00 06 40 46", O: "10 01 05 16 36 45 41 30 10",
  P: "00 06 36 45 44 33 03", R: "00 06 36 45 44 33 03|23 40", S: "01 10 30 41 42 33 13 04 05 16 36 45", T: "20 26|06 46", U: "06 01 10 30 41 46", V: "06 20 46", W: "06 10 24 30 46", X: "00 46|06 40", Y: "06 23 46|23 20", Z: "06 46 00 40", "'": "26 24", "&": "40 05 16 25 02 11 20 42",
};

/** A drawing. Points are [east, north, height above the sea]. Materials are "surface #color". */
export function drawing() {
  const s = shape(), P = ([e, n, z]) => [e, z, -n];
  const d = {
    s,
    tri: (m, a, b, c) => s.tri(m, P(a), P(b), P(c)),
    quad: (m, a, b, c, e) => s.quad(m, P(a), P(b), P(c), P(e)),
    /** Both sides, for thin sheets such as sails and awnings. */
    sheet(m, a, b, c, e, under = m) { d.quad(m, a, b, c, e); d.quad(under, e, c, b, a); },
    bar(m, a, b, w, h = w) { s.bar(m, P(a), P(b), w, h); },
    /** A bar without its two ends, for the many that end inside another. */
    rod(m, a, b, w, h = w) {
      const [p, q] = [P(a), P(b)], v = q.map((x, i) => x - p[i]), l = hypot(...v) || 1, u = v.map((x) => x / l), up = abs(u[1]) > 0.95 ? [1, 0, 0] : [0, 1, 0];
      let r = [u[1] * up[2] - u[2] * up[1], u[2] * up[0] - u[0] * up[2], u[0] * up[1] - u[1] * up[0]]; const k = hypot(...r); r = r.map((x) => x / k);
      const t = [r[1] * u[2] - r[2] * u[1], r[2] * u[0] - r[0] * u[2], r[0] * u[1] - r[1] * u[0]], at = (c, i, j) => c.map((x, n) => x + (r[n] * i * w) / 2 + (t[n] * j * h) / 2), K = [[-1, -1], [1, -1], [1, 1], [-1, 1]];
      K.forEach(([i, j], n) => { const [x, y] = K[(n + 1) % 4]; s.quad(m, at(p, i, j), at(p, x, y), at(q, x, y), at(q, i, j)); });
    },
    /** A round pole between two points, with `n` sides. */
    pole(m, a, b, r0, r1 = r0, n = 8, cap = true) {
      const [p, q] = [P(a), P(b)], v = q.map((x, i) => x - p[i]), l = hypot(...v) || 1, u = v.map((x) => x / l), up = abs(u[1]) > 0.95 ? [1, 0, 0] : [0, 1, 0];
      let r = [u[1] * up[2] - u[2] * up[1], u[2] * up[0] - u[0] * up[2], u[0] * up[1] - u[1] * up[0]]; const k = hypot(...r); r = r.map((x) => x / k);
      const t = [r[1] * u[2] - r[2] * u[1], r[2] * u[0] - r[0] * u[2], r[0] * u[1] - r[1] * u[0]], ring = (c, w) => Array.from({ length: n }, (_, i) => c.map((x, j) => x + w * (r[j] * cos((i / n) * 2 * PI) + t[j] * sin((i / n) * 2 * PI))));
      s.skin(m, [ring(p, r0), ring(q, r1)], { cap });
    },
    /** A flat polygon at a height, seen from above, or from below with `under`. */
    lid(m, ring, z, under = false) { for (const t of ShapeUtils.triangulateShape(ring.map(([x, y]) => new Vector2(x, y)), [])) { const [a, b, c] = t.map((i) => ring[i]), left = (b[0] - a[0]) * (c[1] - a[1]) > (b[1] - a[1]) * (c[0] - a[0]); d.tri(m, ...((left !== under) ? [a, b, c] : [a, c, b]).map(([x, y]) => [x, y, z])); } },
    /** Walls over an outline, with a top. `top` is the roof's material. */
    block(m, ring, z0, z1, { top = m, cap = true, base = false } = {}) {
      const r = turning(ring) < 0 ? [...ring].reverse() : ring;
      r.forEach((a, i) => { const b = r[(i + 1) % r.length]; d.quad(m, [...a, z0], [...b, z0], [...b, z1], [...a, z1]); });
      if (cap) d.lid(top, r, z1); if (base) d.lid(m, r, z0, true);
    },
    /** A block in a turned frame: from u0 to u1 and v0 to v1. */
    box(m, f, u0, u1, v0, v1, z0, z1, o) { d.block(m, [f(u0, v0), f(u1, v0), f(u1, v1), f(u0, v1)], z0, z1, o); },
    /** A roof with a ridge along u, from u0 to u1. `hip` pulls the ridge's ends in. */
    gable(m, f, u0, u1, v0, v1, z0, z1, { hip = 0, wall = m, under = m } = {}) {
      const p = (u, v, z) => [...f(u, v), z], c = (v0 + v1) / 2, a = p(u0 + hip, c, z1), b = p(u1 - hip, c, z1);
      d.quad(m, p(u0, v0, z0), p(u1, v0, z0), b, a); d.quad(m, p(u1, v1, z0), p(u0, v1, z0), a, b);
      d.tri(hip ? m : wall, p(u1, v0, z0), p(u1, v1, z0), b); d.tri(hip ? m : wall, p(u0, v1, z0), p(u0, v0, z0), a);
      d.quad(under, p(u0, v1, z0), p(u1, v1, z0), p(u1, v0, z0), p(u0, v0, z0));
    },
    /** A round shape: [radius, height] pairs from the bottom up. `kx` and `ky` squeeze it. */
    turned(m, [e, n], list, sides = 24, { kx = 1, ky = 1, turn = 0, part = 1 } = {}) {
      const a = (turn * PI) / 180, at = (r, i) => { const t = (i / sides) * 2 * PI * part, x = r * kx * cos(t), y = r * ky * sin(t); return [e + x * cos(a) - y * sin(a), n + x * sin(a) + y * cos(a)]; };
      for (let k = 0; k + 1 < list.length; k++) for (let i = 0; i < sides; i++) {
        const [[r, y], [q, w]] = [list[k], list[k + 1]], p = [...at(r, i), y], b = [...at(r, i + 1), y], c = [...at(q, i + 1), w], g = [...at(q, i), w], mat = typeof m === "function" ? m(i, k) : m;
        if (r > 1e-3) d.tri(mat, p, b, q > 1e-3 ? c : g); if (q > 1e-3) d.tri(mat, p, c, g);
      }
    },
    /** A small ball for a light. */
    bulb(m, [e, n, z], r = 0.09) { const k = [[1, 0], [0, 1], [-1, 0], [0, -1]].map(([x, y]) => [e + x * r, n + y * r, z]); k.forEach((a, i) => { const b = k[(i + 1) % 4]; d.tri(m, a, b, [e, n, z + r]); d.tri(m, b, a, [e, n, z - r]); }); },
    /** A sign made of bars. `f(u, z)` is a point on the wall, u meters right of the middle. */
    sign(m, text, f, tall, thick) { const e = tall / 6, step = e * 5.4; [...text].forEach((c, i) => (LETTERS[c] ?? "").split("|").forEach((line) => { const p = line.split(" ").filter(Boolean).map(([a, b]) => f((i - text.length / 2) * step + a * e, b * e)); for (let j = 1; j < p.length; j++) d.bar(m, p[j - 1], p[j], thick); })); },
    count: () => [...s.sets.values()].reduce((n, l) => n + l.length / 9, 0),
  };
  return d;
}
function loose(d, [e0, n0], z0) {
  const out = soup();
  for (const [name, list] of d.s.sets) {
    const [what, hex] = name.split(" "), kind = surfaceOf({ name: what }), color = parseInt(hex.slice(1), 16);
    for (let i = 0; i < list.length; i += 9) {
      const [a, b, c] = [0, 3, 6].map((j) => list.slice(i + j, i + j + 3)), u = b.map((v, j) => v - a[j]), w = c.map((v, j) => v - a[j]), n = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]], l = hypot(...n);
      if (l < 1e-7) continue;
      for (const p of [a, b, c]) { out.position.push(p[0] - e0, p[1] - z0, p[2] + n0); out.normal.push(...n.map((v) => v / l)); out.uv.push(0, 0); out.color.push(color); }
      out.kind.push(kind); out.under.push(kind < 10 ? kind : 1); out.picture.push(0); out.flat.push(0);
    }
  }
  return out;
}

/** Draws a model three times and puts it on the map: `o.make("near")`, `"phone"` and `"far"`. With GLB=folder it only saves the drawings there, to look at them. */
export async function put(id, o) {
  if (process.env.GLB) {
    for (const how of ["near", "phone", "far"]) { const d = o.make(how), sets = new Map([...d.s.sets].map(([m, l]) => [m, l.map((v, i) => v - [o.spot[0], 5, -o.spot[1]][i % 3])])); writeFileSync(`${process.env.GLB}/${id}-${how}.glb`, glb({ sets })); console.log(id, how, d.count()); }
    return;
  }
  const at = latlon(o.spot), [e, n] = fromLatLon(...at), foot = o.road ? o.road.height + low - 0.2 : ground(e, n), draw = (how) => loose(o.make(how), [e, n], foot), full = draw("near"), { corners, faces } = await lightShape(draw("far"));
  const scene = json("scene.json"), outlines = outlinesOf(scene), facts = json("facts.json"), here = json("place.json");
  if (!outlines.has(o.building)) outlines.set(o.building, []);
  const model = { id, name: o.name, building: o.building, by: "jasoncartwright", at, source: `https://github.com/william-wei-zhu/opencities/blob/main/site/scripts/art/${o.script}.mjs`, license: "MIT", near: true, replaces: o.replaces ?? [], ...(o.open && { open: true }), ...(o.hollow && { hollow: true }), ...(o.road && { road: o.road }), notes: o.notes, corners, faces };
  const bad = checkModel(model, `${id}.json`, { center: here.center, reach: scene.reach, outlines, low: scene.hills.low ?? 0 });
  if (bad.length) throw new Error(bad.join("\n"));
  const sheet = { sheet: null, spots: [] }, near = await packNear(full, sheet), phone = await packNear(draw("phone"), sheet);
  for (const f of ["models", "near"]) mkdirSync(`${folder}${f}`, { recursive: true });
  writeFileSync(`${folder}near/${id}.bin`, near.full); writeFileSync(`${folder}near/${id}-small.bin`, phone.small);
  saveModel(folder, model);
  writeFileSync(`${folder}scene.json`, JSON.stringify(addToScene(scene, model, here.center)));
  facts[o.building] = { ...facts[o.building], name: o.name };
  writeFileSync(`${folder}facts.json`, `{\n${Object.entries(facts).map(([k, v]) => `${JSON.stringify(k)}:${JSON.stringify(v)}`).join(",\n")}\n}\n`);
  const kb = (b) => Math.round(b.length / 1024);
  console.log(`${o.name}: ground ${foot.toFixed(1)} m, ${full.kind.length} triangles drawn, ${near.faces} kept, ${kb(near.full)} KB. Phone ${phone.smallFaces}, ${kb(phone.small)} KB. Far away ${faces.reduce((k, f) => k + (f.length - 2) / 3, 0)}, ${kb(JSON.stringify({ corners, faces }))} KB`);
  return model;
}
export const smooth = (a, b, x) => { const t = max(0, min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

/** Where people walk above the ground: strips 4 m wide along `lines` of [east, north, height above the sea]. `area` is "walk" or "wharf", and running it again replaces only the strips of that area. */
export function pave(area, lines) {
  const scene = json("scene.json"), spot = ([e, n]) => flat.to({ lat: HOME[0] + n / KY, lon: HOME[1] + e / KX }), shore = spot([0, 60])[1], own = (f) => (f[2] > shore ? "walk" : "wharf") === area;
  const rows = lines.filter((l) => l.length > 1).map((l) => [4, ...l.flatMap(([e, n, z]) => [...spot([e, n]), Math.round((z - (scene.hills.low ?? 0)) * 20) / 10])]);
  scene.floors = [...(scene.floors ?? []).filter((f) => !own(f)), ...rows];
  writeFileSync(`${folder}scene.json`, JSON.stringify(scene));
  console.log(`${rows.length} strips to walk on`);
}
