// What the scripts named oxford-*.mjs share: the outlines of Oxford's old buildings from OpenStreetMap (`oxford.json`), the laser scan of early 2023, and the stone they are built of.
// All spots are meters east and north of the map's center, and heights are meters above the sea.
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { flight } from "../../../packages/opencities/src/builder/england.mjs";
import { addLandmark } from "../../../packages/opencities/src/builder/landmark.mjs";
import { M, areaOf, joined, range, seenFrom, settled, surveyed } from "./college-kit.mjs";
import { london } from "./london-kit.mjs";

const { abs, atan2, cos, floor, hypot, max, min, PI } = Math, CENTER = [51.753, -1.253], METERS = 111320, EAST = METERS * cos((CENTER[0] * PI) / 180);
/** Every outline that the drawings need, in decimeters: outer rings run counterclockwise and courts clockwise. */
const shapes = new Map(Object.entries(JSON.parse(readFileSync(new URL("oxford.json", import.meta.url), "utf8")).outlines).map(([id, rings]) => [id, rings.map((r) => Array.from({ length: r.length / 2 }, (_, i) => [r[i * 2] / 10, r[i * 2 + 1] / 10]))]));
export const outline = (id) => shapes.get(id) ?? (() => { throw new Error(`oxford.json has no outline of ${id}.`); })();

/** The golden limestone of the old city, with its lighter moldings and weathered feet, and the roofs over it. Few colors, because the version for far away keeps only 18. The viewer's sun makes stone paler up close, so these are deeper than the real ones. */
export const STONE = { wall: "stone #b69c6e", trim: "stone #c5b085", dark: "stone #9f885b", roof: "slate #857c6d", stack: "stone #ae9263" };
/** Darker and grayer stone, which hasn't been cleaned or replaced lately. */
export const OLD = { wall: "stone #a98f64", trim: "stone #b9a37a", dark: "stone #8f7b56", roof: "slate #7b7468", stack: "stone #a0875e" };
/** Dull lead and slate: the kit's own mirror the blue sky too much on wide roofs. */
M.lead = "lead #77746d"; M.slate = "slate #66645f";
/** Plain shapes look darker than detailed ones, so stone and brick are lighter from far away. */
const far = (c) => { const [r, g, b] = [c >> 16, (c >> 8) & 255, c & 255], k = r - b > 25 ? [1.36, 1.33, 1.24] : [1.06, 1.06, 1.06]; return [r, g, b].reduce((v, q, i) => v * 256 + min(255, Math.round(q * k[i])), 0); };
export const LEADED = { roof: M.lead }, SLATE = { roof: M.slate };

/** A rectangle around an outline, turned with its longest side: its middle, size and direction. */
export function boxOf(id, by = 0) {
  const r = outline(id)[0]; let best = [0, 0];
  r.forEach((p, i) => { const q = r[(i + 1) % r.length], l = hypot(q[0] - p[0], q[1] - p[1]); if (l > best[0]) best = [l, atan2(q[1] - p[1], q[0] - p[0])]; });
  const a = best[1], t = [cos(a), Math.sin(a)], n = [-t[1], t[0]], us = r.map((p) => p[0] * t[0] + p[1] * t[1]), vs = r.map((p) => p[0] * n[0] + p[1] * n[1]), [u0, u1, v0, v1] = [min(...us) - by, max(...us) + by, min(...vs) - by, max(...vs) + by], u = (u0 + u1) / 2, v = (v0 + v1) / 2;
  return { at: [t[0] * u + n[0] * v, t[1] * u + n[1] * v], turn: a, long: u1 - u0, wide: v1 - v0 };
}

/**
 * Puts one landmark on the map: `node oxford-colleges.mjs places/gb/oxford brasenose`. With `--save folder` it only writes a file to look at.
 * `building` is the map id that opens its page, `parts` lists [style, ids] for whatever the kit can draw by itself, and `draw` adds the rest by hand.
 * A landmark that isn't a building has its own `id` and spot, `at`. `foot` is the height of the ground it stands on, when that isn't the scan's. `also` lists map ids that `draw` covers, `plain` draws a simpler version for far away, and `ways` lists the arches that people can walk through: [width, height, one end, the other end].
 */
export async function build({ building, name, notes, parts = [], also = [], draw, plain, ways, step, open, hollow, id, partly, foot, at: place }, places, only) {
  const ids = [...new Set([...parts.flatMap(([, list]) => list), ...also])], all = [building, ...ids].filter((q) => shapes.has(q)).flatMap(outline).flat().concat(place ? [place] : []), xs = all.map((p) => p[0]), ys = all.map((p) => p[1]);
  const mid = [(min(...xs) + max(...xs)) / 2, (min(...ys) + max(...ys)) / 2].map(Math.round), at = [CENTER[0] + mid[1] / METERS, CENTER[1] + mid[0] / EAST], half = Math.ceil(max(max(...xs) - mid[0], max(...ys) - mid[1])) + 25;
  const seen = await surveyed(at, half, flight(2023)), raw = seenFrom(seen, -mid[0], -mid[1]), groups = parts.map(([style, list]) => ({ style, list, plan: joined(list.map(outline)) }));
  // The step between the map and the scan, from the walls that are easy to see.
  const [dx, dy] = step ?? (groups.length ? settled(raw, groups.flatMap((g) => g.plan), 1.5) : [0, 0]), scan = seenFrom(raw, dx, dy), d = london();
  const close = (r, [x0, y0, x1, y1]) => r.some(([x, y]) => x > x0 && x < x1 && y > y0 && y < y1);
  for (const g of groups) {
    const c = g.plan.flat(), box = [min(...c.map((p) => p[0])) - 3, min(...c.map((p) => p[1])) - 3, max(...c.map((p) => p[0])) + 3, max(...c.map((p) => p[1])) + 3], others = [...shapes].filter(([q, rings]) => !g.list.includes(q) && close(rings[0], box)).map(([, rings]) => rings);
    g.found = range(d, g.plan, scan, others, { ...STONE, ...g.style });
  }
  draw?.(d, scan, groups);
  // The map draws the city center as one level. So a college on a slope stands on its higher ground, and the lower side goes a little into the earth instead of floating.
  const beside = groups.flatMap((g) => g.plan.flat()).flatMap(([x, y]) => [[x + 1.5, y], [x - 1.5, y], [x, y + 1.5], [x, y - 1.5]].map((p) => scan.ground(...p))).filter(Number.isFinite).sort((a, b) => a - b), zero = foot ?? Math.round((beside[floor(beside.length * 0.85)] ?? scan.ground(...mid)) * 10) / 10;
  const lowered = (q) => { q.lower(zero); for (const list of q.k.s.sets.values()) for (let i = 0; i < list.length; i += 3) { list[i] -= mid[0]; list[i + 2] += mid[1]; } return q; };
  lowered(d); const simple = plain && london(); if (simple) { plain(simple, scan); lowered(simple); }
  if (!places) return { file: d.save(), mid, zero, step: [dx, dy], groups };
  const dir = mkdtempSync(join(tmpdir(), "oxford-")), path = join(dir, "model.glb"), spot = ([x, y]) => [CENTER[0] + y / METERS, CENTER[1] + x / EAST].map((v) => Math.round(v * 1e6) / 1e6);
  writeFileSync(path, d.save()); if (simple) writeFileSync(join(dir, "plain.glb"), simple.save());
  await addLandmark(places, path, { id, building: building ?? id, name, at, by: "jasoncartwright", source: "https://environment.data.gov.uk/survey", license: "ODbL-1.0", credit: "Environment Agency, National LIDAR Programme", replaces: ids.filter((q) => q !== building), notes, open, hollow, partly, far, ...(simple && { plain: join(dir, "plain.glb") }), ...(ways && { gates: ways.map(([width, height, ...ends]) => ({ width, height, ends: ends.map(spot) })) }) }, console.log);
  rmSync(dir, { recursive: true });
}
/** Reads what to do from the command line and does it for each landmark in a list, or only for those that are named. */
export async function run(list) {
  const [where, ...rest] = process.argv.slice(2), save = where === "--save", folder = save ? rest.shift() : where, names = rest;
  if (!folder) return;
  const known = Object.keys(list), wrong = names.find((n) => !known.includes(n)); if (wrong) throw new Error(`Choose from ${known.join(", ")}.`);
  for (const n of names.length ? names : known) {
    if (!save) { await build(list[n], folder); continue; }
    const { file, mid, zero, step, groups } = await build(list[n]); writeFileSync(join(folder, `${n}.glb`), file);
    console.log(n, "middle", mid.join(), "ground", zero, "step", step.join()); for (const g of groups) for (const r of g.found) if (!r.none) console.log("  ", (g.style.kind ?? "tudor").padEnd(9), r.spot(r.long / 2, r.wide / 2).map((v) => v.toFixed(0)).join().padEnd(10), `${r.long.toFixed(0)}x${r.wide.toFixed(1)}`.padEnd(9), `eave ${(r.eave - zero).toFixed(1)} ridge ${(r.ridge - zero).toFixed(1)} miss ${r.miss.toFixed(2)}`, r.ends.join());
  }
}
