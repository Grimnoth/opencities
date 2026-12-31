// What the drawings of Warsaw share: the map's ground, models drawn in meters from the map's center, letters for signs, and a way to put a model on the map.
import { readFileSync, writeFileSync } from "node:fs";
import { ShapeUtils, Vector2 } from "three";
import { checkModel, outlinesOf } from "../../../packages/opencities/src/check.mjs";
import { groundFrom } from "../../../packages/opencities/src/builder/bridges.mjs";
import { lightShape, packNear, sheetOf, soup } from "../../../packages/opencities/src/builder/detail.mjs";
import { surfaceOf } from "../../../packages/opencities/src/builder/glb.mjs";
import { addToScene, saveModel } from "../../../packages/opencities/src/builder/landmark.mjs";
import { groundOf } from "../../../packages/opencities/src/engine/hills.ts";
import { sunk } from "../../../packages/opencities/src/engine/pit.ts";
import { masonry } from "./masonry.mjs";

const { PI, cos, sin, hypot } = Math;
export const folder = new URL("../../../places/pl/warsaw/", import.meta.url).pathname, CENTER = [52.24, 21.011], KY = 111320, KX = KY * cos((CENTER[0] * PI) / 180);
export const read = (f) => JSON.parse(readFileSync(f, "utf8")), hills = read(`${folder}scene.json`).hills, viewed = groundOf(hills), smooth = groundFrom(hills);
/** The ground as the viewer draws it, before anything is cut into it. Points are [east, north] in meters from the map's center. */
export const ground = (x, y) => viewed(x, -y);
/** The ground with the cuts whose names begin with `start`, in meters above the sea. */
export function viewedWith(start) {
  const pits = read(`${folder}place.json`).pits.filter((p) => p.name.startsWith(start)), at = ([lat, lon, h]) => [(lon - CENTER[1]) * KX, (CENTER[0] - lat) * KY, ...(h === undefined ? [] : [h - hills.low])], cut = sunk(viewed, pits.map(({ edge, floor }) => ({ edge: edge.map(at), floor: floor.map((f) => f.map(at)) })));
  return (x, y) => cut(x, -y) + hills.low;
}
export const spotted = ([x, y]) => [CENTER[0] + y / KY, CENTER[1] + x / KX].map((v) => Math.round(v * 1e7) / 1e7);

/** Strokes of the capital letters on the signs, on a grid 4 wide and 6 high. */
const LETTERS = {
  A: "00 26 40|12 32", C: "45 36 16 05 01 10 30 41", D: "00 06 26 45 41 20 00", E: "40 00 06 46|03 33", G: "45 36 16 05 01 10 30 41 43 23", H: "00 06|40 46|03 43", I: "20 26", K: "00 06|46 03 40", L: "06 00 40", M: "00 06 23 46 40", N: "00 06 40 46", Ń: "00 06 40 46|17 38", O: "10 01 05 16 36 45 41 30 10",
  P: "00 06 36 45 44 33 03", R: "00 06 36 45 44 33 03|23 40", S: "01 10 30 41 42 33 13 04 05 16 36 45", T: "20 26|06 46", U: "06 01 10 30 41 46", W: "06 10 24 30 46", Y: "06 23 46|23 20", Z: "06 46 00 40", Ż: "06 46 00 40|17 37",
};

/** A model on its own spot, drawn in meters from the map's center, with heights above the ground at the spot. The map rounds the spot to 10 cm, so this does too, and two models that meet leave no gap. */
export function model(spot) {
  const at = spotted(spot).map((v) => Math.round(v * 1e6) / 1e6), east = (at[1] - CENTER[1]) * KX, north = (at[0] - CENTER[0]) * KY, [x0, y0] = [east, north].map((v) => Math.round(v * 10) / 10), foot = Math.round(10 * smooth([east * 2, north * 2])) / 10, k = masonry(), { s } = k;
  const m = {
    at, k, s, foot,
    low: (x, y) => ground(x, y) - foot,
    /** A block over an outline. */
    block(name, ring, y0, y1, { cap = true, base = false, top = name } = {}) { const r = turning(ring) < 0 ? [...ring].reverse() : ring; s.skin(name, [y0, y1].map((y) => r.map(([x, n]) => [x, y, -n])), { cap: false }); if (cap) k.lid(top, r, y1); if (base) k.lid(name, r, y0, true); },
    /** A flat piece with a height at every corner, drawn a little above itself. */
    sheet(name, piece, lift) { for (const t of ShapeUtils.triangulateShape(piece.map(([x, y]) => new Vector2(x, y)), [])) { const [a, b, c] = t.map((i) => piece[i]), left = (b[0] - a[0]) * (c[1] - a[1]) > (b[1] - a[1]) * (c[0] - a[0]); s.tri(name, ...(left ? [a, b, c] : [a, c, b]).map(([x, y, h]) => [x, h - foot + lift, -y])); } },
    /** A sign made of bars. `f(u, y)` is a point on the wall, u meters right of the middle. */
    sign(name, text, f, tall, thick) {
      const e = tall / 6, step = e * 5.4;
      [...text].forEach((c, i) => (LETTERS[c] ?? "").split("|").forEach((line) => { const p = line.split(" ").filter(Boolean).map(([a, b]) => f((i - text.length / 2) * step + a * e, b * e)); for (let j = 1; j < p.length; j++) s.bar(name, p[j - 1], p[j], thick); }));
    },
    soup() {
      const out = soup();
      for (const [name, list] of s.sets) {
        const [what, hex] = name.split(" "), kind = surfaceOf({ name: what }), color = parseInt(hex.slice(1), 16);
        for (let i = 0; i < list.length; i += 9) {
          const [a, b, c] = [0, 3, 6].map((j) => list.slice(i + j, i + j + 3)), u = b.map((v, j) => v - a[j]), w = c.map((v, j) => v - a[j]), n = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]], l = hypot(...n);
          if (l < 1e-7) continue;
          for (const p of [a, b, c]) { out.position.push(p[0] - x0, p[1], p[2] + y0); out.normal.push(...n.map((v) => v / l)); out.uv.push(0, 0); out.color.push(color); }
          out.kind.push(kind); out.under.push(kind < 10 ? kind : 1); out.picture.push(0); out.flat.push(0);
        }
      }
      return out;
    },
  };
  return m;
}
/** Writes cuts into the ground in place.json, one piece of floor to a line, so nothing else in the file changes. Cuts that `own` doesn't name belong to another drawing and stay. */
export function putPits(own, pits) {
  const file = `${folder}place.json`, text = readFileSync(file, "utf8"), all = [...(JSON.parse(text).pits ?? []).filter((p) => !own(p.name)), ...pits];
  const lines = `  "pits": [\n${all.map((p) => `    {\n      "name": ${JSON.stringify(p.name)},\n      "edge": ${JSON.stringify(p.edge)},\n      "floor": [\n${p.floor.map((f) => `        ${JSON.stringify(f)}`).join(",\n")}\n      ]\n    }`).join(",\n")}\n  ],\n`;
  writeFileSync(file, text.replace(/ {2}"pits": \[\n[^]*?\n {2}\],\n/, "").replace('  "sources": [', () => `${lines}  "sources": [`));
}
export const turning = (r) => r.reduce((n, [x, y], i) => { const [a, b] = r[(i + 1) % r.length]; return n + x * b - a * y; }, 0);

/** Draws a model and puts it on the map. `o.make(true)` draws the light shape for the view from far away. */
export async function putOnMap(id, o, source) {
  const json = (f) => read(`${folder}${f}`);
  const m = o.make(false), full = m.soup(), { corners, faces } = await lightShape(o.make(true).soup()), scene = json("scene.json"), place = json("place.json"), outlines = outlinesOf(scene);
  if (!outlines.has(o.building)) outlines.set(o.building, []);
  const made = { id, name: o.name, building: o.building, by: "pablo-mano", at: m.at, source, license: "ODbL-1.0", near: true, replaces: o.replaces ?? [], ...(o.open && { open: true }), notes: o.notes, corners, faces };
  const bad = checkModel(made, `${id}.json`, { center: place.center, reach: scene.reach, outlines });
  if (bad.length) throw new Error(bad.join("\n"));
  const near = await packNear(full, await sheetOf([]));
  writeFileSync(`${folder}near/${id}.bin`, near.full); writeFileSync(`${folder}near/${id}-small.bin`, near.small);
  saveModel(folder, made);
  writeFileSync(`${folder}scene.json`, JSON.stringify(addToScene(scene, made, place.center)));
  console.log(`${o.name}: ${full.kind.length} triangles drawn, ${near.faces} kept, ${Math.round(near.full.length / 1024)} KB, on a phone ${near.smallFaces} and ${Math.round(near.small.length / 1024)} KB, from far away ${faces.reduce((n, f) => n + (f.length - 2) / 3, 0)}`);
}
