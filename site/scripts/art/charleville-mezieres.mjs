// Draws Place Ducale and four more landmarks of Charleville-Mézières as sections, from IGN's laser scan (LiDAR HD) and openly licensed photos.
//   node site/scripts/art/charleville-mezieres.mjs
// Each building has a frame: a spot in France's own grid, in whole meters, and the direction of `u` in degrees, clockwise from east. `v` runs to the left of `u`. Heights count from `floor`, in meters above the sea.
// Every length below was read from the scan. The script prints how far each finished shape is from it.
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { lambert93 } from "../../../packages/opencities/src/builder/france.mjs";
import { METERS } from "../../../packages/opencities/src/builder/geo.mjs";

const PLACE = join(dirname(fileURLToPath(import.meta.url)), "../../../places/fr/charleville-mezieres"), OUT = join(PLACE, "buildings"), BY = "HackTechDev", { PI, cos, sin, atan2, min, max, round, sqrt, abs } = Math;
const SCAN = "https://www.data.gouv.fr/datasets/mns-lidar-hd", photo = (name) => `https://commons.wikimedia.org/wiki/File:${encodeURIComponent(name.replaceAll(" ", "_"))}`;
const OCHER = "#bda67c", PALE = "#cdbc98", BRICK = "#9f7565", GRAY = "#b9ab90", WHITE = "#ddd5c2", DARK = "#3c4047", SLATE = "#5b5f69", ZINC = "#8d9196", DOOR = "#7c2f34", STONE = "#ae9c7a";

async function scan(model, [x, y], r) {
  const n = r * 4, b = Buffer.from(await (await fetch(`https://data.geopf.fr/wms-r?${new URLSearchParams({ SERVICE: "WMS", VERSION: "1.3.0", REQUEST: "GetMap", LAYERS: `IGNF_LIDAR-HD_${model}_ELEVATION.ELEVATIONGRIDCOVERAGE.LAMB93`, STYLES: "", CRS: "EPSG:2154", BBOX: [x - r, y - r, x + r, y + r].join(), WIDTH: n, HEIGHT: n, FORMAT: "image/x-bil;bits=32" })}`)).arrayBuffer());
  if (b.length !== n * n * 4) throw new Error("The heights came back in another form.");
  return ([e, s]) => { const i = Math.floor((e - x + r) * 2), j = Math.floor((y + r - s) * 2); return i < 0 || j < 0 || i >= n || j >= n ? NaN : b.readFloatLE((j * n + i) * 4); };
}
const inside = ([x, y], ring) => { let yes = false; for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) { const [a, b] = ring[i], [c, d] = ring[j]; if (b > y !== d > y && x < ((c - a) * (y - b)) / (d - b) + a) yes = !yes; } return yes; };
const areaOf = (ring) => abs(ring.reduce((t, [x, y], i) => { const [a, b] = ring[(i + 1) % ring.length]; return t + x * b - a * y; }, 0)) / 2;
/** The part of a convex ring where `side` of a corner is at least 0. */
const cut = (ring, side) => ring.flatMap((p, i) => { const q = ring[(i + 1) % ring.length], a = side(p), b = side(q), out = a >= 0 ? [p] : []; if (a >= 0 !== b >= 0) { const t = a / (a - b); out.push([p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t]); } return out; });

/** A building being drawn. `spot` is near it as [latitude, longitude], and `start` is where its frame begins on the survey's grid. */
function drawing(spot, start, turn) {
  const a = (turn * PI) / 180, c = cos(a), s = sin(a), parts = [], STEP = 1e-4, at = lambert93(...spot), n = lambert93(spot[0] + STEP, spot[1]), e = lambert93(spot[0], spot[1] + STEP);
  const grid = ([u, v]) => [start[0] + u * c + v * s, start[1] - u * s + v * c], frame = ([x, y]) => { const p = x - start[0], q = y - start[1]; return [p * c - q * s, p * s + q * c]; };
  const nx = [(n[0] - at[0]) / STEP, (n[1] - at[1]) / STEP], ex = [(e[0] - at[0]) / STEP, (e[1] - at[1]) / STEP], det = ex[0] * nx[1] - ex[1] * nx[0], lean = (atan2(...nx) * 180) / PI;
  const earth = ([x, y]) => { const p = x - at[0], q = y - at[1]; return [+(spot[0] + (ex[0] * q - ex[1] * p) / det).toFixed(7), +(spot[1] + (p * nx[1] - q * nx[0]) / det).toFixed(7)]; };
  const d = {
    parts, grid, frame, earth, start, /** Set to [axis, from, to] to draw only what lies between them, for a house that ends in the middle of a roof. */ only: null,
    add(ring, top, { base = 0, wall = OCHER, roof = SLATE, windows = "none" } = {}, down, eave) {
      const far = down && ((r) => r[0] * down[0] + r[1] * down[1]), all = down && ring.map(far), high = (r) => top - ((top - eave) * (far(r) - min(...all))) / (max(...all) - min(...all));
      if (d.only) { const [k, lo, hi] = d.only; ring = cut(cut(ring, (p) => p[k] - lo), (p) => hi - p[k]); }
      if (ring.length < 3 || areaOf(ring) < 0.05) return;
      const part = { ring, base, top, wall, roof, windows }; if (down) { const h = ring.map(high); Object.assign(part, { down, top: max(...h), eave: min(...h) }); if (part.top - part.eave < 0.05) { delete part.down; delete part.eave; } }
      if (part.top > base) parts.push(part);
    },
    box(u0, u1, v0, v1, top, how) { d.add([[min(u0, u1), min(v0, v1)], [max(u0, u1), min(v0, v1)], [max(u0, u1), max(v0, v1)], [min(u0, u1), max(v0, v1)]], top, how); },
    slope(ring, down, eave, top, how) { d.add(ring, top, how, down, eave); },
    /** A roof with its ridge along u, `r0` and `r1` meters away from either end. 0 makes a gable. */
    hip(u0, u1, v0, v1, eave, top, r0, r1, how = {}, mid = (v0 + v1) / 2) {
      d.slope([[u0, v0], [u1, v0], [u1 - r1, mid], [u0 + r0, mid]], [0, -1], eave, top, how); d.slope([[u0 + r0, mid], [u1 - r1, mid], [u1, v1], [u0, v1]], [0, 1], eave, top, how);
      if (r0) d.slope([[u0, v0], [u0 + r0, mid], [u0, v1]], [-1, 0], eave, top, how); if (r1) d.slope([[u1, v0], [u1, v1], [u1 - r1, mid]], [1, 0], eave, top, how);
    },
    /** The same with its ridge along v. */
    ridge(u0, u1, v0, v1, eave, top, r0, r1, how = {}, mid = (u0 + u1) / 2) {
      d.slope([[u0, v0], [mid, v0 + r0], [mid, v1 - r1], [u0, v1]], [-1, 0], eave, top, how); d.slope([[mid, v0 + r0], [u1, v0], [u1, v1], [mid, v1 - r1]], [1, 0], eave, top, how);
      if (r0) d.slope([[u0, v0], [u1, v0], [mid, v0 + r0]], [0, -1], eave, top, how); if (r1) d.slope([[u0, v1], [mid, v1 - r1], [u1, v1]], [0, 1], eave, top, how);
    },
    /** The steep lower half of a mansard, with a flat top. */
    mansard(u0, u1, v0, v1, z0, z1, run, how) {
      const h = { ...how, base: z0 - 0.2, wall: how.roof, windows: "none" }, [a0, a1, b0, b1] = [u0 + run, u1 - run, v0 + run, v1 - run];
      d.slope([[u0, v0], [u1, v0], [a1, b0], [a0, b0]], [0, -1], z0, z1, h); d.slope([[a0, b1], [a1, b1], [u1, v1], [u0, v1]], [0, 1], z0, z1, h); d.slope([[u0, v0], [a0, b0], [a0, b1], [u0, v1]], [-1, 0], z0, z1, h); d.slope([[a1, b0], [u1, v0], [u1, v1], [a1, b1]], [1, 0], z0, z1, h);
      d.box(a0, a1, b0, b1, z1, { ...h, roof: how.deck ?? how.roof });
    },
    circle: (u, v, r, sides = 24, from = 0, till = 360) => Array.from({ length: sides + (till - from < 360 ? 1 : 0) }, (_, i) => { const q = ((from + ((till - from) * i) / sides) * PI) / 180; return [u + r * cos(q), v + r * sin(q)]; }),
    /** A pointed roof on a ring, such as a spire. */
    spire(ring, eave, top, how) { d.add(ring, top, how); if (parts.at(-1)?.ring === ring) parts.at(-1).cone = top - eave; },
    /** Something flat on a wall: a window, a door or a stone. `side` is the wall, such as ["v", -8.3, -1] for the one at v = -8.3 that looks toward smaller v. An arch adds two narrower steps. */
    pane([axis, where, out], mid, w, z0, z1, { color = DARK, arch = false, thick = 0.1 } = {}) {
      const put = (half, a, b) => { const p = where - out * 0.3, q = where + out * thick, how = { base: a, wall: color, roof: color }; axis === "v" ? d.box(mid - half, mid + half, p, q, b, how) : d.box(p, q, mid - half, mid + half, b, how); };
      put(w / 2, z0, z1); if (arch) { put(w * 0.42, z1, z1 + w * 0.22); put(w * 0.27, z1 + w * 0.22, z1 + w * 0.4); }
    },
    /** A round clock as a stack of slices, because sections have upright walls. */
    clock(wall, mid, r, z) { const n = 4, h = r / (n + 0.5); for (let i = -n; i <= n; i++) d.pane(wall, mid, 2 * sqrt(max(0, r ** 2 - (i * h) ** 2)), z + (i - 0.5) * h, z + (i + 0.5) * h, { color: "#ecebe4", thick: 0.14 }); d.pane(wall, mid, 0.12, z, z + r * 0.75, { thick: 0.2 }); d.pane(wall, mid + r * 0.25, r * 0.5, z - 0.06, z + 0.06, { thick: 0.2 }); },
  };
  d.finish = (floor, ground) => {
    // The viewer counts from the average ground under all corners.
    const spots = parts.flatMap((p) => p.ring.map((q) => ground(grid(q)))).filter(Number.isFinite), zero = spots.reduce((t, h) => t + h, 0) / spots.length, up = (h) => round((h + floor - zero) * 100) / 100;
    return parts.map((p) => {
      const lowest = p.base > 0 ? { base: max(0, up(p.base)) } : {}, one = { outline: p.ring.map((q) => earth(grid(q))), ...lowest, top: up(p.top), wall: p.wall, roofColor: p.roof, windows: p.windows };
      if (p.down) { const [x0, y0] = grid([0, 0]), [x1, y1] = grid(p.down); Object.assign(one, { roof: "slope", roofHeight: round((p.top - p.eave) * 100) / 100, slopeToward: round((atan2(x1 - x0, y1 - y0) * 180) / PI - lean + 720) % 360 }); }
      if (p.cone) Object.assign(one, { roof: "pointed", roofHeight: round(p.cone * 100) / 100 });
      return one;
    });
  };
  /** The highest point of the drawing over a spot, above its floor. */
  d.over = (p) => parts.reduce((h, q) => { if (q.cone || !inside(p, q.ring)) return h; if (!q.down) return max(h, q.top); const far = (r) => r[0] * q.down[0] + r[1] * q.down[1], all = q.ring.map(far), a = min(...all), b = max(...all); return max(h, q.top - ((q.top - q.eave) * (far(p) - a)) / (b - a)); }, 0);
  return d;
}

const NOTE = "Heights, roofs and outlines were measured in IGN's laser scan. Windows, doors and wall colors are estimated from photos.";
const done = [], scene = JSON.parse(readFileSync(join(PLACE, "scene.json"), "utf8")), { center } = JSON.parse(readFileSync(join(PLACE, "place.json"), "utf8"));

/** A building's outline on the map, on the survey's grid. scene.json counts half meters east and north of the center. */
const outlineOf = (id) => {
  const part = scene.parts.find((p) => p[9] === id), row = scene.buildings.find((b) => b[0] === id) ?? (part && [id, 0, ...part.slice(10)]); if (!row) throw new Error(`${id} isn't on the map.`);
  const kx = METERS * cos((center[0] * PI) / 180), ring = []; for (let i = 2; i + 1 < row.length; i += 2) if (typeof row[i] === "number") ring.push(lambert93(center[0] + row[i + 1] / 2 / METERS, center[1] + row[i] / 2 / kx));
  return ring;
};

// ---- Place Ducale: 27 pavilions with steep slate roofs over arcades, on all four sides. The houses were split since, often in the middle of a roof.
const SQUARE = [49.7735, 4.7208], MID = [824029, 6965193], TURN = 18.02, GROUND = 148.6, [square, bare] = await Promise.all([scan("MNS", MID, 135), scan("MNT", MID, 135)]);
/** Each side: `at` turns meters along the front and behind it into the frame. Pavilions run from `a` to `b` along it. A low one joins its neighbors under a plainer roof. */
const SIDES = {
  north: { k: 0, at: (s, t) => [s, 49 + t], wall: ["v", 49, -1], sign: 1, pavilions: [[-60.8, -47.7], [-47.6, -34.8], [-34.8, -28.3, "raised"], [-28.4, -15.3], [-15.6, -1.6], [8.6, 22.6], [22.5, 35.8], [35.8, 41.6, "low"], [41.4, 54.3], [54.7, 68.4]],
    houses: { w91133128: [-61.4, -47.9], w91148975: [-47.9, -41.2], w91157879: [-41.2, -34.7], w91134611: [-34.7, -28.5], w91139400: [-28.5, -22.2], w91140539: [-22.2, -15.4], w91144180: [-15.4, -1.4], w91144852: [8.3, 15.9], w91129148: [15.9, 22.3], w91154760: [22.3, 28.8], w91139601: [28.8, 36.1], w91154428: [36.1, 41.4], w91156933: [41.4, 54.2], w91143039: [54.2, 61.8], w91125568: [61.8, 68.7] } },
  south: { k: 0, at: (s, t) => [s, -39.3 - t], wall: ["v", -39.3, 1], sign: -1, pavilions: [[-60.8, -47.4], [-47.2, -34.6], [-34.6, -28, "attic"], [-28.2, -15.3], [-15.2, -1.2], [8.8, 22.5], [22.2, 35.6], [35.4, 42.2, "low"], [42.2, 54.7], [54.5, 67.8]],
    houses: { w91124414: [-61.4, -47.4], w91139424: [-47.4, -34.6], w91129020: [-34.6, -28], w91148038: [-28, -21.6], w91140928: [-21.6, -15.2], w91144818: [-15.2, -1.2], w91136045: [8.5, 28.95], w91125391: [28.95, 35.5], w91152106: [35.5, 41.8], w91142405: [41.8, 49.1], w91133426: [49.1, 54.4], w91134770: [54.4, 66.4] } },
  east: { k: 1, at: (s, t) => [67.6 + t, s], wall: ["u", 67.6, -1], pavilions: [[36.4, 49.9], [23.6, 36.4], [9.5, 23.6], [-14.2, -0.3], [-27, -14.1], [-40.1, -26.8]],
    houses: { w91155332: [36.45, 49.9], w91151418: [30, 36.45], w91150174: [23.6, 30], w91149456: [-14.1, -0.1], w91151638: [-20.6, -14.1], w91150620: [-26.8, -20.6], w91143764: [-33.1, -26.8], w91143006: [-40, -33.1] } },
  west: { k: 1, at: (s, t) => [-60.6 - t, s], wall: ["u", -60.6, 1], pavilions: [[35.8, 49.1]], houses: { w91157098: [41.7, 49.1], w91137369: [35.7, 41.7] } },
};
const heightAt = (d, p) => square(d.grid(p)) - GROUND, middle = (l) => l.sort((a, b) => a - b)[l.length >> 1];
/** The plain wings behind a front: the outline in cells of about 3 m, each as high as the scan's middle there, joined along `u` or `v` where they are alike. */
function wings(d, id, skip, wall = GRAY) {
  const ring = outlineOf(id).map(d.frame), us = ring.map((p) => p[0]), vs = ring.map((p) => p[1]), C = 3, [u0, u1, v0, v1] = [min(...us), max(...us), min(...vs), max(...vs)], nu = max(1, round((u1 - u0) / C)), nv = max(1, round((v1 - v0) / C)), du = (u1 - u0) / nu, dv = (v1 - v0) / nv, rows = [];
  for (let j = 0; j < nv; j++) { let open; const row = []; for (let i = 0; i < nu; i++) {
    const heights = []; let hits = 0; for (let p = 0.1; p < 1; p += 0.2) for (let q = 0.1; q < 1; q += 0.2) { const spot = [u0 + (i + p) * du, v0 + (j + q) * dv]; if (inside(spot, ring) && !skip(spot)) { hits++; heights.push(heightAt(d, spot)); } }
    const h = hits >= 12 ? middle(heights) : 0; if (h < 2.5) { open = undefined; continue; }
    if (open && abs(open.h - h) < 1.1) { open.h = (open.h * open.n + h) / ++open.n; open.b = i + 1; } else row.push((open = { a: i, b: i + 1, j, k: j + 1, h, n: 1 }));
  } rows.push(row); }
  for (let j = 1; j < rows.length; j++) for (const r of rows[j]) { const over = rows[j - 1].find((q) => !q.gone && q.a === r.a && q.b === r.b && abs(q.h - r.h) < 1.1); if (over) { rows[j][rows[j].indexOf(r)] = Object.assign(over, { k: j + 1 }); } }
  for (const r of new Set(rows.flat())) d.box(u0 + r.a * du, u0 + r.b * du, v0 + r.j * dv, v0 + r.k * dv, round(r.h * 10) / 10, { wall, roof: ZINC, windows: "separate" });
}
function front(d, side, [a, b, kind], from, till) {
  const { at, k, wall } = side, D = 9.9, eave = kind === "raised" ? 14.2 : 12, top = { low: 15.7, raised: 17.4 }[kind] ?? 19.8, mid = (a + b) / 2, how = { wall: OCHER, roof: SLATE }, P = (list) => list.map(([s, t]) => at(s, t)), out = [at(0, 0)[0] - at(0, 1)[0], at(0, 0)[1] - at(0, 1)[1]], back = out.map((q) => -q);
  d.only = [k, from, till];
  const block = (s0, s1, t0, t1, z, h) => d.add(P([[s0, t0], [s1, t0], [s1, t1], [s0, t1]]), z, h), along = [at(1, 0)[0] - at(0, 0)[0], at(1, 0)[1] - at(0, 0)[1]], start = along.map((q) => -q);
  const [r0, r1] = kind ? [0.02, 0.02] : [3.7, 3.4], m = 5.1;
  if (kind === "attic") { d.slope(P([[a, 0], [b, 0], [b - 0.8, 2], [a + 0.8, 2]]), out, 16.4, 20.8, how); d.slope(P([[a, D], [a + 0.8, D - 1.5], [b - 0.8, D - 1.5], [b, D]]), back, 16.4, 20.8, how); d.slope(P([[a, 0], [a + 0.8, 2], [a + 0.8, D - 1.5], [a, D]]), start, 16.4, 20.8, how); d.slope(P([[b, 0], [b, D], [b - 0.8, D - 1.5], [b - 0.8, 2]]), along, 16.4, 20.8, how); block(a + 0.8, b - 0.8, 2, D - 1.5, 21.9, { ...how, wall: SLATE }); }
  else {
    d.slope(P([[a, 0], [b, 0], [b - r1, m], [a + r0, m]]), out, eave, top, how); d.slope(P([[a + r0, m], [b - r1, m], [b, D], [a, D]]), back, eave, top, how);
    if (!kind) { d.slope(P([[a, 0], [a + r0, m], [a, D]]), start, eave, top, how); d.slope(P([[b, 0], [b, D], [b - r1, m]]), along, eave, top, how); }
  }
  // The stone bands and the cornice.
  block(a, b, -0.12, 0.3, 4.75, { base: 4.4, wall: PALE, roof: PALE }); block(a, b, -0.1, 0.3, 8.25, { base: 8, wall: PALE, roof: PALE }); block(a, b, -0.3, 0.3, 12, { base: 11.55, wall: PALE, roof: PALE });
  // Four arches and four windows to a pavilion, two to a low one, with brick between them.
  const n = kind ? 2 : 4, w = (b - a) / n;
  for (let i = 0; i < n; i++) {
    const s = a + (i + 0.5) * w; d.pane(wall, s, 2.1, 0, 2.7, { arch: true, color: "#2f2c2b" });
    for (const z of [5.4, 8.9]) { d.pane(wall, s, 1.65, z - 0.2, z + 2.35, { color: PALE, thick: 0.08 }); d.pane(wall, s, 1.2, z, z + 2.1, { thick: 0.12 }); d.pane(wall, s, 0.1, z, z + 2.1, { color: "#e6e2d6", thick: 0.15 }); d.pane(wall, s, 1.2, z + 1.3, z + 1.4, { color: "#e6e2d6", thick: 0.15 }); }
    if (i) for (const z of [5, 8.5]) d.pane(wall, s - w / 2, max(0.5, w - 2.4), z, z + 2.8, { color: BRICK, thick: 0.05 });
  }
  if (kind === "low" || kind === "raised") for (const s of [a + w / 2, b - w / 2]) { block(s - 0.6, s + 0.6, 0.4, 2.4, eave + 1.9, { base: eave, wall: PALE, roof: SLATE }); }
  if (!kind) {
    // The wide dormer with its pediment, a round one on either side, and the chimney on the ridge.
    block(mid - 2.3, mid + 2.3, 0.1, 2.2, 14.6, { base: 11.9, wall: PALE, roof: SLATE });
    for (const f of [-1, 1]) { d.slope(P([[mid, -0.1], [mid + f * 2.5, -0.1], [mid + f * 2.5, 2.6], [mid, 2.6]]), along.map((q) => q * f), 14.6, 15.9, { base: 14.5, wall: PALE, roof: SLATE }); block(mid + f * 1.1 - 0.5, mid + f * 1.1 + 0.5, -0.02, 0.4, 14.1, { base: 12.5, wall: DARK, roof: DARK }); block(mid + f * 3.9 - 0.65, mid + f * 3.9 + 0.65, 0.3, 1.5, 13.7, { base: 12, wall: PALE, roof: SLATE }); block(mid + f * 3.9 - 0.3, mid + f * 3.9 + 0.3, 0.2, 0.5, 13.2, { base: 12.6, wall: DARK, roof: DARK }); }
    block(mid - 0.95, mid + 0.95, m - 0.55, m + 0.55, 21.3, { base: 17, wall: STONE, roof: PALE }); block(mid - 1.1, mid + 1.1, m - 0.7, m + 0.7, 21, { base: 20.6, wall: PALE, roof: PALE });
  }
  d.only = null;
}
const DUCALE = ["Place Ducale Bâtiments nord au matin (juillet 2024).JPG", "Vue Place Ducale côté sud à Charleville-Mézières au matin (juillet 2024).JPG", "Place Ducale 28-54 with terraces, Charleville-Mézières.jpg"];
const facts = JSON.parse(readFileSync(join(PLACE, "facts.json"), "utf8"));
for (const side of Object.values(SIDES)) for (const [id, [from, till]] of Object.entries(side.houses)) {
  const d = drawing(SQUARE, MID, TURN), depth = (p) => { const [x0, y0] = side.at(0, 0), [x1, y1] = side.at(0, 1); return (p[0] - x0) * (x1 - x0) + (p[1] - y0) * (y1 - y0); };
  for (const p of side.pavilions) if (p[1] > from + 0.3 && p[0] < till - 0.3) front(d, side, p, from, till);
  wings(d, id, (p) => depth(p) < 9.6 && p[side.k] > from - 0.3 && p[side.k] < till + 0.3);
  done.push([id, facts[id]?.name ?? "Pavilion on Place Ducale", d, GROUND, DUCALE, `${NOTE} Where a house ends in the middle of a roof, its share is drawn. The wings behind the front are plain blocks at the scan's height.`, square, bare]);
}

{ // The town hall on the west side of the square, with its clock tower.
  const d = drawing(SQUARE, MID, TURN), stone = { wall: OCHER, roof: SLATE }, cap = { wall: PALE, roof: PALE }, F = GROUND - 149, wall = ["u", -58.3, 1], south = ["u", -61, 1];
  d.ridge(-73.8, -61, -40, -24.2, 11.5, 15.4, 5, 0, { ...stone, windows: "none" }, -67); d.ridge(-66.4, -61, -9.8, -3, 11.6, 14, 0, 2, stone); d.box(-74.2, -66.4, -9.6, -3, 12.8, { ...stone, roof: ZINC, windows: "separate" });
  d.ridge(-66.6, -58.3, -23.6, -9.7, 16, 19.4, 4, 4, stone); d.box(-66.7, -58, -23.8, -9.5, 16.1, { ...cap, base: 15.5 }); d.box(-61, -58.15, -23.7, -9.6, 8.3, { ...cap, base: 7.7 }); d.box(-61.2, -60.8, -40, -24, 11.6, { ...cap, base: 11 });
  for (const v of [-21.6, -16.65, -11.7]) { d.pane(wall, v, 1.5, 12, 14.4); d.pane(wall, v, 1.9, 8.8, 11.4, { color: PALE }); d.pane(wall, v, 1.4, 8.9, 11.3, { thick: 0.14 }); d.pane(wall, v, 1.6, 0.9, 4.6, { color: v === -16.65 ? DOOR : DARK }); }
  for (const v of [-23, -19.1, -14.2, -10.3]) d.pane(wall, v, 0.7, 0, 15.5, { color: PALE, thick: 0.18 });
  // The curved pediment over the middle.
  for (const [h, z] of [[3, 16.7], [2.5, 17.2], [1.7, 17.6]]) d.box(-60, -58, -16.65 - h, -16.65 + h, z, { ...cap, base: 16 });
  for (const v of [-37.5, -34.2, -30.9, -27.6]) { d.pane(south, v, 1.4, 6.8, 9.6); d.pane(south, v, 1.5, 0.8, 4); } for (const v of [-8.4, -4.8]) { d.pane(["u", -61, 1], v, 1.3, 6.8, 9.6); d.pane(["u", -61, 1], v, 1.4, 0.4, 3.8, { color: DOOR }); }
  // The tower: the clocks, a balcony, a smaller top floor and the open lantern.
  const m = [-70.5, -16.85], [tu, tv] = m, sq = (h, top, how) => d.box(tu - h, tu + h, tv - h, tv + h, top, how);
  sq(3.55, 28, stone); sq(3.9, 28.6, { ...cap, base: 27.5 }); sq(3.75, 29.4, { ...cap, base: 28.5 }); sq(2.95, 32.4, { ...stone, base: 28.5 }); sq(3.15, 32.7, { ...cap, base: 32.2 }); sq(2.6, 36.2, { base: 32.5, wall: "#6f7880", roof: ZINC, windows: "none" }); sq(2.85, 36.7, { base: 36.1, wall: "#59626b", roof: ZINC });
  for (const w of [["u", tu + 3.55, 1], ["u", tu - 3.55, -1], ["v", tv + 3.55, 1], ["v", tv - 3.55, -1]]) { const c = w[0] === "u" ? tv : tu; d.clock(w, c, 1.35, 24.9); d.pane(w, c, 0.7, 19.8, 21.6); }
  for (const w of [["u", tu + 2.95, 1], ["u", tu - 2.95, -1], ["v", tv + 2.95, 1], ["v", tv - 2.95, -1]]) for (const o of [-1.2, 1.2]) d.pane(w, (w[0] === "u" ? tv : tu) + o, 0.9, 29.4, 31.4);
  for (const w of [["u", tu + 2.6, 1], ["u", tu - 2.6, -1], ["v", tv + 2.6, 1], ["v", tv - 2.6, -1]]) for (const o of [-1.7, 0, 1.7]) d.pane(w, (w[0] === "u" ? tv : tu) + o, 1.1, 33, 35.8);
  for (const p of d.parts) { p.top -= F; if (p.base > 0) p.base -= F; if (p.eave !== undefined) p.eave -= F; }
  wings(d, "w91137625", (p) => p[0] > -74.3); 
  done.push(["w91137625", facts.w91137625.name, d, GROUND, ["Hôtel de ville de Charleville-Mézières côté nord au matin (juillet 2024).JPG", "Charleville-Mézières, Hôtel de ville -- 2017 -- 4853.jpg"], `${NOTE} The words on the front, the flags and the mast on the tower are left out.`, square, bare]);
}

{ // The neoclassical building across the street from the town hall, on the same side.
  const d = drawing(SQUARE, MID, TURN), stone = { wall: PALE, roof: SLATE }, wall = ["u", -57.6, 1];
  d.ridge(-63.4, -57.6, 18.4, 34.6, 12, 14.4, 2.6, 2.6, stone); d.box(-69.4, -63.4, 28.6, 33.8, 12.6, { ...stone, roof: ZINC, windows: "separate" }); d.box(-68, -63.4, 19.4, 28.6, 10.4, { ...stone, roof: ZINC }); d.box(-63.5, -57.4, 18.3, 34.7, 12.1, { base: 11.5, wall: STONE, roof: STONE });
  d.add(d.circle(-56.9, 26.4, 1.5, 12), 4.6, { wall: STONE, roof: STONE });
  for (const v of [20.3, 23.3, 26.4, 29.5, 32.6]) { d.pane(wall, v, 1.5, 6.4, 9.4); if (v !== 26.4) d.pane(wall, v, 1.7, 0.6, 3.6, { arch: true }); } for (const v of [18.9, 21.8, 24.8, 28, 31, 34.1]) d.pane(wall, v, 0.55, 0.3, 11.5, { color: STONE, thick: 0.18 });
  done.push(["w91141362", facts.w91141362?.name ?? "Building on Place Ducale", d, GROUND, ["Charleville-Mézières, Hôtel de ville -- 2017 -- 4853.jpg"], NOTE, square, bare]);
}

{ // Musée Arthur Rimbaud, the old ducal mill. v runs north across the arm of the Meuse, and the front looks toward smaller v.
  const d = drawing([49.77573, 4.72206], [824114, 6965443], 20), brick = { wall: BRICK, roof: SLATE }, cap = { wall: PALE, roof: PALE }, front = ["v", -11.3, -1];
  const [w, e, s, n] = [-7, 6.7, -11.3, 2.3], Z = 17, M = -0.15;
  d.box(w, e, s, n, 5.2, { ...cap, wall: STONE }); d.box(w, e, s, n, Z, brick); d.mansard(w, e, s, n, Z, 19.4, 2.9, { ...brick, deck: SLATE }); d.hip(w + 2.8, e - 2.8, s + 2.8, n - 2.8, 19.3, 24.4, 1.3, 1.3, { ...brick, base: 19.1, wall: SLATE }, -4.5); d.box(w - 0.35, e + 0.35, s - 0.35, n + 0.35, Z + 0.1, { ...cap, base: Z - 0.7 }); d.box(w - 0.1, e + 0.1, s - 0.1, n + 0.1, 5.5, { ...cap, base: 5 });
  for (const u of [w, e]) for (const v of [s, n]) d.box(u - 0.7, u + 0.7, v - 0.7, v + 0.7, Z - 0.6, { ...cap, wall: OCHER });
  // The front: four giant columns on their pedestals, the pediment, the steps and the windows.
  d.box(w, e, s - 0.25, s + 0.2, Z - 0.5, { ...cap, wall: OCHER, base: 5.2 });
  for (const u of [-6.1, -2.6, 2.3, 5.8]) { d.box(u - 0.75, u + 0.75, s - 1.15, s, 5.2, { ...cap, wall: STONE }); d.add(d.circle(u, s - 0.6, 0.5, 12), 14.2, { base: 5.2, wall: PALE, roof: PALE }); for (let z = 5.8; z < 13.6; z += 1.15) d.add(d.circle(u, s - 0.6, 0.58, 12), z + 0.6, { base: z, wall: OCHER, roof: OCHER }); d.box(u - 0.7, u + 0.7, s - 1.2, s, 14.8, { ...cap, base: 14.1 }); }
  for (const [a, b] of [[-6.9, -1.9], [1.6, 6.6]]) d.box(a, b, s - 1.25, s, 16.3, { ...cap, base: 14.8 });
  for (const f of [-1, 1]) d.slope([[M, s - 1.3], [M + f * 7.2, s - 1.3], [M + f * 7.2, s + 1.2], [M, s + 1.2]], [f, 0], 16.4, 19.4, { ...cap, base: 16.2, wall: OCHER, roof: SLATE });
  for (const [u, z] of [[M, 7], [-4.35, 7], [4.05, 7], [M, 11]]) { d.pane(front, u, 1.7, z - 0.2, z + 2.4, { color: PALE, thick: 0.32 }); d.pane(front, u, 1.25, z, z + 2.2, { thick: 0.36 }); d.pane(front, u, 0.1, z, z + 2.2, { color: "#e6e2d6", thick: 0.39 }); }
  d.pane(front, M, 1.5, 2.9, 5.7, { color: DOOR, thick: 0.36 }); d.box(M - 1.6, M + 1.6, s - 2.2, s, 2.8, { wall: STONE, roof: PALE }); for (const f of [-1, 1]) for (let i = 0; i < 6; i++) d.box(M + f * (1.6 + i * 0.6), M + f * (2.2 + i * 0.6), s - 2.1, s - 0.2, 2.4 - i * 0.45, { wall: STONE, roof: PALE }); d.pane(["v", s - 2.2, -1], M, 1.1, 0, 2, { color: DOOR });
  for (const wall of [["u", w, -1], ["u", e, 1]]) { for (const v of [-9, -4.5, 0]) for (const z of [5.9, 9.2, 13]) { d.pane(wall, v, 1.7, z - 0.2, z + 2.5, { color: PALE }); d.pane(wall, v, 1.15, z, z + 2.3, { thick: 0.15 }); } for (const z of [8.7, 12.4]) d.pane(wall, -4.5, 13.2, z, z + 0.25, { color: PALE }); }
  // The wing over the second arch, with the river running under both.
  d.box(-7, 6.6, 2.3, 11.4, 5.2, { ...cap, wall: STONE }); d.ridge(-7, 6.6, 2.3, 11.4, 8.6, 13.4, 0, 3.2, brick); d.box(-7.15, 6.75, 2.3, 11.55, 8.7, { ...cap, base: 8.2 });
  for (const wall of [["u", -7, -1], ["u", 6.6, 1]]) { for (const v of [-2.8, 6.4]) d.pane(wall, v, 4, 0, 1.7, { arch: true, color: "#23282b" }); for (const v of [4.6, 8.6]) d.pane(wall, v, 1, 5.9, 7.6); }
  for (const u of [-1.9, 1.6]) { d.add(d.circle(u, -4.5, 0.14, 6), 26.4, { base: 24.2, wall: DARK, roof: DARK }); d.add(d.circle(u, -4.5, 0.3, 8), 25.6, { base: 25.1, wall: DARK, roof: DARK }); }
  done.push(["w91146071", "Musée Arthur Rimbaud", d, 144.1, ["Musée Arthur Rimbaud de Charleville-Mézières (juillet 2024).JPG", "Charleville mezieres musée rimbaud 01.jpg", "La Meuse et Musée Rimbaud à Charleville-Mézières (juillet 2024).JPG"], `${NOTE} The coat of arms in the pediment and the words on the front are left out. The arches over the water are dark panes.`]);
}

{ // Basilique Notre-Dame d'Espérance. u runs toward the choir, and the tower stands at the west end.
  const d = drawing([49.76107, 4.71584], [823701, 6963802], 4), stone = { wall: STONE, roof: SLATE }, cap = { wall: PALE, roof: PALE }, low = { wall: STONE, roof: ZINC }, V = 4.55;
  d.box(-31.3, 21, -8.7, 17.8, 13.2, low); d.box(-31.45, 21.1, -8.85, 17.95, 13.9, { ...cap, base: 13 }); d.box(-30.9, 20.6, -8.3, 17.4, 14, { ...low, base: 13.1 });
  // The nave and the choir, the transept, and the ring of chapels around the choir.
  d.hip(-21, 20, 0.4, 8.7, 20.2, 27.2, 0, 0, stone); d.spire(d.circle(20, V, 4.2, 8, -90, 90), 20.2, 23.5, stone); d.ridge(3.2, 10.8, -8.7, 17.9, 20.5, 25.6, 0, 0, stone);
  d.add(d.circle(20.5, V, 11.7, 12, -90, 90), 13.2, low); d.add(d.circle(20.5, V, 11.9, 12, -90, 90), 13.9, { ...cap, base: 13.1 }); d.add(d.circle(20.5, V, 11.4, 12, -90, 90), 14, { ...low, base: 13.2 });
  for (let i = 0; i < 6; i++) { const a = ((-75 + i * 30) * PI) / 180, q = (r, s) => [20.5 + r * cos(a) - s * sin(a), V + r * sin(a) + s * cos(a)]; d.add([q(11, -0.55), q(13.6, -0.55), q(13.6, 0.55), q(11, 0.55)], 11.5, stone); d.spire([q(12.2, -0.4), q(13, -0.4), q(13, 0.4), q(12.2, 0.4)], 13, 15.8, { ...cap, base: 11.4 }); }
  for (let i = 0; i < 5; i++) { const a = ((-60 + i * 30) * PI) / 180, q = (r, s) => [20.5 + r * cos(a) - s * sin(a), V + r * sin(a) + s * cos(a)]; for (const [h, z0, z1] of [[1.1, 3.6, 9], [0.7, 9, 10], [0.3, 10, 10.7]]) d.add([q(11, -h), q(11.75, -h), q(11.75, h), q(11, h)], z1, { base: z0, wall: DARK, roof: DARK }); }
  // Buttresses with their pinnacles along the aisles, and a tall window in each bay.
  const piers = [-30.5, -26.4, -22.4, -17.7, -13.8, -9.4, -5.3, -0.8, 11.2, 15.1];
  for (const [v, f] of [[-8.7, -1], [17.8, 1]]) {
    for (const u of piers) { d.box(u - 0.55, u + 0.55, v - f * 0.3, v + f * 0.75, 11.8, stone); d.box(u - 0.42, u + 0.42, v - f * 0.3, v + f * 0.5, 15, { ...cap, base: 11.7 }); d.spire([[u - 0.42, v - f * 0.4], [u + 0.42, v - f * 0.4], [u + 0.42, v + f * 0.45], [u - 0.42, v + f * 0.45]], 15, 17.6, { ...cap, base: 14.9 }); }
    for (let i = 1; i < piers.length; i++) { if (piers[i] > 5 && piers[i] < 12) continue; d.pane(["v", v, f], (piers[i] + piers[i - 1]) / 2, 2.1, 3.6, 8.6, { arch: true }); }
    // The end of the transept: its door or window, and the two turrets beside the gable.
    d.pane(["v", v, f], 7, 3.4, 7, 14.5, { arch: true }); d.pane(["v", v, f], 7, 2, 0, 3.4, { arch: true, color: "#4b3a30" });
    for (const u of [3.3, 10.7]) { d.box(u - 0.7, u + 0.7, v - f * 0.8, v + f * 0.6, 21, stone); d.spire([[u - 0.7, v - f * 0.8], [u + 0.7, v - f * 0.8], [u + 0.7, v + f * 0.6], [u - 0.7, v + f * 0.6]], 21, 24.6, { ...cap, base: 20.9 }); }
  }
  for (const [v, f] of [[0.4, -1], [8.7, 1]]) for (const u of [-18, -13.8, -9.4, -5.2, -0.9, 14, 17.8]) d.pane(["v", v, f], u, 1.7, 14.8, 17.8, { arch: true });
  // The tower: the porch, the floor with the great window, the belfry with its balustrades, and the spire.
  const [a, b, c, e] = [-31, -20.6, -0.6, 9.7], tu = (a + b) / 2, sq = (h, top, how) => d.box(tu - h, tu + h, V - h, V + h, top, how), corners = (h, r, z0, z1, z2) => { for (const x of [-1, 1]) for (const y of [-1, 1]) { const p = tu + x * h, q = V + y * h, ring = [[p - r, q - r], [p + r, q - r], [p + r, q + r], [p - r, q + r]]; d.add(ring, z1, { ...stone, base: z0 }); d.spire(ring.map((o) => [...o]), z1, z2, { ...cap, base: z1 - 0.1 }); } };
  d.box(a, b, c, e, 24.5, stone); d.box(-33.6, a, 0.2, 8.9, 19, stone); d.box(-33.75, a, 0, 9.1, 19.6, { ...cap, base: 18.8 }); corners(5, 0.9, 0, 23.4, 27.6); sq(5.35, 25.2, { ...cap, base: 24.2 });
  sq(4.45, 39.3, { ...stone, base: 24.4 }); sq(4.75, 40.1, { ...cap, base: 38.9 }); sq(4.6, 34.2, { ...cap, base: 33.7 }); corners(4.3, 0.6, 24.4, 40.6, 45);
  const west = ["u", -33.6, -1]; d.pane(west, V, 3.2, 0, 4.6, { arch: true, color: PALE, thick: 0.15 }); d.pane(west, V, 2.2, 0, 4, { arch: true, color: "#54302f", thick: 0.22 }); d.pane(west, V, 3, 9.6, 15, { arch: true }); d.box(-34, -33.5, 0.8, 8.3, 8.3, { ...cap, base: 7.4 });
  for (const v of [-4.8, 13.8]) { d.pane(["u", -31.3, -1], v, 2.6, 3.4, 8.4, { arch: true }); for (const f of [-1, 1]) d.slope([[-31.6, v], [-31.6, v + f * 3.6], [-30.6, v + f * 3.6], [-30.6, v]], [0, f], 13.4, 17.6, { ...cap, base: 13.2 }); }
  for (const w of [["u", tu - 4.45, -1], ["u", tu + 4.45, 1], ["v", V - 4.45, -1], ["v", V + 4.45, 1]]) { const m = w[0] === "u" ? V : tu; for (const o of [-1.5, 1.5]) d.pane(w, m + o, 1.6, 27.8, 32, { arch: true }); for (const o of [-2.6, 0, 2.6]) d.pane(w, m + o, 1.2, 35.4, 37.4, { arch: true }); }
  const ring = (r, z0, z1, how) => d.add(d.circle(tu, V, r, 8, 22.5, 382.5), z1, { ...how, base: z0 }), lead = { wall: "#666a74", roof: "#666a74" };
  ring(3.7, 40, 44.2, lead); ring(2.7, 44, 46.4, lead);
  for (let i = 0; i < 8; i++) { const q = (i * PI) / 4 + PI / 8, x = tu + 3.3 * cos(q), y = V + 3.3 * sin(q), r = [[x - 0.3, y - 0.3], [x + 0.3, y - 0.3], [x + 0.3, y + 0.3], [x - 0.3, y + 0.3]]; d.spire(r, 45, 48, { ...lead, base: 44 }); }
  for (const [r, z] of [[2.45, 46.3], [2.2, 48], [1.95, 49.7], [1.7, 51.4], [1.5, 53]]) ring(r, z, z + 1.8, lead); ring(1.75, 54.6, 55.1, lead); ring(1.05, 55, 58, lead); ring(1.3, 57.8, 58.3, lead); d.spire(d.circle(tu, V, 1, 8, 22.5, 382.5), 58.3, 66.6, { ...lead, base: 58.2 }); d.add(d.circle(tu, V, 0.16, 6), 68, { base: 65.4, wall: DARK, roof: DARK });
  // The sacristy beside the choir.
  d.ridge(17, 28, -18, -11.6, 7, 10.6, 2, 2, stone); d.box(20.8, 24.2, -11.8, -7.5, 6.5, low);
  done.push(["w91156264", "Basilique Notre-Dame d'Espérance", d, 153.7, ["Charleville-Mézières, Basilique Notre Dame D'esperance -- 2017 -- 4839.jpg", "Basilique Notre-Dame-d'Espérance of Charleville-Mézières-9168.jpg", "Charleville-Mézières, Basilique Notre Dame D'esperance -- 2017 -- 4834.jpg"], `${NOTE} The thin top of the spire is estimated at 1 m above the scan's highest point.`]);
}

{ // The town hall of Mézières, from 1933. One of its architects died in 1956, so it stays a simple shape: walls, roofs and towers without its carvings, windows or clock. u runs north, and the front looks west, toward larger v.
  const d = drawing([49.76017, 4.71948], [823966, 6963708], -90), stone = { wall: "#c9bfa5", roof: SLATE }, plain = { ...stone, windows: "separate" };
  d.box(-24.3, 24.3, 0, 13.9, 16.5, plain); d.box(-20, 20, -2.2, 14.1, 16.8, plain); d.hip(-20, 20, -2.2, 14.1, 16.8, 29.2, 5, 5, { ...stone, base: 16.6 }, 6);
  d.hip(-24.4, -20, -0.1, 11, 17, 23.6, 0, 0, { ...stone, base: 16.4 }, 6); d.hip(20, 24.4, -0.1, 11, 17, 23.6, 0, 0, { ...stone, base: 16.4 }, 6);
  // The two corner towers. The scan has their walls and misses the slate of their spires.
  for (const m of [-21.85, 21.85]) { d.box(m - 2.55, m + 2.55, 9.75, 15, 24.6, stone); d.spire([[m - 2.55, 9.75], [m + 2.55, 9.75], [m + 2.55, 15], [m - 2.55, 15]], 24.6, 34.2, { ...stone, base: 24.5, wall: SLATE }); }
  d.add(d.circle(1.1, 9.2, 1.95, 8), 33.2, { ...stone, base: 22 }); d.spire(d.circle(1.1, 9.2, 1.95, 8), 33.2, 38, { base: 33.1, wall: SLATE, roof: SLATE });
  d.ridge(-8.2, 8.5, -4.8, 6, 16.5, 23.4, 0, 0, plain); d.ridge(-8.1, 8.5, -16, -4.8, 7, 12, 0, 0, { ...stone, roof: ZINC });
  done.push(["w91156849", "Hôtel de Ville de Mézières", d, 147.4, ["Charleville-Mézières (Ardennes) Hôtel de ville Mézières.jpg"], "Heights, roofs and outlines were measured in IGN's laser scan. A simple shape on purpose, because its architects may still hold rights. The scan has the walls of the two corner towers and misses their spires, so those heights are estimated from a photo, beside the belfry."]);
}

{ // The station. u runs toward the tracks, and the square is on the side of smaller u.
  const d = drawing([49.7683, 4.7247], [824323, 6964621], 18.5), stone = { wall: WHITE, roof: SLATE }, cap = { wall: "#e6dfce", roof: "#e6dfce" }, BLUE = "#3e6383", E = 47;
  const pavilion = (u0, v0, v1, eave, top) => { d.box(u0, E, v0, v1, eave, stone); d.box(u0 - 0.3, E, v0 - 0.3, v1 + 0.3, eave + 0.1, { ...cap, base: eave - 0.6 }); d.box(u0 - 0.12, E, v0 - 0.12, v1 + 0.12, 5.6, { ...cap, base: 5.2 }); d.mansard(u0, E, v0, v1, eave, top, 1.5, { ...stone, deck: ZINC }); };
  pavilion(19.8, -3, 9.4, 12.2, 17); pavilion(19.8, -79.6, -67.3, 12.2, 17); pavilion(31.6, -45.2, -25.6, 13, 18);
  d.ridge(33, E - 0.6, -43.8, -27, 18, 19.6, 5, 5, { base: 17.9, wall: ZINC, roof: ZINC });
  for (const [a, b] of [[-25.6, -3], [-67.3, -45.2]]) { d.box(31.6, E, a, b, 7.6, stone); d.ridge(31.6, E, a, b, 7.6, 10.4, 0, 0, stone, 41); d.box(31.35, 32, a, b, 7.8, { ...cap, base: 7.2 }); for (let i = 0; i < 6; i++) d.pane(["u", 31.6, -1], a + ((i + 0.5) * (b - a)) / 6, 2, 0.3, 4.2, { arch: true, color: BLUE }); }
  d.box(20.2, 33, -90.6, -79.6, 5.2, { ...stone, roof: ZINC, windows: "separate" }); d.box(33, E, -87.6, -79.6, 8.8, { ...stone, roof: ZINC, windows: "separate" });
  for (const [v0, v1] of [[-3, 9.4], [-79.6, -67.3]]) { const w = ["u", 19.8, -1]; for (const f of [0.2, 0.5, 0.8]) { const v = v0 + f * (v1 - v0); d.pane(w, v, 1.6, 0.4, 3.7, { arch: true }); d.pane(w, v, 1.5, 7, 10.2); d.box(20.2, 21.9, v - 0.8, v + 0.8, 15, { ...cap, base: 12.2, roof: SLATE }); d.pane(["u", 20.2, -1], v, 0.95, 12.9, 14.5); } for (const [v, f] of [[v0, -1], [v1, 1]]) for (let u = 22.4; u < 31; u += 3.4) { d.pane(["v", v, f], u, 1.4, 7, 10.2); d.pane(["v", v, f], u, 1.4, 0.8, 4); } }
  const w = ["u", 31.6, -1]; for (const v of [-42.6, -39, -35.4, -31.8, -28.2]) { d.pane(w, v, 2.3, 0.2, 4.1, { arch: true, color: BLUE }); d.pane(w, v, 1.5, 8, 11.2); if (v !== -35.4) { d.box(32, 33.8, v - 0.8, v + 0.8, 15.9, { ...cap, base: 13, roof: SLATE }); d.pane(["u", 32, -1], v, 0.95, 13.7, 15.3); } }
  d.box(31.5, 33.6, -37.2, -33.6, 17.2, { ...cap, base: 13, roof: SLATE }); d.box(31.5, 33, -36.5, -34.3, 18, { ...cap, base: 17 }); d.clock(["u", 31.5, -1], -35.4, 0.95, 15.3); d.box(28, 31.6, -43.8, -27, 5, { base: 4.7, wall: BLUE, roof: "#8fa3b0" });
  done.push(["w91144090", "Gare de Charleville-Mézières", d, 148, ["Gare de Charleville-Mézières IMG 2752.jpg", "Gare de Charleville Mezière.jpg"], `${NOTE} The name and the logo on the front are left out.`]);
}

// The builder credits the bare ground of the scan. The roofs come from its other half.
{ const own = join(PLACE, "place.json"), place = JSON.parse(readFileSync(own, "utf8")); if (!place.sources.some((q) => q.url === SCAN)) { place.sources.push({ name: "IGN, LiDAR HD", license: "Licence Ouverte 2.0", url: SCAN, used: "Shapes of roofs, and the landmarks" }); writeFileSync(own, `${JSON.stringify(place, null, 2)}\n`); } }
mkdirSync(OUT, { recursive: true });
const tidy = (o) => `${JSON.stringify(o, null, 1).replace(/\[\s+(-?[\d.]+),\s+(-?[\d.]+)\s+\]/g, "[$1, $2]")}\n`;
await Promise.all(done.map(async ([id, name, d, floor, photos, notes, top, low]) => {
  const all = d.parts.flatMap((p) => p.ring), miss = [];
  if (!top) { const r = Math.ceil(max(...all.flat().map(abs)) * 1.5); [top, low] = await Promise.all([scan("MNS", d.start, r), scan("MNT", d.start, r)]); }
  const sections = d.finish(floor, low);
  for (let a = min(...all.map((p) => p[0])); a < max(...all.map((p) => p[0])); a += 0.5) for (let b = min(...all.map((p) => p[1])); b < max(...all.map((p) => p[1])); b += 0.5) { const h = d.over([a, b]), seen = top(d.grid([a, b])) - floor; if (h > 2 && seen > 2) miss.push(abs(h - seen)); }
  miss.sort((a, b) => a - b);
  console.log(`${id} ${name}: ${sections.length} sections, up to ${max(...sections.map((q) => q.top)).toFixed(1)} m, usually ${miss[miss.length >> 1].toFixed(2)} m from the scan, ${(miss.reduce((t, m) => t + m, 0) / miss.length).toFixed(2)} m on average`);
  writeFileSync(join(OUT, `${id}.json`), tidy({ id, name, by: BY, shapeSources: [SCAN, ...photos.map(photo)], notes, sections }));
}));
