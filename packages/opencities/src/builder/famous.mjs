// The trees a place is known for, such as the cherries of the Philosopher's Path in Kyoto. `famousTrees` in place.json lists them, each with the page that says so.
// Nobody recorded the species of most trees on the map, so this names the ones that stand where the page says. A tree whose species is known keeps it.
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { ROUND, shapeIn, tallOf, USUAL, withShape } from "../engine/tree-shapes.mjs";
import { keepOffRoads } from "./curbs.mjs";
import { boxOf, insideOf, project } from "./geo.mjs";
import { shapeOf } from "./plants.mjs";
import { cityTrees } from "./records.mjs";

/** How far from the edge of a street its trees may stand, in half meters. */
const BESIDE = 12;
/** How close to a corner a street must pass, in half meters, and how far its direction may be off, in degrees, to be the one that the corner names. */
const AT = 16, OFF = 20;

/** How far from the edge of a street a planted row stands, in half meters. */
const CURB = 3;
// A road's number is its width in meters, so `wide` is also half its width in half meters.
const pairs = (r) => Array.from({ length: Math.floor(r.length / 2) }, (_, i) => [r[2 * i], r[2 * i + 1]]);
/** How far a point is from a line between two others. */
export function awayFrom([x, y], [ax, ay], [bx, by]) {
  const dx = bx - ax, dy = by - ay, t = Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy || 1)));
  return Math.hypot(x - ax - dx * t, y - ay - dy * t);
}

/** Where the other direction of a street passes a spot on it: straight to one side, 5 to 35 m away. `dx` and `dy` are the way the street goes there. */
function beside([x, y], [dx, dy], lines) {
  let best = null, least = 70;
  const long = Math.hypot(dx, dy);
  for (const { line } of lines) for (let j = 1; j < line.length; j++) {
    const [ux, uy] = line[j - 1], vx = line[j][0] - ux, vy = line[j][1] - uy, k = ((x - ux) * vx + (y - uy) * vy) / (vx * vx + vy * vy || 1);
    if (k < 0 || k > 1 || Math.abs(dx * vx + dy * vy) < 0.94 * long * Math.hypot(vx, vy)) continue;
    const q = [ux + vx * k, uy + vy * k], away = Math.hypot(q[0] - x, q[1] - y);
    if (away > 10 && away < least) { least = away; best = q; }
  }
  return best;
}

/**
 * The lines of an entry's streets and walks. `between` holds two spots, and keeps only the stretch from one to the other.
 * A walk is a path that the map has no name for, such as an avenue inside a park, with its spots and its width in meters.
 */
export function linesOf(entry, map) {
  const lines = (entry.streets ?? []).flatMap((name) => streetLines(name, map)), p = project(map.center);
  for (const { line, wide = 6 } of entry.walks ?? []) lines.push({ wide, walk: true, line: line.map(([lat, lon]) => p.to({ lat, lon })) });
  if (!entry.between) return lines;
  const [a, b] = entry.between.map(([lat, lon]) => project(map.center).to({ lat, lon })), dx = b[0] - a[0], dy = b[1] - a[1], at = ([x, y]) => ((x - a[0]) * dx + (y - a[1]) * dy) / (dx * dx + dy * dy);
  // Another town on the map can have a street of the same name, so only what is within 1 km of the line between the two spots counts.
  const beyond = ([x, y]) => Math.abs((x - a[0]) * dy - (y - a[1]) * dx) > 2000 * Math.hypot(dx, dy);
  return lines.flatMap(({ wide, walk, line }) => {
    const parts = [];
    if (line.every(beyond)) return parts;
    for (let i = 1; i < line.length; i++) {
      const s = at(line[i - 1]), t = at(line[i]), on = (k) => [0, 1].map((n) => Math.round(line[i - 1][n] + (line[i][n] - line[i - 1][n]) * k)), cut = (edge) => (s === t ? -1 : (edge - s) / (t - s));
      const ends = [s >= 0 && s <= 1 ? 0 : null, t >= 0 && t <= 1 ? 1 : null, cut(0), cut(1)].filter((k) => k !== null && k >= 0 && k <= 1);
      if (Math.max(...ends) > Math.min(...ends)) parts.push({ wide, walk, line: [on(Math.min(...ends)), on(Math.max(...ends))] });
    }
    return parts;
  });
}

/** The lines of a street by its name, each with its width. The names come from road-facts.json, or else from the corners in signs.json. */
export function streetLines(name, { scene, roadFacts, signs, center }) {
  const roads = scene.roads.map(([wide, ...r]) => ({ wide, line: pairs(r) })), index = roadFacts?.names.indexOf(name) ?? -1;
  if (index > 0) {
    const found = roads.filter((_, i) => roadFacts.roads.name[i] === index);
    if (found.length) return found;
  }
  const p = project(center), at = new Set(signs?.names.flatMap((n, i) => (n.includes(name) ? [i] : [])) ?? []);
  const corners = at.size ? signs.corners.flatMap(([lat, lon, ...streets]) => {
    const ways = [];
    for (let i = 0; i < streets.length; i += 2) if (at.has(streets[i])) ways.push(streets[i + 1]);
    return ways.map((way) => [p.to({ lat, lon }), way]);
  }) : [];
  const found = roads.filter(({ line }) => corners.some(([spot, way]) => line.some((b, i) => {
    if (!i || awayFrom(spot, line[i - 1], b) > AT) return false;
    const turn = Math.abs((Math.atan2(b[0] - line[i - 1][0], b[1] - line[i - 1][1]) * 180) / Math.PI - way) % 180;
    return Math.min(turn, 180 - turn) <= OFF;
  })));
  // A corner of a street with two roadways names only the nearer one, so the other comes along.
  const twin = ({ wide, line }) => line.length > 1 && line.every((b, i) => !i || beside([(b[0] + line[i - 1][0]) / 2, (b[1] + line[i - 1][1]) / 2], [b[0] - line[i - 1][0], b[1] - line[i - 1][1]], found.filter((o) => o.wide === wide)));
  return [...found, ...roads.filter((road) => !found.includes(road) && twin(road))];
}

/** Spots down the middle of a street whose two directions run apart, halfway between them. A street drawn as one road has no such strip on the map. */
function between(lines, apart) {
  const spots = [], step = 4;
  for (const [n, { line }] of lines.entries()) for (let i = 1; i < line.length; i++) {
    const [ax, ay] = line[i - 1], dx = line[i][0] - ax, dy = line[i][1] - ay, long = Math.hypot(dx, dy);
    for (let t = step / 2; t < long; t += step) {
      const x = ax + (dx * t) / long, y = ay + (dy * t) / long;
      const across = beside([x, y], [dx, dy], lines.slice(n + 1));
      if (across) { const q = [(x + across[0]) / 2, (y + across[1]) / 2]; if (spots.every((o) => Math.hypot(o[0] - q[0], o[1] - q[1]) >= apart)) spots.push(q); }
    }
  }
  return spots;
}

/** Spots on a line, `apart` half meters from one another. */
function along(line, apart) {
  const spots = [];
  let left = apart / 2;
  for (let i = 1; i < line.length; i++) {
    const [ax, ay] = line[i - 1], dx = line[i][0] - ax, dy = line[i][1] - ay, long = Math.hypot(dx, dy);
    for (; left < long; left += apart) spots.push([ax + (dx * left) / long, ay + (dy * left) / long]);
    left -= long;
  }
  return spots;
}

/** Spots along a street for a row on each side, or one down its middle, `apart` half meters from one another. */
export function rowsAlong(lines, apart, middle = false) {
  if (middle) return [...between(lines.filter((l) => !l.walk), apart), ...lines.filter((l) => l.walk).flatMap(({ line }) => along(line, apart))];
  const spots = [];
  for (const { wide, line } of lines) for (const side of [-1, 1]) {
    let left = apart / 2;
    for (let i = 1; i < line.length; i++) {
      const [ax, ay] = line[i - 1], dx = line[i][0] - ax, dy = line[i][1] - ay, long = Math.hypot(dx, dy), out = side * (wide + CURB);
      for (; left < long; left += apart) {
        const at = [ax + (dx * left) / long, ay + (dy * left) / long], spot = [at[0] - (dy * out) / long, at[1] + (dx * out) / long], other = beside(at, [dx, dy], lines);
        // Trams often run between the two directions, so a row stands only on the outside.
        if (!other || Math.hypot(spot[0] - other[0], spot[1] - other[1]) > Math.hypot(at[0] - other[0], at[1] - other[1])) spots.push(spot);
      }
      left -= long;
    }
  }
  return spots;
}

/** Tells whether a tree has room at a spot: no building, water or road, and no other tree close by. */
function roomOn({ scene }, lines) {
  const ringsOf = (list) => list.map((r) => ({ box: boxOf(r), holds: insideOf(r) }));
  const near = lines.reduce(([a, b, c, d], { line }) => { const q = boxOf(line); return [Math.min(a, q[0]), Math.min(b, q[1]), Math.max(c, q[2]), Math.max(d, q[3])]; }, [Infinity, Infinity, -Infinity, -Infinity]);
  const touches = (r) => { const [a, b, c, d] = boxOf(r); return a < near[2] + 60 && c > near[0] - 60 && b < near[3] + 60 && d > near[1] - 60; };
  const solid = ringsOf([...scene.buildings.map((b) => pairs(b.slice(2))), ...(scene.parts ?? []).map((b) => pairs(b.slice(10))), ...scene.water.map(pairs)].filter((r) => r.length > 2 && touches(r)));
  const roads = scene.roads.map(([wide, ...r]) => ({ wide, line: pairs(r) })).filter((r) => r.wide > 6 && touches(r.line));
  return ([x, y]) => {
    for (const { box, holds } of solid) if (x > box[0] - 3 && x < box[2] + 3 && y > box[1] - 3 && y < box[3] + 3 && (holds([x, y]) || holds([x + 3, y]) || holds([x - 3, y]) || holds([x, y + 3]) || holds([x, y - 3]))) return false;
    return !roads.some(({ wide, line }) => line.some((b, i) => i && awayFrom([x, y], line[i - 1], b) < wide + 1));
  };
}

/** Tells whether a spot is on one of an entry's streets or in one of its parks, or null when the map has none of them. */
export function groundOf(entry, map) {
  const p = project(map.center), tests = [];
  for (const { wide, line } of linesOf(entry, map)) {
    const reach = wide + BESIDE, [x0, y0, x1, y1] = boxOf(line);
    tests.push(([x, y]) => x > x0 - reach && x < x1 + reach && y > y0 - reach && y < y1 + reach && line.some((b, i) => i && awayFrom([x, y], line[i - 1], b) <= reach));
  }
  for (const [lat, lon] of entry.parks ?? []) {
    const spot = p.to({ lat, lon });
    // A park often holds smaller lawns, so the largest green area around the spot counts.
    const rings = map.scene.green.map(pairs).filter((r) => { const [x0, y0, x1, y1] = boxOf(r); return spot[0] > x0 && spot[0] < x1 && spot[1] > y0 && spot[1] < y1 && insideOf(r)(spot); });
    const size = (r) => { const [x0, y0, x1, y1] = boxOf(r); return (x1 - x0) * (y1 - y0); };
    const ring = rings.sort((a, b) => size(b) - size(a))[0];
    // The city's own list has the trees on the sidewalk around a park too.
    if (ring) tests.push(insideOf(ring), ...(entry.listed ? [(q) => ring.some((b, i) => awayFrom(q, ring.at(i - 1), b) <= 2 * BESIDE)] : []));
  }
  return tests.length ? (spot) => tests.some((t) => t(spot)) : null;
}

/** An order for trees that looks random and never changes, so the same ones are chosen every time. */
const lot = (x, y) => { const s = Math.sin(x * 12.9898 + y * 78.233) * 43758.5453; return s - Math.floor(s); };

/** Trees of a kind stand together in groves of about 40 m, so whole groves come before the next one. */
const order = (x, y) => lot(Math.floor(x / 80), Math.floor(y / 80)) + lot(x, y) / 1e4;

/**
 * Names the trees that a place is known for. `count` is how many a page gives, where other trees stand among them. Without a number, `share` is an estimate, such as 0.5.
 * `only` says that no other kind stands there, so a tree that the map just calls broad-leaved is one too.
 * An entry with `listed` instead of a species plants every tree that the city's own list has there.
 * `known` holds the city's own list as [east, north, shape, height in meters]. One of its famous trees that the map left out is planted.
 */
export function nameFamous(rows, entries, map, known = []) {
  const out = [...rows], said = [], { roads, decks = [], buildings = [], parts = [] } = map.scene;
  const solid = known.length ? [...buildings.map((b) => pairs(b.slice(2))), ...parts.map((b) => pairs(b.slice(10)))].filter((r) => r.length > 2).map((ring) => ({ ring })) : [];
  for (const entry of entries) {
    const on = groundOf(entry, map), shape = entry.listed ? null : shapeOf(entry.species);
    if (!on) { said.push({ entry, named: 0, planted: 0, missing: true }); continue; }
    const there = [];
    for (let i = 0; i < out.length; i += 3) if (on([out[i], out[i + 1]])) there.push(i);
    let planted = 0;
    // The list and the map differ by a meter or two, which would leave some of its trees standing in a lane.
    const listed = known.filter(([x, y, kind]) => (entry.listed || kind === shape) && on([x, y])).map(([x, y, kind, tall]) => [x, y, tall, kind]);
    for (const [x, y, tall, kind] of listed.length ? keepOffRoads(listed, roads, decks, solid) : []) {
      const near = there.filter((i) => Math.hypot(out[i] - x, out[i + 1] - y) < 8);
      if (near.some((i) => shapeIn(out[i + 2]) === kind)) continue;
      // The list knows this tree, so a nameless one right beside it is the same tree.
      const same = near.find((i) => shapeIn(out[i + 2]) === USUAL);
      if (same !== undefined) { out[same + 2] = withShape(tallOf(out[same + 2]), kind); continue; }
      there.push(out.length);
      out.push(Math.round(x), Math.round(y), withShape(Math.round(tall * 10), kind));
      planted++;
    }
    if (entry.listed) { said.push({ entry, trees: there.length, named: 0, planted, all: there.length }); continue; }
    // The page says that they line the street, and the map has too few. Their spots are estimated.
    if (entry.rows) {
      const middle = entry.rows === "middle", lines = linesOf(entry, map), room = roomOn(map, lines), tall = entry.tall ?? 9;
      const long = lines.reduce((s, { line }) => s + line.reduce((t, b, i) => t + (i ? Math.hypot(b[0] - line[i - 1][0], b[1] - line[i - 1][1]) : 0), 0), 0) * (middle ? 1 : 2);
      const apart = Math.max(12, Math.min(40, entry.apart ? entry.apart * 2 : entry.count ? long / entry.count : 24)), taken = new Map(), cell = (x, y) => `${Math.floor(x / apart)},${Math.floor(y / apart)}`;
      const put = (x, y) => { const k = cell(x, y), l = taken.get(k); if (l) l.push([x, y]); else taken.set(k, [[x, y]]); };
      for (let i = 0; i < out.length; i += 3) put(out[i], out[i + 1]);
      for (const [x, y] of rowsAlong(lines, apart, middle).map((q) => q.map(Math.round))) {
        let free = true;
        for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) for (const [u, v] of taken.get(cell(x + a * apart, y + b * apart)) ?? []) if (Math.hypot(u - x, v - y) < apart * 0.7) free = false;
        if (!free || !room([x, y])) continue;
        there.push(out.length);
        out.push(x, y, withShape(Math.round(tall * (8.5 + 3 * lot(x, y))), shape));
        put(x, y);
        planted++;
      }
    }
    const have = there.filter((i) => shapeIn(out[i + 2]) === shape).length;
    // Where the city's own list has the place's famous trees, it knows better than a page which ones they are.
    const nameless = known.some(([x, y, kind]) => kind === shape && on([x, y])) ? [] : there.filter((i) => shapeIn(out[i + 2]) === USUAL || (entry.only && shapeIn(out[i + 2]) === ROUND)).sort((a, b) => order(out[a], out[a + 1]) - order(out[b], out[b + 1]));
    const named = nameless.slice(0, entry.count ? Math.max(0, entry.count - have) : Math.max(0, Math.round((nameless.length + have) * (entry.share ?? 1)) - have));
    for (const i of named) out[i + 2] = withShape(tallOf(out[i + 2]), shape);
    said.push({ entry, trees: there.length, named: named.length, planted, all: have + named.length });
  }
  return { rows: Int16Array.from(out), said };
}

/** Names and plants the trees in `famousTrees` in a place's place.json, and changes nothing else. */
export async function addFamousTrees(folder, say = () => {}, list) {
  const json = (name) => (existsSync(join(folder, name)) ? JSON.parse(readFileSync(join(folder, name), "utf8")) : null), place = json("place.json");
  if (!place.famousTrees?.length) return [];
  const bytes = readFileSync(join(folder, "trees.bin")), rows = new Int16Array(bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.length)), p = project(place.center);
  if (!list) {
    const { lat, lon } = p.from([place.reach * 2, place.reach * 2]), [north, east] = [lat - place.center[0], lon - place.center[1]];
    list = (await cityTrees(place.center, [place.center[0] - north, place.center[1] - east, lat, lon], true))?.list ?? [];
  }
  const edge = place.reach * 2, known = list.filter((t) => t.shape && t.tall).map((t) => [...p.exact(t), t.shape, t.tall]).filter(([x, y]) => Math.max(Math.abs(x), Math.abs(y)) <= edge);
  const { rows: named, said } = nameFamous(rows, place.famousTrees, { center: place.center, scene: json("scene.json"), roadFacts: json("road-facts.json"), signs: json("signs.json") }, known);
  writeFileSync(join(folder, "trees.bin"), Buffer.from(named.buffer));
  for (const { entry, missing, named: n, planted, all } of said) say(`${entry.species ?? "All listed trees"} ${entry.streets?.join(", ") ?? [...(entry.parks ?? []), ...(entry.walks ?? []).map((w) => w.line[0])].map((q) => q.join(", ")).join("; ")}: ${missing ? "the map has no such street or park." : `${all} in all, ${n} named and ${planted} planted.`}`);
  return said;
}
