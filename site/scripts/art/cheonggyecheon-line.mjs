// The two walls of Cheonggyecheon in Seoul, from OpenStreetMap. Run once before cutting the ground:
// node site/scripts/art/cheonggyecheon-line.mjs --read .cache/Seoul.osm.pbf
// s runs downstream, t to the left (north). Heights are meters above the sea.
import { existsSync, readFileSync, readdirSync, unlinkSync, writeFileSync } from "node:fs";
import { readExtract } from "../../../packages/opencities/src/builder/extract.mjs";
import { addToScene } from "../../../packages/opencities/src/builder/landmark.mjs";
import { groundOf } from "../../../packages/opencities/src/engine/hills.ts";
import { along, mix } from "./tools.mjs";

const { abs, min, max, round, floor, hypot, sin, PI } = Math, STEP = 4;
export const folder = new URL("../../../places/kr/seoul/", import.meta.url).pathname;
export const json = (name) => JSON.parse(readFileSync(folder + name, "utf8"));
export const { center } = json("place.json");
const file = new URL("cheonggyecheon.json", import.meta.url), ky = 111320, kx = ky * Math.cos(center[0] * Math.PI / 180);
const cm = (v) => round(v * 100) / 100, flat = ({ lat, lon }) => [cm((lon - center[1]) * kx), cm((lat - center[0]) * ky)];
export const degrees = ([x, y]) => [center[0] + y / ky, center[1] + x / kx].map((v) => round(v * 1e8) / 1e8);
export const mean = (list) => list.reduce((n, v) => n + v, 0) / list.length;
const smooth = (line, radius) => line.map((_, i) => mean(line.slice(max(0, i - radius), i + radius + 1)));

function survey(path) {
  const { reach } = json("scene.json"), [south, west] = degrees([-reach, -reach]), [north, east] = degrees([reach, reach]);
  const [found] = readExtract(path, [[`way["barrier"="retaining_wall"]`, `way["waterway"="river"]`, `relation["natural"="water"]`,
    `way["highway"="footway"]["layer"="-1"]`, `way["highway"="steps"]`, `way["ford"="stepping_stones"]`, `way["man_made"="bridge"]`,
    `way["highway"]["bridge"="yes"]`, `way["water"="fountain"]`]], [south, west, north, east]);
  const way = (id) => found.find((w) => w.id === id), points = (w) => w.geometry.map(flat);
  const banks = [769719698, 1389696659], [left, right] = banks.map((id) => points(way(id)));
  right.reverse();
  // Both walls run east. Start with their midpoint at each easting, soften the bends, then measure along the line.
  const a = max(left[0][0], right[0][0]), b = min(left.at(-1)[0], right.at(-1)[0]), middle = [];
  for (let x = a; x <= b; x++) middle.push((along(left, x) + along(right, x)) / 2);
  const northings = smooth(smooth(middle, 12), 8), distances = [0], axis = [];
  for (let i = 1; i < northings.length; i++) distances.push(distances[i - 1] + hypot(1, northings[i] - northings[i - 1]));
  for (let s = 0, i = 1; s <= distances.at(-1); s += STEP) {
    while (distances[i] < s) i++;
    const u = (s - distances[i - 1]) / (distances[i] - distances[i - 1]);
    axis.push([a + i - 1 + u, mix(northings[i - 1], northings[i], u)].map((v) => round(v * 1000) / 1000));
  }
  const river = way(10718843), outline = river.members.filter((m) => m.role === "outer").map((m) => ({ id: m.ref, line: points(m) }));
  const top = (x) => along(left, x), bottom = (x) => along(right, x);
  const beside = (line, margin) => line.some(([x, y]) => x >= a && x <= reach && y >= bottom(x) - margin && y <= top(x) + margin);
  const ways = (test, margin) => found.filter((w) => w.geometry && test(w.tags)).map((w) => ({ id: w.id, line: points(w) })).filter((w) => beside(w.line, margin));
  const centerline = ways((t) => t.waterway && t.name === river.tags.name, 5);
  for (const w of centerline) w.line = w.line.filter(([x], i) => !i || w.line[i - 1][0] < reach);
  const crossings = [377289808, 620634305, 1062619345, 656122968, 656122970, 238534488, 370027259].map((id) => ({ id, line: points(way(id)) }));
  return { banks, left, right, river: river.id, outline, centerline, crossings,
    footways: ways((t) => t.highway === "footway" && t.layer === "-1", 1), stairs: ways((t) => t.highway === "steps", 3),
    stones: ways((t) => t.ford === "stepping_stones", 0), bridges: ways((t) => t.man_made === "bridge", 8), axis };
}

const read = process.argv.indexOf("--read"), old = existsSync(file) && JSON.parse(readFileSync(file, "utf8"));
export const D = read < 0 ? old : survey(process.argv[read + 1]);
export const { axis } = D, LONG = (axis.length - 1) * STEP;
const direction = axis.map((_, i) => {
  const [x, y] = axis[max(0, i - 1)], [a, b] = axis[min(axis.length - 1, i + 1)], length = hypot(a - x, b - y);
  return [(a - x) / length, (b - y) / length];
});
const index = (s) => min(axis.length - 2, max(0, floor(s / STEP)));
const between = (list, s, i = index(s)) => mix(list[i], list[i + 1], max(0, min(1, s / STEP - i)));
export function spot(s, t = 0) {
  const i = index(s), u = max(0, min(1, s / STEP - i)), over = s - (i + u) * STEP;
  const [x, y] = axis[i], [a, b] = axis[i + 1], [c, d] = direction[i], [e, f] = direction[i + 1];
  const dx = mix(c, e, u), dy = mix(d, f, u), l = hypot(dx, dy);
  return [mix(x, a, u) + (over * dx - t * dy) / l, mix(y, b, u) + (over * dy + t * dx) / l];
}

// The line is nearly east-west. Start at the same easting, then correct along the tangent.
export function atX(x) {
  let a = 0, b = axis.length - 1;
  while (b - a > 1) { const i = (a + b) >> 1; if (axis[i][0] < x) a = i; else b = i; }
  return STEP * (a + (x - axis[a][0]) / (axis[b][0] - axis[a][0]));
}
export function onStream([x, y]) {
  let s = atX(x);
  if (s < -120 || s > LONG + 120 || abs(spot(s)[1] - y) > 120) return null;
  for (let j = 0; j < 8; j++) {
    const [a, b] = spot(s), [c, d] = spot(s, 1), dx = c - a, dy = d - b, error = (x - a) * dy - (y - b) * dx;
    if (abs(error) < 0.0001) return [s, (x - a) * dx + (y - b) * dy];
    s += error;
  }
  return null;
}

// Intersect the normal with the actual ways, not the river's schematic center line.
function offsets(i, line) {
  const [x, y] = axis[i], [dx, dy] = direction[i], out = [];
  let last;
  for (const [a, b] of line) {
    const u = (a - x) * dx + (b - y) * dy, v = (b - y) * dx - (a - x) * dy;
    if (last && last[0] * u <= 0 && last[0] !== u) out.push(mix(last[1], v, last[0] / (last[0] - u)));
    last = [u, v];
  }
  return out;
}
const north = axis.map(([x, y], i) => offsets(i, D.left)[0] ?? along(D.left, x) - y);
const south = axis.map(([x, y], i) => offsets(i, D.right)[0] ?? along(D.right, x) - y);
const shores = axis.map((_, i) => D.outline.flatMap(({ line }) => offsets(i, line)));
const high = shores.map((v, i) => v.length ? max(...v) : north[i] - 6), low = shores.map((v, i) => v.length ? min(...v) : south[i] + 6);
export const wallNorth = (s) => wall(s, 1), wallSouth = (s) => wall(s, -1);
export const waterNorth = (s) => between(high, s), waterSouth = (s) => between(low, s);

/** A low quantile avoids the roofs smeared into the old ground. Pool adjacent uphill runs until none remain. */
function profile(hills) {
  const ground = groundOf(hills), blocks = [], rows = axis.map((_, i) => {
    const samples = [];
    for (let d = 15; d <= 45; d += 3) for (const t of [north[i] + d, south[i] - d]) {
      const [x, y] = spot(i * STEP, t);
      samples.push(ground(x, -y) + hills.low);
    }
    return samples;
  });
  for (let i = 0; i < axis.length; i++) {
    const samples = rows.slice(max(0, i - 12), i + 13).flat().sort((a, b) => a - b);
    blocks.push({ n: 1, value: samples[floor(samples.length * 0.15)] });
    while (blocks.length > 1 && blocks.at(-2).value < blocks.at(-1).value) {
      const b = blocks.pop(), a = blocks.pop(), n = a.n + b.n;
      blocks.push({ n, value: (a.n * a.value + b.n * b.value) / n });
    }
  }
  const fit = blocks.flatMap(({ n, value }) => Array(n).fill(value));
  return smooth(smooth(fit, 12), 10).map((v) => round(v * 1000) / 1000);
}
export const street = (s) => between(D.street, s), water = (s) => street(s) - 5, bed = (s) => water(s) - 0.4;
export const walkway = (s) => water(s) + 0.55, ledge = (s) => walkway(s) + 1.9;
if (read >= 0) {
  const { hills } = json("scene.json");
  if (hills.fine && JSON.stringify(old.axis) !== JSON.stringify(axis)) throw new Error("Read the new line on the original ground first.");
  D.street = hills.fine ? old.street : profile(hills);
  if (D.street.some((v, i) => !Number.isFinite(v) || (i && v > D.street[i - 1]))) throw new Error("The stream runs uphill.");
  writeFileSync(file, `{\n${Object.entries(D).map(([k, v]) => `  "${k}": ${JSON.stringify(v)}`).join(",\n")}\n}\n`);
  console.log(`${LONG} m between mapped walls, ${D.bridges.length} bridges, ${D.stairs.length} stairs. Gwanggyo street ${street(atX(-372)).toFixed(2)} m.`);
}

export const end = 822, cap = 3, SIDEWALK = "#a5a197";
// The first stretch is short, so a phone near Samilgyo can let go of it and keep the station exits there.
export const stretches = [["plaza", "Cheonggye Plaza", 0, 170], ["gwanggyo", "Gwanggyo", 170, 490], ["samil", "Samilgyo", 490, end]]
  .map(([key, name, from, to]) => ({ id: `cheonggyecheon-${key}`, name: `Cheonggyecheon, ${name}`, from, to, near: true }));
for (const { from, to } of stretches) if (from < 0 || to > LONG || to <= from || to - from > 340) throw new Error(`Invalid stretch ${from} to ${to}.`);
const way = (id) => D.crossings.find((w) => w.id === id).line.map(onStream);
const station = (id) => mean(way(id).map(([s]) => s));
export const pool = way(370027259).slice(0, -1), timber = station(656122970);
function bridge(key, from, to, lanes = 0) {
  return { key, from, to, lanes, start: from - 1.2, finish: min(end, to + 1.2) };
}
function mapped(key, id) {
  const stations = D.bridges.find((b) => b.id === id).line.map((p) => onStream(p)[0]);
  return bridge(key, min(...stations), max(...stations), 2);
}
export const bridges = [
  bridge("mojeongyo", station(377289808) - 4, station(1062619345) + 4, 1),
  bridge("gwangtonggyo", station(656122968) - 6, station(656122968) + 6),
  mapped("gwanggyo", 1572334169),
  bridge("jangtonggyo", station(238534488) - 3, station(238534488) + 3),
  mapped("samilgyo", 1101219125),
];
export const crossing = (s, margin = 0) => bridges.find(({ from, to }) => s >= from - margin && s <= to + margin);
export const underBridge = (s) => bridges.some((b) => s >= b.start && s <= b.finish);
export const channel = ([s, t]) => s >= 0 && s <= end && t >= wallSouth(s) && t <= wallNorth(s);

// A solid's hull must finish before even the outer sidewalk. Otherwise its roof includes the deck.
const surveyed = (s, side) => between(side > 0 ? north : south, s);
const helpers = [], abutments = [];
for (const [i, b] of bridges.entries()) {
  const id = `cheonggyecheon-solid-${b.key}`, name = stretches.find((r) => b.from >= r.from && b.from < r.to).name;
  helpers.push({ id: `${id}-bank`, name, from: bridges[i - 1]?.finish ?? 0, to: b.start, bank: true });
  helpers.push({ id: `${id}-deck`, name, from: b.start, to: b.to + 1.2, deck: true });
  // The drawn wall follows the rounded hull, four centimeters in front of it.
  for (const side of [1, -1]) {
    const ends = [b.start, b.finish].map((s) => spot(s, surveyed(s, side)).map((v) => round(v * 10) / 10));
    const [[x, y], [u, v]] = ends, length = hypot(u - x, v - y), dx = side * (y - v) / length, dy = side * (u - x) / length;
    abutments.push({ id: `${id}-${side > 0 ? "north" : "south"}`, name, from: b.start, to: b.finish, ends, side, dx, dy });
  }
}
// The east closure is under a deck. Its high hull alone cannot stop someone
// wading out of the cut and climbing the hidden ramp onto the road.
helpers.push({ id: "cheonggyecheon-solid-samilgyo-end", name: stretches.at(-1).name, from: end, to: end + cap });
export const models = [...stretches, ...helpers, ...abutments];
export function wall(s, side) {
  const slab = abutments.find((r) => r.side === Math.sign(side) && s >= r.from - 3 && s <= r.to + 3);
  const t = surveyed(s, side);
  if (!slab) return t;
  const { from, to, ends: [[x, y]], dx, dy } = slab, [a, b] = spot(s), [u, v] = spot(s, 1);
  const face = ((x - a) * dx + (y - b) * dy - 0.04) / ((u - a) * dx + (v - b) * dy);
  return mix(face, t, max(0, from - s, s - to) / 3);
}

// The floor's rounded ends reach just into the solid banks. Leave the water on the bed.
export function prepare(scene) {
  const active = new Set(models.map((m) => m.id)), detailed = new Set(stretches.map((m) => m.id));
  for (const dir of ["models", "near"]) for (const file of readdirSync(folder + dir)) {
    if (!file.startsWith("cheonggyecheon-") || !file.endsWith(dir === "models" ? ".json" : ".bin")) continue;
    const id = file.replace(/\.json$|(-small)?\.bin$/, "");
    if (dir === "models" ? !active.has(id) : !detailed.has(id)) unlinkSync(`${folder}${dir}/${file}`);
  }
  scene.models = scene.models.filter((m) => !m.name?.startsWith("cheonggyecheon-"));
  const floors = (scene.floors ?? []).filter(([width, x, y, height]) => {
    const q = onStream([x / 2, y / 2]);
    return ![3.5, 2, 2.8, 3.2, 4.2].includes(width) || !q || abs(q[1]) > 24 || abs(height / 2 + scene.hills.low - walkway(q[0])) > 0.3;
  });
  for (const { start: from, finish: to } of bridges) for (const side of [-1, 1]) {
    // One strip for the walk, and one for the steps below it. Each reaches 0.8 m past its half width.
    for (const width of [3.5, 2]) {
      const walk = width === 3.5, reach = width / 2 + 0.8, inset = reach - 0.65, n = Math.ceil((to - from) / (walk ? 5 : 3)), floor = [width];
      for (let i = 0; i <= n; i++) {
        const s = mix(from + inset, to - inset, i / n);
        const add = (t) => {
          const [x, y] = spot(s, t);
          floor.push(round(x * 2), round(y * 2), round((walkway(s) - (walk ? 0 : 0.2) - scene.hills.low) * 20) / 10);
        };
        // Turn the ends in toward the abutments, or the rounded tips miss the corner.
        if (walk && !i) add(wall(s, side) - side * 1.1);
        add(walk ? wall(s, side) - side * 2.45 : section(s, side).shore + side * (reach - 0.1));
        if (walk && i === n) add(wall(s, side) - side * 1.1);
      }
      floors.push(floor);
    }
  }
  // One hull has just one low point. Ignore its water even at the upstream end,
  // and support the walks where they fall below that level farther downstream.
  for (const r of helpers) if (r.bank && walkway(r.to) < water(r.from) + 0.1) {
    let start = r.from;
    while (walkway(start) > water(r.from) + 0.18) start++;
    for (const side of [-1, 1]) {
      // Both strips reach under their neighbors, so half-meter rounding never leaves a slit.
      const strip = [2.8], steps = [3.2], n = Math.ceil((r.to - start) / 2);
      for (let i = 0; i <= n; i++) {
        const s = mix(start, r.to, i / n), { lip, inner, shore } = section(s, side);
        const at = (t, drop) => [...spot(s, t).map((v) => round(v * 2)), round((walkway(s) - drop - scene.hills.low) * 20) / 10];
        strip.push(...at((lip + inner) / 2, 0));
        steps.push(...at(shore + side * 2.3, 0.2));
      }
      floors.push(strip, steps);
    }
  }
  const timberEnd = (side) => spot(timber, section(timber, side).inner + side * 0.5).map((v) => round(v * 2));
  const up = round((walkway(timber) - scene.hills.low) * 20) / 10;
  floors.push([2, ...timberEnd(-1), up, ...timberEnd(1), up]);
  scene.floors = floors;
}

export const flights = D.stairs.filter(({ line }) => onStream(line[0])?.[0] < end).map(({ id, line }) => {
  const [[s, t], [other]] = [line[0], line.at(-1)].map(onStream).sort((a, b) => abs(b[1]) - abs(a[1]));
  const top = max(1.55, s), side = Math.sign(t), dir = Math.sign(other - s), count = id === 78503347 ? 25 : 26;
  const start = top + dir * 1.1, foot = start + dir * (count * 0.32 + 1.5);
  return { id, top, side, dir, count, start, foot, from: max(0, min(top, foot) - 1.1), to: max(top, foot) + 1.1 };
});

// Exactly the same straight wall faces for the excavation and both drawings.
export function sections({ from, to }) {
  const cuts = new Set([from, to]);
  // The paving dips under the road right beside the bridge.
  for (const b of bridges) for (const s of [b.start, b.finish, b.from, b.to]) cuts.add(s);
  for (const f of flights) for (const s of [f.from, f.to, f.top - 1.1, f.top + 1.1]) cuts.add(s);
  const stops = [...cuts].filter((s) => s >= from && s <= to).sort((a, b) => a - b);
  return stops.slice(1).flatMap((b, j) => {
    const a = stops[j], n = Math.ceil((b - a) / 3.8);
    return Array.from({ length: n }, (_, i) => [mix(a, b, i / n), mix(a, b, (i + 1) / n)]);
  });
}

// Keep every corner above standing's 30 cm skirt. Heights in the placed scene are absolute.
export const baseOf = (r) => bed(r.to) - 1;
export function put(scene, model) {
  const next = addToScene(scene, model, center), stretch = models.find((q) => q.id === model.id);
  if (stretch) {
    const placed = next.models.find((m) => m.name === model.id), base = round(10 * (baseOf(stretch) - scene.hills.low));
    placed.corners[1] += base - placed.foot;
    const low = stretch.deck ? street(stretch.to) - 0.9 : water(stretch.bank ? stretch.from : stretch.to);
    // A Float32 roof at 6.3 m can read a fraction above the decimal height.
    placed.foot = stretch.near ? base : round(10 * (low - scene.hills.low)) + (stretch.bank ? 1 : 0);
  }
  return next;
}

const path = (line) => line.map(onStream).filter(Boolean).sort((a, b) => a[0] - b[0]);
const paths = D.footways.map(({ line }) => path(line));
export const stairAt = (s, side) => flights.find((f) => f.side === side && s >= f.from && s <= f.to);
const bankWidth = (s, side) => 1.25 + 0.22 * sin(s / 6 + side) + 0.13 * sin(s / 3.5 - side);

/** Keep a clear path between the planting and the uneven stone shore. The two banks bend independently. */
export function section(s, side) {
  const w = wall(s, side), edge = side > 0 ? waterNorth(s) : waterSouth(s), width = bankWidth(s, side);
  const path = paths.find((p) => p.length && p[0][0] <= s && p.at(-1)[0] >= s && p[0][1] * side > 0);
  const middle = path ? along(path, s) : w - side * 3;
  const walk = min(3.1, max(2.4, 2 * (side * (w - middle) - width)));
  const inset = stairAt(s, side) ? max(5.1, width + walk) : underBridge(s) ? 4.6 : width + walk;
  const inner = w - side * inset;
  const wave = 0.95 * sin(2 * PI * s / (32 + 5 * side) + side) + 0.38 * sin(s / 2.1 + side) + 0.19 * sin(s / 1.24 - side);
  const center = (waterNorth(s) + waterSouth(s)) * 0.5;
  const offset = min(4.96, max(3.04, 4.05 + 0.18 * (side * (edge - center) - 5) + wave));
  const shore = side * min(abs(inner) - 1.05, offset + side * min(1.12, max(-1.12, center * 0.55)));
  return { w, inner, shore, lip: w - side * width };
}

/** Where build.ts puts lamps along a street. posts.ts puts each base 1.5 m past its bulb. */
export function lamps([width, ...line]) {
  const points = [];
  let next = 20, side = 1;
  for (let j = 0; j + 3 < line.length; j += 2) {
    const [x, y, a, b] = line.slice(j, j + 4).map((v) => v / 2), length = hypot(a - x, b - y);
    for (; next < length; next += width >= 11 ? 26 : 38) {
      const off = side * (width / 2 + 1.5);
      points.push([x + ((a - x) * next - (b - y) * off) / length, y + ((b - y) * next + (a - x) * off) / length]);
      side = -side;
    }
    next -= length;
  }
  return points;
}
