// Cut the stream before drawing it. Repeat with --from an older scene.json. --dry writes nothing.
import { readFileSync, readdirSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { footing, groundOf } from "../../../packages/opencities/src/engine/hills.ts";
import { pairs } from "../../../packages/opencities/src/engine/facades.ts";
import { apart } from "../../../packages/opencities/src/engine/pick.ts";
import { BUSY } from "../../../packages/opencities/src/builder/roads.mjs";
import { fingerprint } from "../../../packages/opencities/src/engine/road-facts.ts";
import { atX, bed, bridges, cap, channel, end, folder, lamps, onStream, prepare, put, section, sections, SIDEWALK, spot, street, stretches, wall, water, walkway } from "./cheonggyecheon-line.mjs";

const { min, max, abs, floor, round, ceil, hypot } = Math;
const from = process.argv.indexOf("--from"), file = from >= 0 ? process.argv[from + 1] : folder + "scene.json";
const read = (path) => JSON.parse(readFileSync(path, "utf8")), original = read(file);
const facts = read(join(dirname(file), "road-facts.json")), trees = readFileSync(join(dirname(file), "trees.bin"));
let scene = structuredClone(original);
if (scene.hills.fine) throw new Error("Already cut. Use --from with the original scene.json.");
if (facts.fits !== fingerprint(scene)) throw new Error("Road facts do not match this scene.");
// One-meter cells fit both triangles of the ramp inside three meters of paving.
const { half, low, across } = scene.hills, n = 32, small = 2 * half / ((across - 1) * n);
const point = (i, j) => [i * small - half, half - j * small], key = (i, j) => j * across * n + i;
const dm = (v) => round((v - low) * 10), fade = (d, wide = 3.5) => { const u = min(1, max(0, (d - 4.5) / wide)); return 1 - u * u * (3 - 2 * u); };
const buildings = [...original.buildings.map((r) => r.slice(2)), ...original.parts.map((r) => r.slice(10))].map(pairs)
  .filter((r) => r.some(({ x, y }) => { const q = onStream([x, y]); return q && q[0] > -25 && q[0] < end + 25 && abs(q[1]) - abs(wall(...q)) < 26; }));
const space = ([x, y]) => min(...buildings.map((ring) => apart(ring, x, y)));
const old = groundOf(scene.hills), lifted = new Set();
function height(i, j) {
  const [x, y] = point(i, j), v = old(x, -y) + low, here = onStream([x, y]);
  if (!here) return dm(v);
  const [s, t] = here, behind = max(t - wall(s, 1), wall(s, -1) - t);
  // Level ground reaches farther at a bridge, and narrows again over the next ten meters.
  const beyond = max(-s, s - end), extra = max(0, ...bridges.map((b) => {
    const off = max(0, b.from - 2 - s, s - b.to - 2) / 10;
    return off < 1 ? (b.lanes ? 7 : 4.5) * (1 - off * off * (3 - 2 * off)) : 0;
  }));
  // The higher the old street, the longer the slope up to it.
  const free = abs(t) < 40 ? space(spot(s, wall(s, t))) - 4.5 - extra : 0;
  const wide = 3.5 + min(3.5, max(0, min(3 * abs(street(s) - v) - 1, free - 3.5)));
  const plaza = s < 0 && s >= -10 && abs(t) < 8;
  // Return to the original height before the first tree beyond Samilgyo.
  const east = s > end && behind < -2 ? min(1, max(0, (end + 6.4 - s) / 1.6)) : 1;
  const weight = plaza ? 1 : fade(behind - extra, wide) * fade(beyond - min(extra, 4.5)) * east;
  return dm(v + (street(s) - v) * weight);
}

// Two convex shapes overlap unless an edge of either separates them.
function separate(a, b) {
  return a.some(([x, y], i) => {
    const [u, v] = a[(i + 1) % a.length];
    return b.every(([e, f]) => (u - x) * (f - y) < (v - y) * (e - x));
  });
}
const dipped = new Set(), chosen = new Set();
function lower(triangle, strip) {
  const p = triangle.map(([i, j]) => point(i, j));
  if (separate(p, strip) || separate(strip, p)) return;
  for (const [i, j] of triangle) {
    dipped.add(key(i, j));
    // A lowered corner on an ordinary side would be straightened out by finerOf.
    for (const x of [i - 1, i]) for (const y of [j - 1, j]) chosen.add(floor(y / n) * across + floor(x / n));
  }
}
const edge = (s, side) => spot(s, wall(s, side));
for (const stretch of stretches) {
  for (const [a, b] of sections(stretch)) {
    const strip = [edge(a, -1), edge(b, -1), edge(b, 1), edge(a, 1)];
    const xs = strip.map(([x]) => (x + half) / small), ys = strip.map(([, y]) => (half - y) / small);
    // Keep the outer seam beyond the paving and the bridge approaches.
    for (let i = floor((min(...xs) - 15) / n); i <= (max(...xs) + 15) / n; i++)
      for (let j = floor((min(...ys) - 15) / n); j <= (max(...ys) + 15) / n; j++) chosen.add(j * across + i);
    for (let i = floor(min(...xs)); i <= max(...xs); i++) for (let j = floor(min(...ys)); j <= max(...ys); j++) {
      const nw = [i, j], ne = [i + 1, j], sw = [i, j + 1], se = [i + 1, j + 1];
      lower([nw, sw, ne], strip);
      lower([se, ne, sw], strip);
    }
  }
}
function up(i, j) {
  if (!dipped.has(key(i, j))) return height(i, j);
  const [s, t] = onStream(point(i, j));
  // streetsOf spans 3 m between samples. Its sidewalk triangles can cut the corner
  // of the ramp even where the terrain is hidden. Recess the footing under the wall.
  const behind = abs(t) - abs(wall(s, t));
  return dm(bed(s) - (behind > -1.6 ? 1.6 : 0));
}
const changes = (list) => list.map((v, i) => v - (i ? list[i - 1] : 0));
const squares = [...chosen].sort((a, b) => a - b), fine = [];
for (const k of squares) for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) fine.push(up(k % across * n + i, floor(k / across) * n + j));
const coarse = scene.hills.steps.map((_, k) => up(k % across * n, floor(k / across) * n));
scene.hills = { ...scene.hills, steps: changes(coarse), fine: { across: n, squares: changes(squares), steps: changes(fine) } };
const drawn = groundOf(scene.hills), ground = ([x, y]) => drawn(x, -y) + low;
let looked = 0, worst = 0, clear = Infinity, margin = 0;
for (const { from, to } of stretches) {
  for (let i = 0; i <= ceil((to - from) * 2); i++) {
    const s = min(to, from + i / 2), a = wall(s, -1), b = wall(s, 1);
    const left = section(s, 1).shore, right = section(s, -1).shore;
    for (const side of [-1, 1]) margin = max(margin, abs(ground(spot(s, wall(s, side) + side * cap)) - street(s)));
    for (let j = 0; j <= ceil((b - a) * 2); j++) {
      const t = min(b, a + j / 2), y = ground(spot(s, t)), bank = t > left || t < right;
      if (!bank) worst = max(worst, abs(y - bed(s)));
      clear = min(clear, (bank ? walkway(s) : water(s)) - y);
      looked++;
    }
  }
}
console.log(`${squares.length} fine squares. ${looked} channel samples at 0.5 m: bed error at most ${worst.toFixed(3)} m, clearance at least ${clear.toFixed(3)} m.`);
console.log(`Street error 3 m behind walls: ${margin.toFixed(3)} m.`);
if (worst > 0.065 || clear < 0.25 || margin > 0.065) throw new Error("Ground breaks through the channel or misses the cap.");

// Store each shared junction once, including the ends of the roads about to become decks.
const nodes = new Map(), distance = ([x, y], [a, b]) => hypot(x - a, y - b);
function node(p) {
  const key = p.join();
  if (!nodes.has(key)) nodes.set(key, { p, q: onStream(p), width: 0, at: p });
  return nodes.get(key);
}
const behind = ([s, t]) => abs(t) - abs(wall(s, t));
const beside = (q) => q && q[0] >= 0 && q[0] <= end && behind(q) < 10;
const roads = original.roads.map(([width, ...flat], i) => {
  const line = pairs(flat).map(({ x, y }) => node([x, y]));
  const [a, b] = line.map((p) => p.q);
  const bridge = line.length === 2 && a && b && a[1] * b[1] < -50 && bridges.find((r) => [a, b].every(([s]) => s > r.from && s < r.to));
  if (bridge) lifted.add(i);
  return { i, width, line, bridge };
});
// Keep the same width along a road. Where there is little space between buildings and
// the granite, the available strip sets a tighter limit than the map's estimated width.
// The viewer drives cars only along streets of at least BUSY meters.
for (const r of roads) {
  if (r.bridge || !r.line.some(({ q }) => beside(q))) continue;
  r.width = min(BUSY, r.width);
  for (let i = 1; i < r.line.length; i++) {
    const a = r.line[i - 1].p, b = r.line[i].p, n = ceil(distance(a, b) / 2);
    for (let j = 0; j <= n; j++) {
      const q = onStream(a.map((v, k) => v + (b[k] - v) * j / n));
      if (!beside(q)) continue;
      const [s, t] = q, edge = spot(s, wall(s, t));
      r.width = min(r.width, max(5, floor(space(edge) - 4.4)));
    }
  }
  for (const p of r.line) if (beside(p.q)) p.width = max(p.width, r.width);
}
function move(p, width) {
  const [s, t] = onStream(p), side = Math.sign(t), w = wall(s, side);
  // Leave room for a row of trees between the paving and the lane where the buildings allow it.
  const target = max(3.4 + width / 2, min(max(abs(t - w), 6.7 + width / 2), space(spot(s, w)) - width / 2 - 0.65));
  let best, least = Infinity;
  for (let d = 3.1 + width / 2; d <= target + 0.65; d += 0.05) {
    const at = spot(s, w + d * side).map((v) => round(v * 2) / 2);
    const off = behind(onStream(at)), miss = abs(off - target);
    if (off < 3.25 + width / 2 || miss >= least || space(at) < width / 2 + 0.52) continue;
    best = at; least = miss;
  }
  if (!best) throw new Error(`No room for ${width} m at ${p} (s ${s}).`);
  return best;
}
for (const p of nodes.values()) if (p.width) p.at = move(p.p, p.width);
// A short link between a bridge and its junction can round to a single point.
for (const { line, i } of roads) for (let j = 1; j < line.length; j++) {
  const a = line[j - 1], b = line[j];
  if (!a.width || distance(a.at, b.at)) continue;
  const outer = behind(a.q) > behind(b.q) ? a : b, [s, t] = outer.q;
  outer.at = spot(s, wall(s, t) + Math.sign(t) * (behind(onStream(outer.at)) + 0.85)).map((v) => round(2 * v) / 2);
  console.log(`Preserved short approach ${i}.`);
}
// Insert a bend only if the chord cuts the paving or a building.
function fit(a, b, width, depth = 0) {
  const n = ceil(distance(a, b) / 0.4);
  let worst = 0, cut;
  for (let i = 1; i < n; i++) {
    const p = a.map((v, j) => v + (b[j] - v) * i / n), q = onStream(p);
    if (!beside(q)) continue;
    const error = max(3.21 - behind(q), 0.51 - space(p)) + width / 2;
    if (error > worst) { worst = error; cut = p; }
  }
  if (!cut) return [];
  const m = move(cut, width);
  if (depth > 12 || !distance(a, m) || !distance(b, m)) throw new Error(`Cannot fit road at ${cut}, miss ${worst}.`);
  return [...fit(a, m, width, depth + 1), m, ...fit(m, b, width, depth + 1)];
}
const single = new Set(original.oneWay.roads), changed = [], close = [];
let nearestWall = Infinity, nearestBuilding = Infinity;
scene.roads = []; scene.oneWay.roads = [];
for (const { width, line, i, bridge } of roads) {
  if (bridge) continue;
  const out = [line[0].at], local = line.some((p) => p.width);
  for (let j = 1; j < line.length; j++) {
    const a = line[j - 1].at, b = line[j].at;
    if (local) out.push(...fit(a, b, width));
    out.push(b);
  }
  // Only busy streets carry simulated cars. The original direction stays in road-facts.
  if (single.has(i) && width >= BUSY) scene.oneWay.roads.push(scene.roads.length);
  scene.roads.push([width, ...out.flatMap(([x, y]) => [round(2 * x), round(2 * y)])]);
  const shift = max(...line.map((p) => distance(p.at, p.p)));
  if (shift || out.length !== line.length || width !== original.roads[i][0]) changed.push([i, width, shift.toFixed(2), out.length - line.length]);
  for (let j = 1; j < out.length; j++) {
    const a = out[j - 1], b = out[j], n = max(1, ceil(distance(a, b) / 0.1));
    if (min(a[0], b[0]) > 120 || max(a[0], b[0]) < -760 || min(a[1], b[1]) > -550 || max(a[1], b[1]) < -765) continue;
    for (let k = 0; k <= n; k++) {
      const p = a.map((v, z) => v + (b[z] - v) * k / n), q = onStream(p);
      if (!q || q[0] < 0 || q[0] > end) continue;
      const gap = behind(q) - width / 2;
      nearestWall = min(nearestWall, gap);
      if (gap < 7) nearestBuilding = min(nearestBuilding, space(p) - width / 2);
      if (gap < 3) { close.push(i); break; }
    }
  }
}
console.log("Road, width, largest junction move (m), bends added:\n" + changed.map((r) => r.join(" ")).join("\n"));
console.log(`Roads within 3 m: ${close.join(", ") || "none"}. Minimum clearance: ${nearestWall.toFixed(2)} m to walls, ${nearestBuilding.toFixed(2)} m to buildings beside the stream.`);
if (nearestWall < 3.2 || nearestBuilding < 0.5) throw new Error("Check the road clearances.");

function deck(width, ends, i) {
  const walk = i === undefined, index = scene.decks.length;
  const at = (p) => {
    const [s] = onStream(p), y = ground(p), level = street(s) + (walk ? 0.025 : 0);
    if (abs(y - street(s)) > 0.08) throw new Error(`Uneven deck end at ${p}: ${y} vs ${street(s)}`);
    return [round(p[0] * 2), round(p[1] * 2), round(200 * (min(y + 0.045, max(y - 0.045, level)) - low)) / 100];
  };
  scene.decks.push([width, ...ends.flatMap(at)]);
  scene.deckColors.push(walk ? SIDEWALK : "");
  if (walk) (scene.deckPaths ??= {})[index] = "walk";
  else if (single.has(i)) scene.oneWay.decks.push(index);
  for (const k of ["name", "kind"]) facts.decks[k].push(walk ? 0 : facts.roads[k][i]);
}
/** decksOf draws its own low rail in pieces of up to 3.5 m wherever the deck is higher than the ground.
 * Choose a length whose last raised piece stops at our railing, or people climb it like a step. */
function ends(s, width) {
  for (let reach = 3; reach <= 7; reach += 0.25) {
    const line = [-1, 1].map((side) => spot(s, wall(s, side) + side * reach).map((v) => round(v * 2) / 2)), [a, b] = line;
    const long = distance(a, b), n = ceil(long / 3.5), out = [(b[1] - a[1]) / long, (a[0] - b[0]) / long];
    const at = (u, way) => a.map((v, i) => v + (b[i] - v) * u + way * out[i] * width / 2);
    let past = 0;
    for (let k = 0; k < n; k++) for (const way of [-1, 1]) if (street(s) - ground(at((k + 0.5) / n, way)) > 0.02)
      for (const u of [k / n, (k + 1) / n]) past = max(past, behind(onStream(at(u, way))));
    if (past < 1.3) return line;
  }
  throw new Error(`The map's rail sticks out at ${s}.`);
}
for (const b of bridges) {
  const lanes = roads.filter((r) => r.bridge === b);
  if (lanes.length !== b.lanes) throw new Error(`Check the crossings at ${b.key}.`);
  for (const r of lanes) deck(r.width, r.line.map((p) => p.at), r.i);
  // Fill the gaps between the outside railings and the lanes, including the wide median at Samilgyo.
  const bands = lanes.map(({ width, line }) => {
    const s = line.map((p) => onStream(p.at)[0]);
    return [max(...s) - width / 2 - 0.8, min(...s) + width / 2 + 0.8];
  }).sort(([a], [b]) => a - b);
  let start = b.from;
  for (const [a, next] of [...bands, [b.to, b.to]]) {
    if (a - start > 0.05) {
      const s = (start + a) / 2;
      const width = max(2, a - start + 0.65);
      deck(width, ends(s, width));
    }
    start = next;
  }
  console.log(`${b.key}: ${lanes.map((r) => r.i).join(", ") || "footbridge"}`);
}
for (const k of ["name", "kind"]) facts.roads[k] = facts.roads[k].filter((_, i) => !lifted.has(i));
facts.fits = fingerprint(scene);
for (const name of readdirSync(folder + "models").sort()) if (name.endsWith(".json") && !name.startsWith("cheonggyecheon-")) scene = put(scene, read(`${folder}models/${name}`));

// Compare the feet, not the roofs. The viewer starts the walls at the lowest corner of each ring.
const changesAt = [];
function compare(kind, id, x, y, before = old(x, -y) + low, after = ground([x, y])) {
  if (abs(before - after) <= 0.15) return;
  // Shortening a road at the bridge also shifts its later lamps, beyond the survey strip.
  const q = onStream([x, y]), level = street(q ? q[0] : atX(x));
  changesAt.push([kind, id, round(x), round(y), (before - level).toFixed(2), (after - level).toFixed(2), q ? (abs(q[1]) - abs(wall(...q))).toFixed(1) : "off-stream"]);
}
for (const [kind, list, start] of [["building", scene.buildings, 2], ["part", scene.parts, 10], ["pier", scene.piers, 0]]) {
  list.forEach((row, i) => {
    const ring = pairs(row.slice(start)), before = footing(old, ring).foot, after = footing(drawn, ring).foot;
    if (abs(before - after) <= 0.15) return;
    const p = ring.find((p) => drawn(p.x, -p.y) === after);
    compare(kind, (start === 2 ? row[0] : row[9]) || i, p.x, p.y, before + low, after + low);
  });
}
for (const m of original.models) if (!m.name?.startsWith("cheonggyecheon-")) {
  const next = scene.models.find((q) => q.name === m.name && q.id === m.id);
  if (next) compare("model", m.name ?? m.id, m.corners[0] / 10, m.corners[2] / 10, low + m.foot / 10, low + next.foot / 10);
}
for (let i = 0; i < trees.length; i += 6) {
  const x = trees.readInt16LE(i) / 2, y = trees.readInt16LE(i + 2) / 2, q = onStream([x, y]);
  if (!q || !channel(q)) compare("tree", i / 6, x, y);
}
scene.posts.forEach(([x, y], i) => compare("post", i, x / 2, y / 2));
// Narrow roads use a different lamp spacing. Compare only the same sites, not
// lamp number ten with a different lamp half a block farther down the street.
const site = (p) => p.map((v) => round(1000 * v)).join();
const previous = new Set(original.roads.flatMap(lamps).map(site));
let newSites = 0;
scene.roads.forEach((r, i) => {
  lamps(r).forEach(([x, y], j) => {
    if (previous.delete(site([x, y]))) compare("lamp", `${i}:${j}`, x, y);
    else newSites++;
  });
});
console.log(`Procedural lamp sites: ${previous.size} gone, ${newSites} new, including those hidden by solids.`);
console.log(`Footing changes > 0.15 m at retained sites: ${changesAt.length}.`);
if (changesAt.length) console.log(["kind id east north old new setback", ...changesAt.map((r) => r.join(" "))].join("\n"));
if (!process.argv.includes("--dry")) {
  prepare(scene);
  writeFileSync(folder + "scene.json", JSON.stringify(scene));
  writeFileSync(folder + "road-facts.json", `${JSON.stringify(facts)}\n`);
  if (from >= 0) {
    writeFileSync(folder + "trees.bin", trees);
    writeFileSync(folder + "facts.json", readFileSync(join(dirname(file), "facts.json")));
  }
}
