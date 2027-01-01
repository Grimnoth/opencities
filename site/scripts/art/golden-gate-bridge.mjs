// The Golden Gate Bridge in San Francisco, drawn in code: its towers, main cables, vertical ropes, stiffening truss, sidewalks and lane lines.
// Published sizes are from the bridge's own website: https://www.goldengate.org/bridge/history-research/statistics-data/design-construction-stats/
// The line, the size of the towers' steps and the road's heights are those that the map already had, from OpenStreetMap and the 2023 USGS laser scan. The curve of the cables fits what the scan saw.
// Run with: node site/scripts/art/golden-gate-bridge.mjs places/us/san-francisco. Run it again after npm run new or npm run roads for San Francisco.
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { project } from "../../../packages/opencities/src/builder/geo.mjs";
import { addLandmark } from "../../../packages/opencities/src/builder/landmark.mjs";
import { along, glb, shape } from "./tools.mjs";

const { abs, ceil, cos, hypot, max, min, PI, round, sin } = Math;
const ORANGE = "paint #bf4e3b", SHADE = "paint #a34031", ROPE = "paint #b34936", CONCRETE = "concrete #bdb3a2", WALK = "concrete #aba69c", BARRIER = "concrete #c9c7bf", WHITE = "paint #e8e6dc", LAMP = "lamp #ffd9a0";
/** The middle of both towers, in half meters from the map's center. Everything below counts `s` meters north from the south one, and `m` meters to the left, which is west. */
const SOUTH = [-9318.1, 2914], NORTH = [-9552.7, 5471.6];
const LONG = hypot(NORTH[0] - SOUTH[0], NORTH[1] - SOUTH[1]) / 2, E = (NORTH[0] - SOUTH[0]) / 2 / LONG, N = (NORTH[1] - SOUTH[1]) / 2 / LONG;
const flat = (s, m = 0) => [SOUTH[0] + 2 * (E * s - N * m), SOUTH[1] + 2 * (N * s + E * m)], back = (x, y) => { const a = (x - SOUTH[0]) / 2, b = (y - SOUTH[1]) / 2; return [a * E + b * N, b * E - a * N]; };
/** The side spans are 1,125 ft long. South of one, an arch carries the road over Fort Point. */
const SIDE = 342.9, PYLONS = [-440, -SIDE, LONG + SIDE], FROM = PYLONS[0], TO = PYLONS[2];
/** Ropes hang every 50 ft. The two trusses stand 90 ft apart, with 62 ft of road between the curbs and 10 ft of sidewalk on each side. */
const STEP = 15.24, TRUSS = 13.72, CURB = 9.45, EDGE = 12.5, DEEP = 7.6, PANELS = 84;
/** Meters along, and the road's height above the sea there: the map's two roads, averaged and smoothed. */
const ROAD = [[-441, 63.3], [-400, 64.55], [-343, 66.2], [-300, 67.45], [-250, 68.85], [-200, 70.2], [-150, 71.5], [-100, 72.75], [-50, 73.95], [0, 75.05], [50, 76.1], [100, 77.05], [150, 77.9], [200, 78.65], [250, 79.3], [300, 79.85], [350, 80.35], [400, 80.75], [450, 81.05], [500, 81.25], [550, 81.4], [600, 81.5], [642, 81.5], [700, 81.5], [750, 81.4], [800, 81.2], [850, 80.95], [900, 80.55], [950, 80.05], [1000, 79.5], [1050, 78.85], [1100, 78.1], [1150, 77.3], [1200, 76.45], [1250, 75.6], [1284, 74.95], [1330, 73.95], [1380, 72.75], [1430, 71.6], [1480, 70.45], [1530, 69.2], [1580, 67.95], [1627, 66.6]];
const road = (s) => along(ROAD, s);
/** The cables pass over the towers at 226 m, and nearly touch the road in the middle. */
const HIGH = 226, LOW = 84.6;
const cable = (s) => {
  if (s >= 0 && s <= LONG) return LOW + (HIGH - LOW) * (s / (LONG / 2) - 1) ** 2;
  const t = (s < 0 ? -s : s - LONG) / SIDE, end = road(s < 0 ? -SIDE : LONG + SIDE) + 1;
  return HIGH + (end - HIGH) * t - 38 * t * (1 - t);
};
const steps = (a, b, step) => { const n = max(1, ceil((b - a) / step - 1e-6)); return Array.from({ length: n + 1 }, (_, i) => a + ((b - a) * i) / n); };

/** Draws around one spot on the road's middle line. */
function pen(home, zero) {
  const g = shape(), p = (s, m, h) => { const a = s - home; return [E * a - N * m, h - zero, -(N * a + E * m)]; };
  const bar = (mat, a, b, w, h = w) => g.bar(mat, p(...a), p(...b), w, h);
  /** A solid from an outline of [s, m], counterclockwise seen from above. */
  const prism = (mat, ring, low, high) => g.skin(mat, [low, high].map((h) => ring.map(([s, m]) => p(s, m, h))), { base: true });
  const box = (mat, s0, s1, m0, m1, low, high) => prism(mat, [[s0, m0], [s1, m0], [s1, m1], [s0, m1]], low, high);
  return { g, p, bar, prism, box,
    /** A long solid whose top and bottom follow the road. */
    run(mat, a, b, m0, m1, bottom, top, step = 24) {
      const rows = steps(a, b, step).map((s) => [[m0, bottom], [m1, bottom], [m1, top], [m0, top]].map(([m, h]) => p(s, m, road(s) + h)));
      for (let i = 0; i + 1 < rows.length; i++) for (let k = 0; k < 4; k++) g.quad(mat, rows[i][(k + 1) % 4], rows[i][k], rows[i + 1][k], rows[i + 1][(k + 1) % 4]);
      g.quad(mat, ...rows[0].toReversed()); g.quad(mat, ...rows.at(-1));
    },
    /** A painted line, flat on the road. */
    line(a, b, m, wide) { const at = (s, k) => p(s, m + (k * wide) / 2, road(s) + 0.12); g.quad(WHITE, at(a, -1), at(b, -1), at(b, 1), at(a, 1)); },
    tube(mat, spots, r, n) { const rings = spots.map(([s, m, h], i) => { const a = spots[max(0, i - 1)], b = spots[min(spots.length - 1, i + 1)], l = hypot(b[0] - a[0], b[2] - a[2]), u = [(a[2] - b[2]) / l, (b[0] - a[0]) / l]; return Array.from({ length: n }, (_, k) => { const t = (k / n) * 2 * PI; return p(s + u[0] * r * sin(t), m + r * cos(t), h + u[1] * r * sin(t)); }); }); g.skin(mat, rings.map((r) => r.toReversed())); },
  };
}

/** Each step of a tower's leg: from one height to another, then half its length along the bridge and across it. */
const LEG = [[13, 21, 8, 4.8], [21, 74, 7.05, 3.85], [74, 123, 5.95, 3.85], [123, 162, 5.1, 3.85], [162, 195, 5.1, 2.85], [195, 226.2, 3.85, 1.8]], CELL = 1.07;
/** The beams between the legs over the road, and those under it. */
const PORTALS = [[111, 121], [151, 161], [185, 193], [215, 223]], STRUTS = [[23.6, 26], [50, 52]];
function tower(b, t, plain) {
  const { prism, box, bar } = b, ring = (s, m, l, w) => [[-l, -w], [l, -w], [l, w], [-l, w]].map(([x, y]) => [t + s + x, m + y]);
  // The concrete pier.
  prism(CONCRETE, [[-10, -9], [-8, -18.5], [-3, -21], [5, -21], [10, -18.5], [11, -9], [11, 9], [10, 18.5], [5, 21], [-3, 21], [-8, 18.5], [-10, 9]].map(([s, m]) => [t + s, m]), -2, 13);
  for (const side of [-1, 1]) for (const [low, high, l, w] of LEG) {
    const mid = side * TRUSS;
    if (plain) { prism(ORANGE, ring(0, mid, l, w), low, high); continue; }
    // A leg is a bundle of square steel cells, so its corners step in and upright edges run up every face.
    const c = CELL, k = w > 2.5 ? 2 : 1, quarter = Array.from({ length: k + 1 }, (_, i) => [[l - i * c, w - (k - i) * c], [l - i * c, w - (k - i - 1) * c]]).flat().slice(0, -1);
    const turn = (list, x, y) => list.map(([s, m]) => [t + s * x, mid + m * y]), full = [...turn(quarter, 1, 1), ...turn(quarter.toReversed(), -1, 1), ...turn(quarter, -1, -1), ...turn(quarter.toReversed(), 1, -1)];
    prism(ORANGE, full, low, high);
    for (const e of [-1, 1]) {
      for (let v = -(l - k * c) + c; v < l - k * c - 0.3; v += c) bar(SHADE, [t + v, mid + e * w, low], [t + v, mid + e * w, high], 0.26);
      for (let v = -(w - k * c) + c; v < w - k * c - 0.3; v += c) bar(SHADE, [t + e * l, mid + v, low], [t + e * l, mid + v, high], 0.26);
    }
  }
  const inner = (h) => TRUSS - LEG.find(([low, high]) => h >= low && h < high)[3];
  for (const [low, high] of PORTALS) {
    const w = inner(low + 1) + 0.4;
    box(ORANGE, t - 2, t + 2, -w, w, low, high);
    if (plain) continue;
    for (const e of [-1, 1]) {
      // Upright ribs, like the folds of a curtain, between a sill and a cornice. Brackets step out from the legs below.
      for (const m of steps(-w + 0.8, w - 0.8, 1.25)) box(SHADE, t + e * 2.12 - 0.14, t + e * 2.12 + 0.14, m - 0.2, m + 0.2, low + 0.8, high - 0.8);
      for (const h of [low + 0.4, high - 0.4]) box(ORANGE, t + e * 2.15 - 0.25, t + e * 2.15 + 0.25, -w, w, h - 0.4, h + 0.4);
      for (let i = 0; i < 3; i++) { const a = w - 1.1 * (3 - i), z = low - 1.5 * (i + 1); box(ORANGE, t - 1.9, t + 1.9, min(e * a, e * w), max(e * a, e * w), z, z + 1.5); }
    }
  }
  for (const [low, high] of STRUTS) box(ORANGE, t - 2, t + 2, -10.3, 10.3, low, high);
  for (const [low, high] of [[26, 50], [52, road(t) - DEEP]]) for (const e of [-1, 1]) for (const s of plain ? [0] : [-1.7, 1.7]) bar(ORANGE, [t + s, -e * 9.9, low], [t + s, e * 9.9, high], 1.1);
  // The saddles that the cables lie in.
  for (const side of [-1, 1]) prism(ORANGE, ring(0, side * TRUSS, 2.6, 1.1), 226, 227.4);
}

/** A concrete pylon: two shafts beside the road, and a wall between them under it. */
function pylon(b, s) {
  const top = road(s);
  for (const e of [-1, 1]) for (const [l, a, c, low, high] of [[5, 9.9, 17.4, -2, top - 3], [4.4, 10.3, 16.8, top - 3, top + 3.6], [3.6, 11, 16, top + 3.6, top + 5]]) b.box(CONCRETE, s - l, s + l, min(e * a, e * c), max(e * a, e * c), low, high);
  b.box(CONCRETE, s - 3.6, s + 3.6, -10.2, 10.2, -2, top - 1.7);
}

/** The steel arch over Fort Point, which is 17 m tall. */
function arch(b, plain) {
  const [a, c] = [PYLONS[0] + 4.6, PYLONS[1] - 4.6], n = plain ? 8 : 12, at = (i) => a + ((c - a) * i) / n, low = (i) => 23 + 100 * (i / n) * (1 - i / n), high = (i) => low(i) + 5.5;
  for (const m of [-TRUSS, TRUSS]) for (let i = 0; i <= n; i++) {
    const s = at(i);
    b.bar(ORANGE, [s, m, low(i)], [s, m, road(s) - DEEP], 0.6);
    if (i === n) continue;
    for (const h of [low, high]) b.bar(ORANGE, [s, m, h(i)], [at(i + 1), m, h(i + 1)], 0.9);
    b.bar(ORANGE, [s, m, i % 2 ? high(i) : low(i)], [at(i + 1), m, i % 2 ? low(i + 1) : high(i + 1)], 0.5);
  }
  for (let i = 0; i <= n; i++) for (const h of [low, high]) b.bar(ORANGE, [at(i), -TRUSS, h(i)], [at(i), TRUSS, h(i)], 0.5);
}

/** Where the towers and the pylons stand, the truss, the railing and the walkway leave a gap. */
const clear = (a, b, t, half) => t.reduce((list, x) => list.flatMap(([c, d]) => (d <= x - half || c >= x + half ? [[c, d]] : [[c, x - half], [x + half, d]].filter(([e, f]) => f - e > 0.5))), [[a, b]]);
/** The road's steel from `a` to `b`, with its walkways, railings, lines, lamps, cables and ropes. */
function deck(b, a, c, plain) {
  const { bar, run, line, box, tube, p } = b, towers = [0, LONG];
  for (const e of [-1, 1]) {
    const m = e * TRUSS, on = (q, r) => [min(e * q, e * r), max(e * q, e * r)];
    for (const [q, r] of clear(a, c, [...towers, ...PYLONS], 5)) {
      run(ORANGE, q, r, ...on(TRUSS - 0.4, TRUSS + 0.4), -0.7, 0.1, STEP * 2);
      run(ORANGE, q, r, ...on(TRUSS - 0.4, TRUSS + 0.4), -DEEP - 0.4, -DEEP + 0.4, STEP * 2);
    }
    if (!plain) for (const [q, r] of clear(a, c, [...towers, ...PYLONS], 9)) {
      run(WALK, q, r, ...on(CURB, EDGE), -0.5, 0.2);
      // A fence of upright bars on the water's side, and a low rail beside the cars.
      run(ORANGE, q, r, ...on(EDGE - 0.12, EDGE), 1.28, 1.4); run(ORANGE, q, r, ...on(EDGE - 0.08, EDGE), 0.3, 0.38);
      run(ORANGE, q, r, ...on(CURB, CURB + 0.1), 0.72, 0.84);
      for (const [i, s] of steps(q, r, STEP / 12).entries()) { bar(ORANGE, [s, e * (EDGE - 0.05), road(s) + 0.2], [s, e * (EDGE - 0.05), road(s) + 1.3], i % 3 ? 0.06 : 0.16); if (i % 3 === 0) bar(ORANGE, [s, e * (CURB + 0.05), road(s) + 0.2], [s, e * (CURB + 0.05), road(s) + 0.75], 0.1); }
    }
    // The ropes, in pairs, from the cable to the truss. From far away one stands for both.
    const spots = [...steps(-SIDE, 0, STEP), ...Array.from({ length: PANELS }, (_, i) => ((i + 1) * LONG) / PANELS), ...steps(LONG, LONG + SIDE, STEP).slice(1)];
    for (const [i, s] of spots.entries()) {
      const inside = s >= a - 0.01 && s < c - 0.01;
      if (inside && towers.every((t) => abs(s - t) > 8) && cable(s) - road(s) > 1.2) {
        for (const d of plain ? [0] : [-0.27, 0.27]) bar(ROPE, [s + d, m, road(s)], [s + d, m, cable(s)], plain ? 0.3 : 0.11);
        if (!plain) bar(ORANGE, [s - 0.45, m, cable(s)], [s + 0.45, m, cable(s) + (0.9 * (cable(s + 0.5) - cable(s - 0.5)))], 1.15);
      }
      // Lamps stand on every third one.
      if (inside && i % 3 === 1 && towers.every((t) => abs(s - t) > 12)) {
        const h = road(s);
        if (!plain) { bar(ORANGE, [s, e * 12.9, h], [s, e * 12.9, h + 7.6], 0.24); bar(ORANGE, [s, e * 12.9, h + 7.5], [s, e * 10.7, h + 7.9], 0.18); }
        bar(LAMP, [s - 0.35, e * 10.6, h + 7.75], [s + 0.35, e * 10.6, h + 7.75], 0.5, 0.28);
      }
    }
    const hung = spots.filter((s) => s >= a - 0.01 && s <= c + 0.01).map((s) => [s, m, cable(s)]);
    if (hung.length > 1) tube(ORANGE, hung, plain ? 0.55 : 0.46, plain ? 4 : 10);
  }
  // The truss: uprights every 25 ft with a slanted bar between them, and beams across.
  const n = round((c - a) / (plain ? STEP : STEP / 2)), at = (i) => a + ((c - a) * i) / n, off = (s) => [...towers, ...PYLONS].every((t) => abs(s - t) > 5);
  for (let i = 0; i < n; i++) {
    const [s, q] = [at(i), at(i + 1)], [h, k] = [road(s), road(q)];
    if (off(s)) bar(ORANGE, [s, -TRUSS, h - DEEP], [s, TRUSS, h - DEEP], 0.5);
    if (off(s) && !plain) bar(ORANGE, [s, -TRUSS, h - 2.1], [s, TRUSS, h - 2.1], 0.35, 1.2);
    for (const m of [-TRUSS, TRUSS]) {
      if (off(s) && !plain) bar(ORANGE, [s, m, h - DEEP], [s, m, h - 0.3], 0.4);
      if (off(s) && off(q)) bar(ORANGE, [s, m, i % 2 ? h - 0.3 : h - DEEP], [q, m, i % 2 ? k - DEEP : k - 0.3], plain ? 0.7 : 0.45);
    }
    if (!plain && off(s) && off(q)) bar(ORANGE, [s, i % 2 ? TRUSS : -TRUSS, h - DEEP], [q, i % 2 ? -TRUSS : TRUSS, k - DEEP], 0.35);
  }
  if (plain) return;
  // Three lanes each way, as on most of the day, on both sides of the movable barrier. The lines run along the road: 10 ft of paint, then 30 ft of gap.
  run(BARRIER, a, c, -0.15, 0.15, 0, 0.81);
  for (const e of [-1, 1]) {
    for (const s of steps(a, c, 24).slice(0, -1)) line(s, min(c, s + 24), e * 9.2, 0.14);
    for (let s = ceil(a / 12.19) * 12.19; s + 3.05 < c; s += 12.19) for (const m of [3.25, 6.25]) line(s, s + 3.05, e * m, 0.14);
  }
}

if (process.argv[1]?.endsWith("golden-gate-bridge.mjs")) {
  const folder = process.argv[2] ?? "places/us/san-francisco", { center } = JSON.parse(readFileSync(join(folder, "place.json"), "utf8")), geo = project(center), dir = mkdtempSync(join(tmpdir(), "golden-gate-bridge-"));
  const place = (s, m = 0) => { const { lat, lon } = geo.from(flat(s, m)); return [lat, lon].map((v) => round(v * 1e7) / 1e7); };
  const CUT = [LONG * 0.25, LONG * 0.75].map((s) => (round((s / LONG) * PANELS) / PANELS) * LONG);
  // The builder lowers a bridge by 0.2 m, so its road lies under the map's. The lines and walkways here belong on top, so `pen` takes that back.
  // One model can reach 500 m from its own spot, so the bridge is three. The middle one touches no ground, so nothing of it may be drawn down to the water.
  const parts = [
    { id: "golden-gate-south", name: "San Francisco Tower", building: "w1330586852", a: FROM, c: CUT[0], more: (b, plain) => { tower(b, 0, plain); pylon(b, PYLONS[0]); pylon(b, PYLONS[1]); arch(b, plain); } },
    { id: "golden-gate-middle", name: "Golden Gate Bridge", building: "w537838948", a: CUT[0], c: CUT[1], more: () => {}, hangs: true },
    { id: "golden-gate-north", name: "Marin Tower", building: "w1330832666", a: CUT[1], c: TO, more: (b, plain) => { tower(b, LONG, plain); pylon(b, PYLONS[2]); } },
  ];
  // The names, heights and credits in these two files are right already, so they stay as they are.
  const kept = ["place.json", "facts.json"].map((n) => [join(folder, n), readFileSync(join(folder, n))]);
  try {
    for (const { id, name, building, a, c, more, hangs } of parts) {
      const home = (a + c) / 2, height = road(home), files = [false, true].map((plain) => { const b = pen(home, height - 0.2), file = join(dir, `${id}${plain ? "-plain" : ""}.glb`); deck(b, a, c, plain); more(b, plain); writeFileSync(file, glb(b.g)); return file; });
      await addLandmark(folder, files[0], { id, name, building, ...(hangs && { terrainFit: true }), plain: files[1], at: place(home), by: "andyszy", source: "https://www.openstreetmap.org/copyright", credit: "OpenStreetMap contributors", license: "ODbL-1.0", road: { height, width: 28, ends: [place(a), place(c)], along: [a, ...ROAD.map(([s]) => s).filter((s) => s > a && s < c), c].map((s) => [...place(s), round(road(s) * 100) / 100]) },
        notes: "Drawn in code by site/scripts/art/golden-gate-bridge.mjs. Spans, widths, the towers' height, the cables' thickness and the ropes' spacing are the bridge district's published numbers. The line and the towers' steps are from OpenStreetMap, and the road's heights and the cables' curve from the 2023 laser scan. The truss, ribs, railings, lamps, pylons and the arch over Fort Point are estimated." }, console.log);
    }
  } finally { rmSync(dir, { recursive: true }); for (const [f, text] of kept) writeFileSync(f, text); }

  // The map's own roads take the same heights, lose the posts that stood in the water, and get a walkway on each side that people can stand on.
  const file = join(folder, "scene.json"), scene = JSON.parse(readFileSync(file, "utf8")), on = (x, y, wide = 14, past = 0) => { const [s, m] = back(x, y); return s > FROM - past && s < TO + past && abs(m) < wide; };
  const old = new Set(scene.decks.flatMap((d, i) => (on(d[1], d[2], 20) && (d[0] < 2 || scene.deckPaths?.[i] === "model") ? [i] : []))), moved = new Map();
  scene.decks.forEach((_, i) => old.has(i) || moved.set(i, moved.size));
  scene.decks = scene.decks.filter((_, i) => !old.has(i));
  const again = (list) => list.filter((i) => moved.has(i)).map((i) => moved.get(i));
  scene.banks = again(scene.banks); scene.oneWay.decks = again(scene.oneWay.decks);
  if (scene.drives) scene.drives = scene.drives.map((d) => d.flatMap(([list, i]) => (list !== "decks" ? [[list, i]] : moved.has(i) ? [[list, moved.get(i)]] : [])));
  for (const d of scene.decks) if (d[0] >= 4) for (let i = 1; i < d.length; i += 3) if (on(d[i], d[i + 1])) d[i + 2] = round(road(back(d[i], d[i + 1])[0]) * 200) / 100;
  scene.posts = scene.posts.filter(([x, y]) => !on(x, y, 14, -3));
  scene.deckPaths = Object.fromEntries(Object.entries(scene.deckPaths ?? {}).flatMap(([i, kind]) => (moved.has(+i) ? [[moved.get(+i), kind]] : [])));
  for (const e of [-1, 1]) { scene.deckPaths[scene.decks.length] = "model"; scene.decks.push([3, ...steps(FROM, TO, STEP * 3).flatMap((s) => [...flat(s, (e * (CURB + EDGE)) / 2).map(round), round((road(s) + 0.2) * 200) / 100])]); }
  writeFileSync(file, JSON.stringify(scene));
}
