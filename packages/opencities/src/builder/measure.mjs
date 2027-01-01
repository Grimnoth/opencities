// Replaces a place's estimated heights with measured ones, and finds its real ground and trees.
import { heightsOf } from "./refresh.mjs";
import { settle } from "./roads.mjs";
import { existsSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { groundFrom } from "./bridges.mjs";
import { area, boxOf, insideOf, middle, project, simplify, tidy } from "./geo.mjs";
import { placeModel } from "./models.mjs";
import { cityRoofs } from "./roofs.mjs";
import * as survey from "./scan.mjs";
import { EMPTY, fillScan } from "./scan.mjs";
import { LEVEL, slim } from "./sections.mjs";

const pairs = (f) => { const r = []; for (let i = 0; i < f.length; i += 2) r.push([f[i], f[i + 1]]); return r; };
const ranked = (list, q) => list[Math.min(list.length - 1, Math.floor(list.length * q))];
/** Two sources that differ by less than this agree. Meters. */
const CLOSE = 2.5;

/** Calls back with every square meter whose middle is inside an outline in half meters. */
export function cells(ring, half, n, each) {
  const [, y0, , y1] = boxOf(ring);
  for (let r = Math.max(0, Math.floor(half - y1 / 2)); r <= Math.min(n - 1, Math.ceil(half - y0 / 2)); r++) {
    const y = (half - r - 0.5) * 2, cross = [];
    ring.forEach(([ax, ay], i) => { const [bx, by] = ring[(i + 1) % ring.length]; if (ay > y !== by > y) cross.push(ax + ((bx - ax) * (y - ay)) / (by - ay)); });
    cross.sort((a, b) => a - b);
    for (let k = 0; k + 1 < cross.length; k += 2) for (let c = Math.max(0, Math.ceil(cross[k] / 2 + half - 0.5)); c <= Math.min(n - 1, Math.floor(cross[k + 1] / 2 + half - 0.5)); c++) each(r * n + c, c, r);
  }
}

/** Ground heights from the scan, on the same grid the map already has. Open water and gaps keep the old height. */
function groundOf(scan, old) {
  const { half, across, steps, low = 0 } = old, cell = (2 * half) / (across - 1), up = new Float32Array(across * across);
  let sum = 0;
  steps.forEach((s, i) => (up[i] = Math.max(0, (sum += s) / 10 + low)));
  for (let j = 0; j < across; j++) for (let i = 0; i < across; i++) {
    const c = Math.round(i * cell - half + scan.half), r = Math.round(j * cell - half + scan.half);
    for (const reach of [8, 20, 45]) {
      const seen = [];
      for (let y = Math.max(0, r - reach); y <= Math.min(scan.n - 1, r + reach); y += 2) for (let x = Math.max(0, c - reach); x <= Math.min(scan.n - 1, c + reach); x += 2) { const v = scan.ground[y * scan.n + x]; if (v !== EMPTY) seen.push(v); }
      if (seen.length < 12) continue;
      up[j * across + i] = Math.max(0, ranked(seen.sort((a, b) => a - b), 0.5) / 10);
      break;
    }
  }
  let before = 0;
  const hills = { half, across, low: 0, steps: Array.from(up, (v) => { const d = Math.round(v * 10), s = d - before; before = d; return s; }) };
  // The viewer's own two triangles per square, so nothing floats or sinks.
  const at = ([x, y]) => {
    const c = Math.min(across - 1.001, Math.max(0, (x / 2 + half) / cell)), r = Math.min(across - 1.001, Math.max(0, (half - y / 2) / cell)), i = Math.floor(c), j = Math.floor(r), u = c - i, v = r - j, k = j * across + i;
    const [a, b, d, e] = [up[k], up[k + 1], up[k + across], up[k + across + 1]];
    return u + v <= 1 ? a + (b - a) * u + (d - a) * v : e + (d - e) * (1 - u) + (b - e) * (1 - v);
  };
  return { hills, at, under: (points) => points.reduce((s, p) => s + at(p), 0) / points.length };
}

/**
 * `npm run new` counts heights from the map's lowest ground, `hills.low`, and a scan counts them from the sea. This moves everything a new scene holds
 * at a height of its own over to the sea's zero: raised roads, their posts, bridge towers and cables, and the country past the edge. The ground follows in `groundOf`.
 * Buildings, stadiums and trees count from the street, falls only say where they run, and peaks are above the sea already.
 */
export function countFromSea(scene) {
  const { low = 0 } = scene.hills;
  if (!low) return 0;
  // Half meters, to one decimal, as roads.mjs and bridges.mjs write them.
  const up = (v) => Math.round((v + low * 2) * 10) / 10;
  for (const d of scene.decks ?? []) for (let i = 3; i < d.length; i += 3) d[i] = up(d[i]);
  for (const q of scene.posts ?? []) q[2] = up(q[2]);
  for (const b of scene.beams ?? []) { b[4] = up(b[4]); b[7] = up(b[7]); }
  // Each step is the change from the one before it, so the first one carries all the rest.
  if (scene.beyond) scene.beyond.steps[0] += Math.round(low * 10);
  return low;
}

/** Where a building's high part stands: up to five rectangles lined up with its longest wall. */
export function towersOf(ring, spots) {
  let long = 0, turn = 0;
  ring.forEach((a, i) => { const b = ring[(i + 1) % ring.length], d = Math.hypot(b[0] - a[0], b[1] - a[1]); if (d > long) [long, turn] = [d, Math.atan2(b[1] - a[1], b[0] - a[0])]; });
  const co = Math.cos(turn), si = Math.sin(turn), SIZE = 4, at = spots.map(([x, y]) => [x * co + y * si, y * co - x * si]), [u0, v0, u1, v1] = boxOf(at);
  const w = Math.floor((u1 - u0) / SIZE) + 1, h = Math.floor((v1 - v0) / SIZE) + 1, count = new Uint8Array(w * h);
  for (const [u, v] of at) { const k = Math.floor((v - v0) / SIZE) * w + Math.floor((u - u0) / SIZE); if (count[k] < 9) count[k]++; }
  const full = Uint8Array.from(count, (c) => +(c >= 2)), out = [];
  // Fill pinholes, such as a dark roof that sent nothing back.
  for (let j = 1; j + 1 < h; j++) for (let i = 1; i + 1 < w; i++) { const k = j * w + i; if (!full[k] && count[k - 1] + count[k + 1] + count[k - w] + count[k + w] >= 8) full[k] = 1; }
  while (out.length < 5) {
    // The largest filled rectangle, by the usual stack of columns.
    let best = [0];
    const tall = new Int32Array(w);
    for (let j = 0; j < h; j++) {
      const stack = [];
      for (let i = 0; i <= w; i++) {
        const now = i < w ? (tall[i] = full[j * w + i] ? tall[i] + 1 : 0) : 0;
        let start = i;
        while (stack.length && stack.at(-1)[1] >= now) { const [s, t] = stack.pop(); if (t * (i - s) > best[0]) best = [t * (i - s), s, j - t + 1, i, j + 1]; start = s; }
        stack.push([start, now]);
      }
    }
    if ((best[0] * SIZE * SIZE) / 4 < 110) break;
    const [, a, b, c, d] = best;
    for (let j = b; j < d; j++) for (let i = a; i < c; i++) full[j * w + i] = 0;
    out.push([[a, b], [c, b], [c, d], [a, d]].map(([i, j]) => { const u = u0 + i * SIZE, v = v0 + j * SIZE; return [Math.round(u * co - v * si), Math.round(u * si + v * co)]; }));
  }
  return out;
}

/** One building read from the scan alone: its main height, and any tower that stands well above it. */
export function fromScan(ring, found, size) {
  if (found.length < 6 || found.length < size * 0.35) return null;
  const all = [...found].sort((a, b) => a[2] - b[2]).slice(0, Math.max(6, Math.floor(found.length * 0.985))), m = all.length;
  const main = ranked(all, 0.6)[2], peak = all.at(-1)[2];
  if (m < 60) return { main, peak, split: 0 };
  let sum = 0, cut = 0, best = -1;
  const total = all.reduce((s, p) => s + p[2], 0);
  for (let i = 1; i < m; i++) { sum += all[i - 1][2]; const gap = (total - sum) / (m - i) - sum / i, score = i * (m - i) * gap * gap; if (score > best) [best, cut] = [score, i]; }
  const low = all[cut >> 1][2], high = all[(cut + m) >> 1][2];
  return { main, peak, low, high, line: all[cut][2], split: high - low };
}

/** Whether most of the points in a building's high part lie level with those around them, as on a roof. Leaves don't. Each point says so in its fourth number. */
export const isRoof = (points) => points.filter((p) => p[3]).length >= points.length * 0.35;

/** Whether a building surely stood when every scan that was read was made: the map gives an earlier year, or it is a house, which is never as tall as a new tower. */
export function stoodBefore(fact, ...years) {
  const built = Number(/^\d{4}/.exec(fact?.year ?? "")?.[0]);
  return (built > 0 && built < Math.min(...years)) || ["house", "detached", "semidetached_house", "terrace", "bungalow"].includes(fact?.use);
}

/** Whether a scan marks roofs at all. One that doesn't has a handful by mistake at most. */
export function sortedOut({ roof, ground }) {
  let roofs = 0, floor = 0;
  for (let k = 0; k < roof.length; k += 7) { if (roof[k] !== EMPTY) roofs++; if (ground[k] !== EMPTY) floor++; }
  return roofs > floor / 500;
}

/** Whether a scan that fills gaps can be trusted about trees. One that only reaches an empty corner has no roofs there, so its plants are counted instead. */
export function marksTrees({ plant, ground }) {
  let plants = 0, floor = 0;
  for (let k = 0; k < plant.length; k += 7) { if (plant[k] !== EMPTY) plants++; if (ground[k] !== EMPTY) floor++; }
  return plants >= floor / 500;
}

/** The roofs of a scan that fills gaps and marks few or none: a marked roof where there is one, otherwise the highest point. */
export const roofsOf = ({ roof, other }) => roof.map((v, k) => (v === EMPTY ? other[k] : v));

/**
 * The height of a roof under trees. Leaves are rough, and a roof is even whether it is flat or slopes, so its even points tell its height, and otherwise its lowest ones.
 * One crown can look even over most of a hut, so a small roof needs more even points.
 * A home is hardly ever taller than it is wide, so whatever is still taller isn't a roof, and gives null. Each point says in its fifth number whether those around it lie in line with it.
 */
export function belowTrees(points, size, ground, top) {
  const most = Math.max(5, Math.sqrt(size) * 0.9), even = points.filter((p) => p[4]), sure = size < 60 ? 0.5 : 0.3, up = (list, q) => ranked(list.map((p) => p[2]).sort((a, b) => a - b), q);
  if (top - ground <= most || (even.length >= points.length * sure && Math.abs(up(even, 0.55) - top) < CLOSE)) return top;
  return [...(even.length >= 8 ? [up(even, 0.55)] : []), up(points, 0.2)].find((v) => v - ground >= 2 && v - ground <= most) ?? null;
}

/**
 * A section too low for windows has none, but a scan can show that it is a whole wall. Then it gets the look of the largest other section of its building,
 * so a church stays bare. One with a wall color keeps its look, because metal and stone have a color and a low section can't be told from them.
 */
export function lookAgain(p, was, group = []) {
  const size = (q) => Math.abs(area(pairs(q.slice(10))));
  if (p[5] !== 3 || p[6] || p[2] || !slim(size(p), was) || slim(size(p), (p[0] - p[1]) / 2)) return;
  p[5] = group.filter((q) => q !== p).sort((a, b) => size(b) - size(a))[0]?.[5] ?? 0;
}

/**
 * Brings the heights in `facts.json` in line with the highest roof the scan saw on each building. `seen` holds the rows whose height is the scan's own.
 * A height worked out from floors, or a missing one, gives way to the scan. A recorded one is the highest point, which a scan can miss, so it only changes
 * when the roof stands well above it. Then it was the lobby's. A building stays as it was if a part the scan missed stands well above the rest, if the scan
 * has it far below its floors, or if it is from the `year` of the oldest scan or later, because it may not have been finished.
 */
export function factsAfter(facts, { buildings, parts }, seen, year = Infinity) {
  const tops = new Map(), above = (a, b) => a - b > Math.max(CLOSE, b * 0.1);
  let changed = 0;
  for (const [id, half, row] of [...buildings.map((b) => [b[0], b[1], b]), ...parts.map((p) => [p[9], p[0], p])]) { const [top, up] = tops.get(id) ?? [0, 0]; tops.set(id, [Math.max(top, half / 2), seen.has(row) ? Math.max(up, half / 2) : up]); }
  for (const [id, [top, up]] of tops) {
    const f = facts[id], was = f?.height, floors = (was - 0.6) / LEVEL;
    // Nothing is drawn lower than 2.5 m, so that one isn't a measurement.
    if (!f || was === up || up <= 2.5 || above(top, up) || parseInt(f.year) >= year || up < was * 0.6) continue;
    if (was !== undefined && Math.abs(floors - Math.round(floors)) > 0.01 && !above(up, was)) continue;
    f.height = up;
    changed++;
  }
  return changed;
}

export async function measure(folder, say = console.log, { scansFor = survey.scansFor, readScan = survey.readScan, canopyFor: photo } = {}) {
  const open = (f) => JSON.parse(readFileSync(join(folder, f), "utf8")), place = open("place.json"), scene = open("scene.json"), { center } = place;
  if (!place.built) throw new Error(`${place.name} was measured before this command existed.`);
  if (place.measured) throw new Error(`${place.name} is already measured. To measure it again, build it again with "npm run new" first.`);
  if (!scene.hills) throw new Error(`${place.name} is flat, and measuring flat places isn't ready yet.`);
  const half = Math.round(place.reach * 1.05), scans = await scansFor(center, half, say), found = scans[0];
  if (!found) throw new Error(`No public laser scan covers ${place.name} yet.`);
  // Some scans tell the ground from everything else and nothing more, as King County's 2021 one does.
  // The highest point inside a building's outline is then taken for its roof, and the trees the map came with stay.
  const read = async (from, fills = false) => { const s = await readScan(from, center, half, { say, fills }), sorted = sortedOut(s); if (!sorted) s.roof = fills ? roofsOf(s) : s.other; return { s, sorted }; };
  let { s: scan, sorted } = await read(found);
  // Some surveys label roofs but leave every tree unclassified.
  const primaryTrees = sorted && marksTrees(scan), unlabeled = [];
  let hasTrees = primaryTrees;
  const { n } = scan, used = [found];
  for (const more of scans.slice(1)) {
    const next = await read(more, true);
    // Without this, `roof` and `other` are one grid, and it would look filled the second time.
    if (scan.roof === scan.other) scan.other = new Int16Array(n * n).fill(EMPTY);
    if (!next.sorted) next.s.other = new Int16Array(n * n).fill(EMPTY);
    const plants = marksTrees(next.s);
    if (!fillScan(scan, next.s, 32, primaryTrees && !plants ? unlabeled : null)) continue;
    used.push(more);
    hasTrees &&= plants;
    sorted &&= next.sorted || plants;
  }
  // Loaded here, because the list of cities itself needs this file.
  const { isWooded, underTreesIn } = await import("./records.mjs"), wooded = !sorted && isWooded(center), underTrees = underTreesIn(center);
  const evenAt = (k) => [1, n].every((d) => scan.roof[k - d] !== EMPTY && scan.roof[k + d] !== EMPTY && Math.abs(scan.roof[k - d] + scan.roof[k + d] - 2 * scan.roof[k]) <= 3);
  const years = [...new Set(used.map((s) => s.year))].sort((a, b) => b - a).join(" and "), laser = used.length > 1 ? `${years} laser scans` : `${years} laser scan`;
  if (!sorted) say("Where roofs are unmarked, the highest points inside each outline are used.");
  if (!hasTrees) say("Some areas lack tree labels. An infrared photo can help identify trees there.");
  const low = countFromSea(scene), { hills, at, under } = groundOf(scan, scene.hills);
  scene.hills = hills;
  // A contributed model stands on the ground, or gives its road's height above the measured map's zero, so it is placed again.
  if (low && scene.models) scene.models = readdirSync(join(folder, "models")).filter((f) => f.endsWith(".json")).sort().map((f) => placeModel(JSON.parse(readFileSync(join(folder, "models", f), "utf8")), center, groundFrom(hills)));

  // The map sometimes draws a bridge's towers as buildings too. A contributed bridge already has them.
  const { to } = project(center), spot = ([lat, lon]) => to({ lat, lon }), kept = join(folder, "bridges");
  const spans = (existsSync(kept) ? readdirSync(kept).filter((f) => f.endsWith(".json")) : []).map((f) => { const b = JSON.parse(readFileSync(join(kept, f), "utf8")); return { width: b.width, towers: b.towers.map((t) => spot(t.at)), line: [spot(b.ends[0]), ...b.towers.map((t) => spot(t.at)), spot(b.ends[1])] }; });
  scene.buildings = scene.buildings.filter((b) => { const ring = pairs(b.slice(2)); return area(ring) > 400 || !spans.some((q) => q.towers.some(([x, y]) => Math.hypot(ring[0][0] - x, ring[0][1] - y) < 50)); });

  // Which building stands on each square meter. Small ones are drawn last, so a kiosk in a courtyard is kept.
  const groups = new Map();
  for (const p of scene.parts ?? []) groups.set(p[8], [...(groups.get(p[8]) ?? []), p]);
  // A block with a recorded color but no roof shape is measured like any other block.
  const blocks = [...groups.values()].filter((g) => g.length === 1 && !g[0][1] && !g[0][2]).map(([p]) => ({ row: p, id: p[9], was: p[0], f: p.slice(10) }));
  const single = new Set(blocks.map((b) => b.row));
  // A hut under the trees of a park is measured as it is in a wooded city. A scan that marks its roofs doesn't need it.
  const parks = sorted || wooded ? [] : (scene.green ?? []).map((g) => insideOf(pairs(g))), inPark = (ring) => parks.some((park) => park(middle(ring)));
  const homes = [...scene.buildings.map((b) => ({ from: b, id: b[0], was: b[1], f: b.slice(2) })), ...blocks].map(({ f, was, ...b }, i) => { const ring = pairs(f); return { ...b, i, ring, was: was / 2, size: area(ring), ground: under(ring), cells: 0, open: 0, got: [], roofs: [], covered: 0, leafy: wooded || inPark(ring) }; });
  const label = new Int32Array(n * n);
  for (const b of [...homes].sort((a, b) => b.size - a.size)) cells(b.ring, half, n, (k) => { label[k] = b.i + 1; });
  // A tower that the map draws in sections often stands on a base with its own outline. Its roof isn't the base's.
  const sections = [...groups.values()].flat().filter((p) => !single.has(p));
  for (const p of sections) cells(pairs(p.slice(10)), half, n, (k) => { label[k] = 0; });
  const edge = (k) => { const v = label[k]; return label[k - 1] !== v || label[k + 1] !== v || label[k - n] !== v || label[k + n] !== v; };
  for (let r = 1; r + 1 < n; r++) for (let c = 1; c + 1 < n; c++) {
    const k = r * n + c, b = homes[label[k] - 1];
    if (!b) continue;
    b.cells++;
    if (scan.ground[k] !== EMPTY && (scan.roof[k] === EMPTY || scan.roof[k] - scan.ground[k] < 10)) b.open++;
    if (scan.roof[k] !== EMPTY && !edge(k)) b.got.push([(c + 0.5 - half) * 2, (half - r - 0.5) * 2, scan.roof[k] / 10, sorted || [1, -1, n, -n].filter((d) => Math.abs(scan.roof[k + d] - scan.roof[k]) <= 4).length >= 3, b.leafy && evenAt(k)]);
  }

  // The city's own roofs, each given to the building it mostly sits on.
  const city = await cityRoofs(place.id, center, half), pairsSeen = [], said = city ? new Int16Array(n * n).fill(EMPTY) : null;
  for (const { ring, up } of city?.roofs ?? []) cells(ring, half, n, (k) => { said[k] = Math.max(said[k], Math.round(up * 10)); });
  for (const { ring, up } of city?.roofs ?? []) {
    const votes = new Map(), heights = [];
    let size = 0;
    cells(ring, half, n, (k) => { size++; votes.set(label[k], (votes.get(label[k]) ?? 0) + 1); if (scan.roof[k] !== EMPTY) heights.push(scan.roof[k] / 10); });
    const [who, most] = [...votes].sort((a, b) => b[1] - a[1])[0] ?? [];
    if (!who || most < size * 0.5 || size < 8) continue;
    heights.sort((a, b) => a - b);
    const seen = heights.length >= size * 0.5 ? ranked(heights, 0.5) : null, b = homes[who - 1];
    if (seen !== null) pairsSeen.push([up - seen, size, up - b.ground, seen - b.ground, b.id]);
    // The scan is the better ruler. Where they disagree by a lot, one of them is from before something was built, so the taller is right.
    b.roofs.push({ ring, size: most, up: seen !== null && seen > up - CLOSE ? seen : up, seen });
    b.covered += most;
  }

  const known = existsSync(join(folder, "facts.json")) ? open("facts.json") : {};
  const rows = [], keep = [], measured = new Set(), counts = { city: 0, scan: 0, kept: 0, split: 0, sections: 0 };
  let group = Math.max(0, ...groups.keys());
  const parts = (b, tops) => { group++; const [look, wall, roof] = b.row?.slice(5, 8) ?? [0, "", ""]; for (const [ring, top, seen = true] of tops) { const p = [Math.max(5, Math.round(top * 2)), 0, 0, 0, 0, look, wall, roof, group, b.id, ...ring.flat()]; lookAgain(p, b.was); if (seen) measured.add(p); rows.push(p); } counts.split++; };
  const newer = [], empty = homes.filter((b) => b.id && b.cells > 11 && b.open >= b.cells * 0.75).map((b) => b.id);
  for (const b of homes) {
    const from = b.from ?? b.row, set = (h, seen = true) => { from[b.from ? 1 : 0] = Math.max(5, Math.round(h * 2)); if (b.row) lookAgain(from, b.was); if (seen) measured.add(from); (b.from ? keep : rows).push(from); };
    if (b.cells && b.covered >= b.cells * 0.6) {
      counts.city++;
      const roofs = b.roofs.map((r) => ({ ...r, ring: tidy(simplify(r.ring.map((p) => p.map(Math.round)), 1)) })).filter((r) => r.ring && area(r.ring) >= 8);
      const total = roofs.reduce((s, r) => s + r.size, 0), sorted = [...roofs].sort((a, b) => a.up - b.up);
      let run = 0;
      const mid = sorted.find((r) => (run += r.size) >= total / 2);
      if (mid && roofs.length > 1 && roofs.some((r) => Math.abs(r.up - mid.up) > 1.5 && r.size > Math.max(12, total * 0.03))) {
        const ground = under(roofs.flatMap((r) => r.ring)), sections = roofs.map((r) => [r.ring, r.up - ground, r.up === r.seen]);
        if (total < b.cells * 0.92) sections.push([b.ring, sorted[0].up - ground - 0.5, false]);
        parts(b, sections);
      } else set((mid?.up ?? b.was + b.ground) - b.ground, Boolean(mid) && mid.up === mid.seen);
      continue;
    }
    if (underTrees.has(b.id)) { counts.kept++; set(b.was, false); continue; }
    const s = fromScan(b.ring, b.got, b.cells), tall = known[b.id]?.height ?? 0;
    // Unnamed buildings can lack facts, but guesses stay below 28 m. A recorded height far above the scan means it was built since, unless the map says it is older.
    const since = s && b.was > 28 && (!known[b.id] || tall > 28) && s.peak - b.ground < b.was * 0.6 && !stoodBefore(known[b.id], ...used.map((s) => s.year));
    // Dublin's old scan also found building sites, with little more than a fence.
    const up = s ? s.main - b.ground : 0, site = s && found.unsorted && ((b.was > 6 && s.peak - b.ground < 2) || (b.was > 12 && up < 4.5) || (tall > 12 && up < tall * 0.5));
    if (!s || since || site) { if (s) newer.push([b.id, b.was, s.peak - b.ground]); counts.kept++; set(b.was, false); continue; }
    if (b.leafy && b.size < 800) {
      const up = belowTrees(b.got, b.size, b.ground, s.main);
      // Worked out from what shows between the leaves, so it is no measurement.
      if (up !== s.main) { if (up === null) { counts.kept++; set(b.was, false); } else { counts.scan++; set(up - b.ground, false); } continue; }
    }
    counts.scan++;
    const high = s.split > Math.max(8, (s.low - b.ground) * 0.35) ? b.got.filter((p) => p[2] >= s.line) : [];
    // A tree over a low roof isn't a tower. Higher than trees grow, rough points are real, such as a dome of open steel.
    if (high.length && s.high - b.ground < 36 && !isRoof(high)) { set(s.low - b.ground); continue; }
    const towers = high.length ? towersOf(b.ring, high) : [];
    const share = towers.reduce((t, r) => t + Math.abs(area(r)), 0) / b.size;
    if (towers.length && share < 0.88) {
      const ground = under([...b.ring, ...towers.flat()]), all = b.got;
      // What the rectangles leave over can be higher than the lowest roofs.
      const boxes = towers.map(boxOf), rest = all.filter(([x, y]) => !boxes.some(([x0, y0, x1, y1]) => x >= x0 && x <= x1 && y >= y0 && y <= y1)).map((p) => p[2]).sort((a, b) => a - b);
      parts(b, [[b.ring, (rest.length > 20 ? ranked(rest, 0.5) : s.low) - ground], ...towers.map((r) => { const own = []; const [x0, y0, x1, y1] = boxOf(r); for (const p of all) if (p[2] >= s.line && p[0] >= x0 && p[0] <= x1 && p[1] >= y0 && p[1] <= y1) own.push(p[2]); return [tidy(r), ranked(own.sort((a, b) => a - b), 0.5) - ground]; })]);
    } else set((towers.length ? s.high : s.main) - b.ground);
  }
  // Buildings the map already draws in sections keep their shapes and get measured heights.
  const drawn = new Int32Array(n * n);
  sections.map((p, i) => [p, i]).sort((a, b) => a[0][0] - b[0][0]).forEach(([p, i]) => cells(pairs(p.slice(10)), half, n, (k) => { drawn[k] = i + 1; }));
  const views = sections.map(() => ({ size: 0, seen: [], said: [] }));
  drawn.forEach((v, k) => { if (!v) return; const w = views[v - 1]; w.size++; if (scan.roof[k] !== EMPTY) w.seen.push(scan.roof[k] / 10); if (said && said[k] !== EMPTY) w.said.push(said[k] / 10); });
  const nth = new Map(sections.map((p, i) => [p, i]));
  for (const g of groups.values()) {
    if (single.has(g[0])) continue;
    const ground = under(g.flatMap((p) => pairs(p.slice(10)))), old = g.map((p) => [p[0] / 2, p[1] / 2]), tall = Math.max(...old.map(([t]) => t));
    // If the scan saw the tall part, the building is older than the scan, and its low parts can be trusted too.
    const standing = g.some((p, i) => { const { size, seen } = views[nth.get(p)]; return old[i][0] > tall * 0.8 && seen.length >= Math.max(6, size * 0.5) && ranked(seen.sort((x, y) => x - y), 0.5) - ground > old[i][0] * 0.75; });
    const scanned = [], fresh = g.map((p, i) => {
      const { size, seen, said } = views[nth.get(p)], q = p[2] ? 0.95 : 0.5;
      let a = seen.length >= Math.max(6, size * 0.5) ? ranked(seen.sort((x, y) => x - y), q) - ground : null;
      // A taller neighbor leaning over a small roof isn't its peak.
      if (a !== null && p[2] && ranked(seen, 0.5) - ground < a * 0.6) a = null;
      scanned[i] = a;
      const c = said.length >= Math.max(6, size * 0.5) ? ranked(said.sort((x, y) => x - y), 0.5) - ground : null;
      const top = old[i][0];
      // A dome or a spire tops out above the city's flat outline of it, so only the scan can correct one.
      if (p[2]) return a !== null && a > 3 && !(tall > 20 && a < top * 0.6) ? a : null;
      if (c !== null && a !== null && Math.abs(a - c) > CLOSE) return Math.max(a, c);
      if (a !== null && a > 2 && !(!standing && c === null && top > 20 && a < top * 0.6)) return a;
      return c !== null && c > 2 && !(!standing && top > 20 && c < top * 0.6) ? c : null;
    });
    if (fresh.every((v) => v === null)) continue;
    // Sections too thin to measure change by as much as the measured ones around them did.
    const changes = fresh.map((v, i) => (v === null || old[i][0] < 3 ? null : v / old[i][0])).filter((v) => v !== null).sort((a, b) => a - b), change = changes.length ? Math.min(1.3, Math.max(0.7, ranked(changes, 0.5))) : 1;
    // Whatever stands on a section moves with it.
    const lift = (b) => { let best = null, off = 2.1; old.forEach(([t], i) => { if (fresh[i] !== null && Math.abs(t - b) < off) [best, off] = [i, Math.abs(t - b)]; }); return best === null ? b * change : fresh[best]; };
    const next = g.map((p, i) => { const base = old[i][1] ? lift(old[i][1]) : 0; return [base, fresh[i] ?? (old[i][1] ? base + old[i][0] - old[i][1] : old[i][0] * change)]; });
    // A thin section can hide that a low one runs under a tower, and lift everything too far. Nothing may end up above both the map and the scan.
    const peak = g.reduce((m, p) => views[nth.get(p)].seen.reduce((a, v) => Math.max(a, v), m), -Infinity) - ground;
    if (next.some(([, top]) => top > Math.max(tall, peak) + 3)) { counts.kept++; continue; }
    counts.sections++;
    next.forEach(([base, top], i) => {
      const p = g[i];
      p[0] = Math.max(2, Math.round(top * 2)); p[1] = Math.min(p[0] - 1, Math.max(0, Math.round(base * 2))); p[3] = Math.min(p[3], p[0] - p[1]);
      if (fresh[i] !== null && fresh[i] === scanned[i]) measured.add(p);
    });
    g.forEach((p, i) => lookAgain(p, old[i][0] - old[i][1], g));
  }
  scene.buildings = keep;
  scene.parts = [...sections, ...rows];
  counts.facts = factsAfter(known, scene, measured, Math.min(...used.map((s) => s.year)));

  counts.bridges = liftDecks(scan, scene.decks ?? [], at);
  // Supports move with the road they hold up.
  if (scene.posts) { const up = heightsOf(scene.decks); for (const q of scene.posts) q[2] = Math.round((up(q[0] / 2, q[1] / 2, q[2] / 2) ?? q[2] / 2) * 20) / 10; }
  let planted = primaryTrees;
  if (!hasTrees) {
    // Loaded here, because the photos' file reads some that need this one.
    const { canopyFor, leaves } = await import("./canopy.mjs");
    const green = place.id.startsWith("us/") ? await (photo ?? canopyFor)(center, half, [[-half * 2, -half * 2, half * 2, half * 2]], { find: leaves }).catch((e) => (say(`The infrared photo couldn't be read: ${e.message}`), null)) : null;
    if (green) {
      const inferred = greenOf(sorted ? scan.other : roofsOf(scan), (k) => label[k] || drawn[k], n, half, green);
      if (primaryTrees) {
        // A clear cell in a classified scan is evidence too. Only fill the gaps from unlabeled surveys.
        for (const [r0, r1, c0, c1] of unlabeled) for (let r = r0; r < r1; r++) scan.plant.set(inferred.subarray(r * n + c0, r * n + c1), r * n + c0);
      } else {
        if (used.length > 1) scan.plant.forEach((v, k) => { if (v !== EMPTY) inferred[k] = v; });
        scan.plant = inferred;
      }
      planted = true;
    }
  }
  // A map that may draw more buildings may draw more trees too.
  const trees = planted ? treesOf(scan, label, drawn, at, scene, spans, place.most > 26000 ? 90000 : 45000, { old: readFileSync(join(folder, "trees.bin")), spot: place.photoSpots?.near && spot(place.photoSpots.near) }) : readFileSync(join(folder, "trees.bin"));
  return { place, scene, trees, counts, newer, empty, scanned: found, city, homes, pairsSeen, save: () => {
    place.measured = new Date().toISOString().slice(0, 10);
    place.heights = `Measured by the ${laser}${city ? " and the city's own roof records" : ""} where possible, otherwise from OpenStreetMap or estimated`;
    Object.assign(place.counts, { measured: counts.city + counts.scan + counts.sections, sections: scene.parts.length, trees: trees.length / 6, notMeasured: counts.kept });
    place.sources = [...place.sources, { ...found.source, used: `${planted ? "Building heights, ground heights and trees" : "Building heights and ground heights"} from the ${laser}` }, ...(city ? [city.source] : [])];
    writeFileSync(join(folder, "place.json"), JSON.stringify(place, null, 2) + "\n");
    writeFileSync(join(folder, "scene.json"), JSON.stringify(scene));
    if (counts.facts) writeFileSync(join(folder, "facts.json"), `{\n${Object.entries(known).map(([k, v]) => `${JSON.stringify(k)}:${JSON.stringify(v)}`).join(",\n")}\n}\n`);
    writeFileSync(join(folder, "trees.bin"), trees);
  } };
}

/** Gives raised roads the height the scan saw. */
export function liftDecks(scan, decks, at) {
  const { n, half, bridge } = scan;
  return settle(decks, at, (x, y) => {
    const c = Math.floor(x / 2 + half), r = Math.floor(half - y / 2), seen = [];
    for (let j = Math.max(0, r - 3); j <= Math.min(n - 1, r + 3); j++) for (let i = Math.max(0, c - 3); i <= Math.min(n - 1, c + 3); i++) { const v = bridge[j * n + i]; if (v !== EMPTY) seen.push(v / 10); }
    // Signs, lamps and trucks stand above the road.
    return seen.length > 5 ? ranked(seen.sort((a, b) => a - b), 0.35) : null;
  });
}

/** The plants in a scan that doesn't name them: whatever isn't ground or a building, where the photo is green. A roof reaches a little past its outline, so the first two meters around one don't count. */
export function greenOf(other, built, n, half, green) {
  const out = new Int16Array(n * n).fill(EMPTY);
  for (let r = 3; r + 3 < n; r++) for (let c = 3; c + 3 < n; c++) {
    const k = r * n + c;
    if (other[k] === EMPTY || built(k) || !green([(c + 0.5 - half) * 2, (half - r - 0.5) * 2])) continue;
    if ([1, 2, n, 2 * n, n + 1, n - 1].some((d) => built(k - d) || built(k + d))) continue;
    out[k] = other[k];
  }
  return out;
}

/** The trees the map came with that stand where the scan holds nothing at all, such as past the border of the city that made it. */
export function unscanned(scan, old, block = 32) {
  const { n, half } = scan, wide = Math.ceil(n / block), seen = new Uint8Array(wide * wide), out = [];
  for (const kind of [scan.ground, scan.plant, scan.roof]) for (let k = 0; k < kind.length; k++) if (kind[k] !== EMPTY) seen[Math.floor(Math.floor(k / n) / block) * wide + Math.floor((k % n) / block)] = 1;
  for (let i = 0; i + 5 < old.length; i += 6) {
    const [x, y, t] = [old.readInt16LE(i), old.readInt16LE(i + 2), old.readInt16LE(i + 4)], c = Math.floor(x / 2 + half), r = Math.floor(half - y / 2);
    if (c < 0 || r < 0 || c >= n || r >= n || !seen[Math.floor(r / block) * wide + Math.floor(c / block)]) out.push(x, y, t);
  }
  return out;
}

/** One tree at each local top of the plants in the scan, thinning out far from the center, where the photo already shows them. A wide map can have its sharpest photo elsewhere, at `spot`, and is thinned from there, a little less. */
function treesOf(scan, label, drawn, at, scene, spans, most, { old, spot }) {
  const { n, half, plant } = scan, tops = [], from = spot ?? [0, 0], least = spot ? 0.25 : 0.2;
  const roll = (k) => { const x = Math.sin((k % 100003) * 12.9898) * 43758.5453; return x - Math.floor(x); };
  // Where the sea is in view, everything outside the land is water, and what the scan calls plants there is boats.
  const wet = new Uint8Array(n * n).fill(scene.land.length ? 1 : 0);
  for (const l of scene.land) cells(pairs(l), half, n, (k) => { wet[k] = 0; });
  for (const w of scene.water) cells(pairs(w), half, n, (k) => { wet[k] = 1; });
  for (const w of scene.islands) cells(pairs(w), half, n, (k) => { wet[k] = 0; });
  // Scans often take the sides of a raised highway for plants. The marks run a little past each road.
  const pave = (w, line) => { for (let i = 0; i + 1 < line.length; i++) { const [a, b] = [line[i], line[i + 1]], d = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, x = (-(b[1] - a[1]) / d) * w, y = ((b[0] - a[0]) / d) * w; cells([[a[0] + x, a[1] + y], [b[0] + x, b[1] + y], [b[0] - x, b[1] - y], [a[0] - x, a[1] - y]], half, n, (k) => { wet[k] = 1; }); } };
  for (const [w, ...l] of scene.roads) pave(w >= 14 ? w + 6 : w * 0.7, pairs(l));
  for (const [w, ...l] of scene.decks ?? []) { const line = []; for (let i = 0; i < l.length; i += 3) line.push([l[i], l[i + 1]]); if (w > 2) pave(w + 8, line); }
  // Cables are taken for very tall plants.
  for (const { width, line } of spans) pave(width + 30, line);
  for (let r = 3; r + 3 < n; r++) for (let c = 3; c + 3 < n; c++) {
    const k = r * n + c, v = plant[k];
    if (v === EMPTY || v < 30 || label[k] || drawn[k] || wet[k]) continue;
    let top = true, near = 0;
    for (let j = -3; j <= 3 && top; j++) for (let i = -3; i <= 3; i++) { const o = plant[k + j * n + i]; if (o > v || (o === v && (j < 0 || (!j && i < 0)))) { top = false; break; } if (o !== EMPTY && o > v - 60) near++; }
    // A lamp or a wire is thinner than a crown.
    if (!top || near < 6) continue;
    const x = (c + 0.5 - half) * 2, y = (half - r - 0.5) * 2, tall = v / 10 - at([x, y]);
    if (tall < 3 || tall > 38) continue;
    // Light poles, signs and the edges of buildings are tall but narrow. A real tree's crown is wide for its height.
    let crown = 0;
    if (tall > 12) { for (let j = -3; j <= 3; j++) for (let i = -3; i <= 3; i++) { const o = plant[k + j * n + i]; if (o !== EMPTY && o > v - tall * 5) crown++; } if (crown < tall * 1.2) continue; }
    tops.push([x, y, Math.min(28, tall), Math.hypot(x - from[0], y - from[1]) / 2, roll(k)]);
  }
  const share = (away, k) => Math.min(1, Math.max(0.1, k * (1.2 - away / half)));
  let k = 4;
  while (k > least && tops.reduce((s, t) => s + share(t[3], k), 0) > most) k *= 0.93;
  const kept = tops.filter((t) => t[4] < share(t[3], k)).sort((a, b) => a[3] - b[3]), rest = unscanned(scan, old), out = new Int16Array(kept.length * 3 + rest.length);
  kept.forEach(([x, y, t], i) => out.set([Math.round(x), Math.round(y), Math.round(t * 10)], i * 3));
  out.set(rest, kept.length * 3);
  return Buffer.from(out.buffer);
}
