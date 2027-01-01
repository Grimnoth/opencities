// What the scripts for Honolulu's landmarks share: where a plan lies on the map, windows with dark bars, and slabs and cornices that go around a plan.
// Plans are measured from the 2020 USGS laser scan of Oahu, in meters around each building's own middle, turned with the building. Heights are meters above the sea.
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { groundFrom } from "../../../packages/opencities/src/builder/bridges.mjs";
import { packNear } from "../../../packages/opencities/src/builder/detail.mjs";
import { readGlb } from "../../../packages/opencities/src/builder/glb.mjs";
import { addLandmark } from "../../../packages/opencities/src/builder/landmark.mjs";
import { around, grow, london, side } from "./london-kit.mjs";

/** The campus at Mānoa stands on a grid turned this many degrees counterclockwise. Other buildings give their own `turn`. */
const TURN = 2.1, CENTER = [21.298, -157.84], EAST = 111320 * Math.cos((CENTER[0] * Math.PI) / 180);
export const DARK = "paint #37342f", GLASS = "glass #343b40";

/** A row of windows with dark bars. `at` lists their middles from the left end of the wall. */
export const windows = (d, y, w, at, { cols = 2, rows = 2, bars = DARK, glass = GLASS, sill = true, frame = false, ...rest } = {}) => ({ y, w, at, frame, sill, out: 0.08, fill: (f) => d.sash(f, cols, rows, { m: bars, glass, edge: 0.08, bar: 0.06 }), ...rest });
/** `n` spots `pitch` meters apart, around a middle. */
export const spread = (c, n, pitch) => Array.from({ length: n }, (_, i) => c + (i - (n - 1) / 2) * pitch);
/** The same, for several middles. */
export const groups = (list, n, pitch) => list.flatMap((c) => spread(c, n, pitch));

/** Every side of a plan, with how its two ends turn: 1 for an outer corner and -1 for an inner one. */
export function turns(plan) {
  const bend = plan.map((p, i) => { const a = plan.at(i - 1), b = plan[(i + 1) % plan.length]; return (p[0] - a[0]) * (b[1] - p[1]) - (p[1] - a[1]) * (b[0] - p[0]) > 0 ? 1 : -1; });
  return around(plan).map((f, i) => ({ f, ends: [bend[i], bend[(i + 1) % plan.length]] }));
}
/** A cornice, or a plain band, all around a plan. */
export const crown = (d, plan, y, o = {}) => turns(plan).forEach(({ f, ends }) => d.cornice(f, 0, f.long, y, { ...o, ends }));
export const belt = (d, plan, y0, y1, out, m) => turns(plan).forEach(({ f, ends }) => d.band(f, 0, f.long, y0, y1, out, m, ends));
/** A flat slab with thick edges over a plan, with its underside. `low` is another color for the underside. */
export function slab(d, m, plan, z0, z1, low = m) { d.prism(m, m, plan, z0, z1); d.k.lid(low, plan, z0, true); }
/** A free wall between two spots on the plan, with both sides. */
export const fence = (d, m, a, b, z0, z1, thick = 0.2) => { const f = side(a, b); d.curb(m, f, 0, f.long, z0, z1, -thick / 2, thick / 2); };
/** A handrail beside a flight of steps: [u, v, z] at its top and at its foot. */
export function rail(d, m, top, foot, h = 0.9) {
  const up = ([u, v, z]) => [u, v, z + h], n = Math.max(1, Math.round(Math.hypot(top[0] - foot[0], top[1] - foot[1]) / 2));
  d.bar(m, up(top), up(foot), 0.06);
  for (let i = 0; i <= n; i++) { const p = top.map((v, j) => v + ((foot[j] - v) * i) / n); d.bar(m, p, up(p), 0.05); }
}
/** Four corners of a rectangle. */
export const rect = (u0, u1, v0, v1) => [[u0, v0], [u1, v0], [u1, v1], [u0, v1]];
/** Walls on some sides of a plan, without a roof. */
export const walls = (d, m, plan, z0, z1, only) => around(plan).forEach((f, i) => (!only || only.includes(i)) && d.pane(m, f, 0, f.long, z0, z1, 0));
/** A square post from the ground up, `w` wide along u and `t` along v. */
export const post = (d, m, u, v, w, t, z0, z1) => d.box(m, u - w / 2, u + w / 2, v - t / 2, v + t / 2, z0, z1);
/** Adds a drawing made around its own middle, turned by a number of degrees, at a spot on the plan. */
export function place(d, s, u, v, turn = 0) {
  s.turn(turn);
  for (const [m, p] of s.sets) for (let i = 0; i < p.length; i += 9) d.k.s.tri(m, ...[0, 3, 6].map((j) => [p[i + j] + u, p[i + j + 1], p[i + j + 2] - v]));
}
export { around, grow, side };

/** How far a strip of floor reaches from its middle line: half its width of 2 m, and the 0.8 m that the viewer adds. */
const REACH = 1.8;
/** Strips that hold people up on a terrace or a porch at `z`, as `floors` in scene.json. Without them people stand on the map's own ground, under the paving, wherever a roof hangs over it. `spot` turns the plan into half meters from the map's middle. */
function strips([[u0, v0], , [u1, v1]], z, spot) {
  const n = Math.ceil((u1 - u0 - 2 * REACH) / 2.4), out = [];
  for (let i = 0; i <= n; i++) { const u = u0 + REACH + ((u1 - u0 - 2 * REACH) * i) / n; out.push([2, ...[v0 + REACH, v1 - REACH].flatMap((v) => [...spot(u, v).map((x) => Math.round(x * 10) / 10), Math.round(z * 200) / 100])]); }
  return out;
}
/** Puts drawings on the map: node script.mjs places/us/honolulu [id ...]. Or saves them as .glb files: node script.mjs --save folder [id ...].
 * Each has a `draw`, its middle `mid` in meters east and north of the map's middle, and what `addLandmark` asks for.
 * With `phone: true`, `draw` gets true as its second argument for a plainer drawing of its own for phones. A large model needs one, because squeezing it to a phone's size bends its windows and arches. */
export async function build(list) {
  const args = process.argv.slice(2), save = args[0] === "--save" && args[1], folder = save ? "places/us/honolulu" : args[0], only = args.slice(save ? 2 : 1);
  if (!folder) return;
  const ground = groundFrom(JSON.parse(readFileSync(join(folder, "scene.json"), "utf8")).hills), dir = mkdtempSync(join(tmpdir(), "honolulu-"));
  for (const { draw, mid: [east, north], turn = TURN, phone, ...rest } of list.filter((b) => !only.length || only.includes(b.id))) {
    const zero = ground([east * 2, north * 2]), a = (turn * Math.PI) / 180, spot = (u, v) => [CENTER[0] + (north + u * Math.sin(a) + v * Math.cos(a)) / 111320, CENTER[1] + (east + u * Math.cos(a) - v * Math.sin(a)) / EAST].map((n) => Math.round(n * 1e6) / 1e6);
    const make = (small) => { const d = london(); draw(d, small); d.lower(zero); d.turn(turn); return d.save(); };
    if (save) { mkdirSync(save, { recursive: true }); writeFileSync(join(save, `${rest.id}.glb`), make(false)); if (phone) writeFileSync(join(save, `${rest.id}-phone.glb`), make(true)); continue; }
    const file = join(dir, "landmark.glb"), { ways, floors = [], ...o } = rest;
    writeFileSync(file, make(false));
    await addLandmark(folder, file, { at: spot(0, 0), by: "andyszy", source: "https://www.usgs.gov/3d-elevation-program", license: "ODbL-1.0", credit: "US Geological Survey 3DEP", ...o, ...(ways && { gates: ways.map(([width, height, p, q]) => ({ width, height, ends: [spot(...p), spot(...q)] })) }) }, console.log);
    if (phone) {
      const { soup, ...pictures } = await readGlb(make(true)), { small, smallFaces } = await packNear(soup, pictures);
      writeFileSync(join(folder, "near", `${rest.id}-small.bin`), small);
      console.log(`On a phone it has a drawing of its own: ${smallFaces} triangles, ${Math.round(small.length / 1024)} KB.`);
    }
    if (!floors.length) continue;
    // A second run replaces the strips of the first. No other landmark's floor lies this close.
    const path = join(folder, "scene.json"), scene = JSON.parse(readFileSync(path, "utf8")), half = (u, v) => [2 * (east + u * Math.cos(a) - v * Math.sin(a)), 2 * (north + u * Math.sin(a) + v * Math.cos(a))];
    scene.floors = [...(scene.floors ?? []).filter(([, x, y]) => Math.hypot(x / 2 - east, y / 2 - north) > 45), ...floors.flatMap(([plan, z]) => strips(plan, z, half))];
    writeFileSync(path, JSON.stringify(scene));
  }
  rmSync(dir, { recursive: true });
}
