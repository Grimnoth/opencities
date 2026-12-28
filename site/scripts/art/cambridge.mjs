// What the scripts named cambridge-*.mjs share: the outlines of Cambridge's old buildings from OpenStreetMap (`cambridge.json`), and the laser scan of 2023 that says how high they stand.
// All spots are meters east and north of the map's center. Heights are meters above the ground, which the map draws level in the old town.
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { flight } from "../../../packages/opencities/src/builder/england.mjs";
import { addLandmark } from "../../../packages/opencities/src/builder/landmark.mjs";
import { areaOf, inPlan, joined, range, seenFrom, settled, surveyed } from "./college-kit.mjs";
import { london } from "./london-kit.mjs";
import { C } from "./cambridge-kit.mjs";

const { atan2, ceil, cos, hypot, max, min, PI, round, sin } = Math, CENTER = [52.201, 0.125], METERS = 111320, EAST = METERS * cos((CENTER[0] * PI) / 180);
/** Every outline that the drawings need, in decimeters: outer rings run counterclockwise and courts clockwise. */
const shapes = new Map(Object.entries(JSON.parse(readFileSync(new URL("cambridge.json", import.meta.url), "utf8")).outlines).map(([id, rings]) => [id, rings.map((r) => Array.from({ length: r.length / 2 }, (_, i) => [r[i * 2] / 10, r[i * 2 + 1] / 10]))]));
export const outline = (id) => (Array.isArray(id) ? [id] : null) ?? shapes.get(id) ?? (() => { throw new Error(`cambridge.json has no outline of ${id}.`); })();

/** What walls are made of. Few colors each, because the version for far away keeps only 18. */
export const STONE = { wall: C.cream, trim: C.trim, dark: C.worn, roof: "slate #77756f", stack: "brick #b39c79" };
export const PALE = { ...STONE, wall: C.pale };
export const RED = { wall: C.red, trim: "stone #d5cab2", dark: C.dark, roof: C.tile, stack: C.red };
export const GAULT = { wall: C.gault, trim: "stone #d9d0ba", dark: "brick #a99a72", roof: "slate #6b7077", stack: C.gault };

/** A rectangle around an outline, turned with its longest side: its middle, size and direction. */
export function boxOf(id, by = 0) {
  const r = outline(id)[0]; let best = [0, 0];
  r.forEach((p, i) => { const q = r[(i + 1) % r.length], l = hypot(q[0] - p[0], q[1] - p[1]); if (l > best[0]) best = [l, atan2(q[1] - p[1], q[0] - p[0])]; });
  const a = best[1], t = [cos(a), sin(a)], n = [-t[1], t[0]], us = r.map((p) => p[0] * t[0] + p[1] * t[1]), vs = r.map((p) => p[0] * n[0] + p[1] * n[1]), [u0, u1, v0, v1] = [min(...us) - by, max(...us) + by, min(...vs) - by, max(...vs) + by], u = (u0 + u1) / 2, v = (v0 + v1) / 2;
  return { at: [t[0] * u + n[0] * v, t[1] * u + n[1] * v], turn: a, long: u1 - u0, wide: v1 - v0 };
}

/** The scan with the ground's own slope taken off, so that every height counts from the ground. */
function leveled(scan, [x0, y0, x1, y1]) {
  const at = []; for (let x = x0; x <= x1; x += 4) for (let y = y0; y <= y1; y += 4) { const z = scan.ground(x, y); if (Number.isFinite(z)) at.push([x - (x0 + x1) / 2, y - (y0 + y1) / 2, z]); }
  // A flat plane through the ground, by least squares.
  const sum = (f) => at.reduce((s, p) => s + f(p), 0), n = at.length, xx = sum((p) => p[0] ** 2), yy = sum((p) => p[1] ** 2), xy = sum((p) => p[0] * p[1]), xm = sum((p) => p[0]) / n, ym = sum((p) => p[1]) / n, zm = sum((p) => p[2]) / n, xz = sum((p) => p[0] * (p[2] - zm)), yz = sum((p) => p[1] * (p[2] - zm)), det = xx * yy - xy * xy || 1, a = (xz * yy - yz * xy) / det, b = (yz * xx - xz * xy) / det;
  const low = (x, y) => zm + a * (x - (x0 + x1) / 2 - xm) + b * (y - (y0 + y1) / 2 - ym);
  return { top: (x, y) => scan.top(x, y) - low(x, y), ground: (x, y) => scan.ground(x, y) - low(x, y), low: zm };
}

/**
 * Puts one landmark on the map. `building` is the map id that opens its page, `parts` lists [style, ids] for whatever the kit can draw by itself, where a list of corners can stand in for an id, and `draw(d, at, scan)` adds the rest by hand, where `at(x, y)` turns a spot in the scan into one on the map.
 * `reach` is how far the map's outlines may be off, in meters.
 * `also` lists map ids that `draw` covers, and `ways` the arches that people can walk through: [width, height, one end, the other end].
 */
export async function build({ building, name, notes, parts = [], also = [], draw, ways, step, reach = 1.5, open, hollow, id, partly, road }, places, tell) {
  const ids = [...new Set([...parts.flatMap(([, list]) => list), ...also])], all = [building, ...ids].filter((q) => Array.isArray(q) || shapes.has(q)).flatMap(outline).flat(), xs = all.map((p) => p[0]), ys = all.map((p) => p[1]);
  const mid = [(min(...xs) + max(...xs)) / 2, (min(...ys) + max(...ys)) / 2].map(round), at = [CENTER[0] + mid[1] / METERS, CENTER[1] + mid[0] / EAST], half = ceil(max(max(...xs) - mid[0], max(...ys) - mid[1])) + 25;
  const raw = leveled(seenFrom(await surveyed(at, half, flight(2023)), -mid[0], -mid[1]), [min(...xs) - 8, min(...ys) - 8, max(...xs) + 8, max(...ys) + 8]), groups = parts.map(([style, list]) => ({ style, list, plan: joined(list.map(outline)) }));
  // The step between the map and the scan, from the walls that are easy to see.
  const [dx, dy] = step ?? (groups.length ? settled(raw, groups.flatMap((g) => g.plan), reach) : [0, 0]), scan = seenFrom(raw, dx, dy), d = london();
  const close = (r, [x0, y0, x1, y1]) => r.some(([x, y]) => x > x0 && x < x1 && y > y0 && y < y1);
  for (const g of groups) {
    const c = g.plan.flat(), box = [min(...c.map((p) => p[0])) - 3, min(...c.map((p) => p[1])) - 3, max(...c.map((p) => p[0])) + 3, max(...c.map((p) => p[1])) + 3], others = [...shapes].filter(([q, rings]) => !g.list.includes(q) && close(rings[0], box)).map(([, rings]) => rings);
    g.found = range(d, g.plan, scan, others, { ...STONE, ...g.style, ...(tell && { tell: (b) => tell(`   large thing at ${b.at.map((v) => v.toFixed(1))}, ${b.size.map((v) => v.toFixed(1)).join(" by ")}, ${b.z.toFixed(1)} high over a roof at ${b.roof.toFixed(1)}`) }) });
  }
  draw?.(d, (x, y) => [x - dx, y - dy], scan);
  for (const list of d.k.s.sets.values()) for (let i = 0; i < list.length; i += 3) { list[i] -= mid[0]; list[i + 2] += mid[1]; }
  if (!places) return { file: d.save(), mid, step: [dx, dy], groups, low: raw.low };
  const dir = mkdtempSync(join(tmpdir(), "cambridge-")), path = join(dir, "model.glb"), spot = ([x, y]) => [CENTER[0] + y / METERS, CENTER[1] + x / EAST].map((v) => round(v * 1e6) / 1e6);
  writeFileSync(path, d.save());
  await addLandmark(places, path, { id, building, name, at, by: "jasoncartwright", source: "https://environment.data.gov.uk/survey", license: "ODbL-1.0", credit: "Environment Agency, National LIDAR Programme", replaces: ids.filter((q) => q !== building && !Array.isArray(q)), notes, open, hollow, partly, road, ...(ways && { gates: ways.map(([width, height, ...ends]) => ({ width, height, ends: ends.map(spot) })) }) }, console.log);
  rmSync(dir, { recursive: true });
}

/** Reads what to do from the command line and does it for each landmark in a list, or only for those that are named: `places/gb/cambridge trinity`, or `--save folder trinity` for files to look at. */
export async function run(list) {
  const [where, ...rest] = process.argv.slice(2), save = where === "--save", folder = save ? rest.shift() : where, known = Object.keys(list), wrong = rest.find((n) => !known.includes(n));
  if (!folder) return;
  if (wrong) throw new Error(`Choose from ${known.join(", ")}.`);
  for (const n of rest.length ? rest : known) {
    if (!save) { await build(list[n], folder); continue; }
    const lines = [], { file, mid, step, groups, low } = await build(list[n], null, (line) => lines.push(line)); writeFileSync(join(folder, `${n}.glb`), file);
    console.log(n, "middle", mid.join(), "ground", low.toFixed(1), "step", step.join()); for (const g of groups) for (const r of g.found) if (!r.none) console.log("  ", (g.style.kind ?? "tudor").padEnd(9), r.spot(r.long / 2, r.wide / 2).map((v) => v.toFixed(0)).join().padEnd(10), `${r.long.toFixed(0)}x${r.wide.toFixed(1)}`.padEnd(9), `eave ${r.eave.toFixed(1)} ridge ${r.ridge.toFixed(1)} miss ${r.miss.toFixed(2)}`, r.ends.join());
    for (const line of lines) console.log(line);
  }
}
export { CENTER, EAST, METERS, areaOf, inPlan };
