// Draws eight landmarks of Longwy as sections, from IGN's laser scan (LiDAR HD) and openly licensed photos.
//   node site/scripts/art/longwy.mjs
// Each building has a frame: a spot in France's own grid, and the direction of its long wall. `u` runs along that direction and `v` to its right, in meters, and heights count from `floor`, in meters above the sea.
// Every length below was read from the scan's cuts through the roofs. The script prints how far each finished shape is from the scan.
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { tmpdir } from "node:os";
import { fileURLToPath } from "node:url";
import { lambert93 } from "../../../packages/opencities/src/builder/france.mjs";
import { addLandmark } from "../../../packages/opencities/src/builder/landmark.mjs";
import { glb, shape } from "./tools.mjs";

const PLACE = join(dirname(fileURLToPath(import.meta.url)), "../../../places/fr/longwy"), OUT = join(PLACE, "buildings"), BY = "HackTechDev", { PI, cos, sin, atan2, hypot, min, max, round, sqrt } = Math;
const SCAN = "https://www.data.gouv.fr/datasets/mns-lidar-hd", ORTHO = "https://geoservices.ign.fr/bdortho", photo = (name) => `https://commons.wikimedia.org/wiki/File:${encodeURIComponent(name.replaceAll(" ", "_"))}`;
const OCHER = "#cdb685", PALE = "#d9c9a2", DARK = "#3f4247", SLATE = "#5d6269", ZINC = "#8b9096", TILE = "#b36a4b", WHITE = "#e3e0d8", GRASS = "#6f8050";

async function scan(model, [x, y], r) {
  const n = r * 4, b = Buffer.from(await (await fetch(`https://data.geopf.fr/wms-r?${new URLSearchParams({ SERVICE: "WMS", VERSION: "1.3.0", REQUEST: "GetMap", LAYERS: `IGNF_LIDAR-HD_${model}_ELEVATION.ELEVATIONGRIDCOVERAGE.LAMB93`, STYLES: "", CRS: "EPSG:2154", BBOX: [x - r, y - r, x + r, y + r].join(), WIDTH: n, HEIGHT: n, FORMAT: "image/x-bil;bits=32" })}`)).arrayBuffer());
  if (b.length !== n * n * 4) throw new Error("The heights came back in another form.");
  return ([e, s]) => { const i = Math.floor((e - x + r) * 2), j = Math.floor((y + r - s) * 2); return i < 0 || j < 0 || i >= n || j >= n ? NaN : b.readFloatLE((j * n + i) * 4); };
}
const inside = ([x, y], ring) => { let yes = false; for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) { const [a, b] = ring[i], [c, d] = ring[j]; if (b > y !== d > y && x < ((c - a) * (y - b)) / (d - b) + a) yes = !yes; } return yes; };

/** A building being drawn. `spot` is [latitude, longitude], `from` how many meters east and south of it the frame starts, and `turn` its direction in degrees, clockwise from east on the survey's grid. */
function drawing(spot, from, turn) {
  const o = lambert93(...spot), a = (turn * PI) / 180, c = cos(a), s = sin(a), parts = [], start = [o[0] + from[0], o[1] - from[1]];
  const grid = ([u, v]) => [start[0] + u * c - v * s, start[1] - u * s - v * c], STEP = 1e-4, at = lambert93(...spot), n = lambert93(spot[0] + STEP, spot[1]), e = lambert93(spot[0], spot[1] + STEP);
  const nx = [(n[0] - at[0]) / STEP, (n[1] - at[1]) / STEP], ex = [(e[0] - at[0]) / STEP, (e[1] - at[1]) / STEP], det = ex[0] * nx[1] - ex[1] * nx[0], lean = (atan2(...nx) * 180) / PI;
  const earth = ([x, y]) => { const p = x - at[0], q = y - at[1]; return [+(spot[0] + (ex[0] * q - ex[1] * p) / det).toFixed(7), +(spot[1] + (p * nx[1] - q * nx[0]) / det).toFixed(7)]; };
  const d = {
    parts, grid, earth, spot: o, home: spot,
    add(ring, top, { base = 0, wall = OCHER, roof = SLATE, windows = "none" } = {}) { parts.push({ ring, base, top, wall, roof, windows }); },
    box(u0, u1, v0, v1, top, how) { d.add([[u0, v0], [u1, v0], [u1, v1], [u0, v1]], top, how); },
    /** One even slope: it falls toward `down`, from `top` at its highest corner to `eave` at its lowest. */
    slope(ring, down, eave, top, how) { d.add(ring, top, how); Object.assign(parts.at(-1), { eave, down }); },
    /** A roof with its ridge along u. `r0` and `r1` are how far the ridge stays from either end: 0 makes a gable. `sides` gives windows for [before, after, start, end]. */
    hip(u0, u1, v0, v1, eave, top, r0, r1, how = {}, sides = [], mid = (v0 + v1) / 2) {
      const w = (i) => ({ ...how, windows: sides[i] ?? how.windows });
      d.slope([[u0, v0], [u1, v0], [u1 - r1, mid], [u0 + r0, mid]], [0, -1], eave, top, w(0)); d.slope([[u0 + r0, mid], [u1 - r1, mid], [u1, v1], [u0, v1]], [0, 1], eave, top, w(1));
      if (r0) d.slope([[u0, v0], [u0 + r0, mid], [u0, v1]], [-1, 0], eave, top, w(2));
      if (r1) d.slope([[u1, v0], [u1, v1], [u1 - r1, mid]], [1, 0], eave, top, w(3));
    },
    /** The same with its ridge along v, from `v0` to `v1`. */
    gable(u0, u1, v0, v1, eave, top, how) { const m = (u0 + u1) / 2; d.slope([[u0, v0], [m, v0], [m, v1], [u0, v1]], [-1, 0], eave, top, how); d.slope([[m, v0], [u1, v0], [u1, v1], [m, v1]], [1, 0], eave, top, how); },
    /** The steep lower half of a mansard, with a flat top. */
    mansard(u0, u1, v0, v1, z0, z1, run, how) {
      const h = { ...how, base: z0 - 0.2, wall: how.roof, windows: "none" }, [a0, a1, b0, b1] = [u0 + run, u1 - run, v0 + run, v1 - run];
      d.slope([[u0, v0], [u1, v0], [a1, b0], [a0, b0]], [0, -1], z0, z1, h); d.slope([[a0, b1], [a1, b1], [u1, v1], [u0, v1]], [0, 1], z0, z1, h); d.slope([[u0, v0], [a0, b0], [a0, b1], [u0, v1]], [-1, 0], z0, z1, h); d.slope([[a1, b0], [u1, v0], [u1, v1], [a1, b1]], [1, 0], z0, z1, h);
      d.box(a0, a1, b0, b1, z1, { ...h, roof: how.deck ?? how.roof });
    },
    circle: (u, v, r, sides = 24, from = 0, till = 360) => Array.from({ length: sides + (till - from < 360 ? 1 : 0) }, (_, i) => { const q = ((from + ((till - from) * i) / sides) * PI) / 180; return [u + r * cos(q), v + r * sin(q)]; }),
    /** Something flat on a wall: a window, a door or a stone. `side` is the wall, such as ["v", -8.3, -1] for the one at v = -8.3 that looks toward smaller v. An arch adds two narrower steps. */
    pane([axis, where, out], mid, w, z0, z1, { color = DARK, arch = false, thick = 0.1 } = {}) {
      const put = (half, a, b) => { const [p, q] = [where - out * 0.3, where + out * thick].sort((x, y) => x - y), how = { base: a, wall: color, roof: color }; axis === "v" ? d.box(mid - half, mid + half, p, q, b, how) : d.box(p, q, mid - half, mid + half, b, how); };
      put(w / 2, z0, z1);
      if (arch) { put(w * 0.42, z1, z1 + w * 0.22); put(w * 0.27, z1 + w * 0.22, z1 + w * 0.4); }
    },
  };
  d.finish = (floor, ground) => {
    // The viewer counts from the average ground under all corners.
    const spots = parts.flatMap((p) => p.ring.map((q) => ground(grid(q)))), zero = spots.reduce((t, h) => t + h, 0) / spots.length, up = (h) => round((h + floor - zero) * 100) / 100;
    return parts.map((p) => {
      const lowest = p.base > 0 ? { base: max(0, up(p.base)) } : {}, one = { outline: p.ring.map((q) => earth(grid(q))), ...lowest, top: up(p.top), wall: p.wall, roofColor: p.roof, windows: p.windows };
      if (p.down) { const [x0, y0] = grid([0, 0]), [x1, y1] = grid(p.down); Object.assign(one, { roof: "slope", roofHeight: round((p.top - p.eave) * 100) / 100, slopeToward: round((atan2(x1 - x0, y1 - y0) * 180) / PI - lean + 720) % 360 }); }
      if (p.cone) Object.assign(one, { roof: "pointed", roofHeight: round(p.cone * 100) / 100 });
      return one;
    });
  };
  /** The highest point of the drawing over a spot, above its floor. */
  d.over = (p) => parts.reduce((h, q) => { if (!inside(p, q.ring)) return h; if (q.cone) return h; if (!q.down) return max(h, q.top); const far = (r) => r[0] * q.down[0] + r[1] * q.down[1], all = q.ring.map(far), [a, b] = [min(...all), max(...all)]; return max(h, q.top - ((q.top - q.eave) * (far(p) - a)) / (b - a)); }, 0);
  return d;
}

const NOTE = "Heights, roofs and outlines were measured in IGN's laser scan. Windows, doors and wall colors are estimated from photos.";
const done = [];
let gate;

{ // Église Saint-Dagobert, on Place Darche. The frame starts in its tower.
  const d = drawing([49.52405, 5.76205], [19.9, -1.9], 3), stone = { wall: OCHER, roof: SLATE }, front = ["u", 4.1, 1];
  d.slope([[-36, 0], [3, 0], [3, -8.3], [-32, -8.3]], [0, -1], 10.8, 21.9, stone); d.slope([[-36, 0], [-32, 8.4], [3, 8.4], [3, 0]], [0, 1], 10.9, 21.9, stone);
  d.slope([[-43.2, -4.2], [-36, 0], [-43.2, 4.2]], [-1, 0], 10.4, 21.4, stone);
  for (const k of [-1, 1]) { const l = hypot(11.2, 4.1); d.slope([[-32, k * 8.3], [-43.2, k * 4.2], [-36, 0]], [-4.1 / l, (k * 11.2) / l], 10.4, 21.6, stone); }
  d.gable(-31.2, -22.8, -12.8, -4, 10.6, 14.9, stone); d.gable(-31.2, -22.8, 4, 12.8, 10.6, 15.1, stone);
  d.box(-42.5, -31.2, -12.6, -5, 3.3, stone); d.box(-42.5, -31.2, 5, 12.6, 3.3, stone);
  // The front, with its shoulders, the curves up to the tower and the pediment.
  d.box(-3.9, 4.1, -8.3, 8.3, 16.3, { ...stone, roof: ZINC }); d.box(-2.8, 0.4, -11.8, -8, 9.8, stone); d.box(-3.8, -0.6, 8, 12, 9.4, stone);
  for (const k of [-1, 1]) [[3.4, 4, 23], [4, 4.6, 21.2], [4.6, 5.3, 19.7], [5.3, 6.1, 18.5], [6.1, 7.2, 17.6]].forEach(([a, b, z]) => d.box(2.6, 4.1, min(k * a, k * b), max(k * a, k * b), z, { ...stone, roof: PALE }));
  d.box(-3.6, 3.6, -3.5, 3.5, 32.6, { wall: OCHER, roof: ZINC }); d.box(-3.9, 3.9, -3.8, 3.8, 24.4, { base: 23.8, wall: PALE, roof: PALE }); d.box(-3.95, 3.95, -3.85, 3.85, 32.9, { base: 32.2, wall: PALE, roof: PALE });
  for (const k of [-1, 1]) { d.box(-3.8, 3.8, min(k * 3.4, k * 3.8), max(k * 3.4, k * 3.8), 33.8, { base: 32.9, wall: PALE, roof: PALE }); d.box(min(k * 3.4, k * 3.8), max(k * 3.4, k * 3.8), -3.8, 3.8, 33.8, { base: 32.9, wall: PALE, roof: PALE }); }
  d.hip(4, 4.7, -5.9, 5.9, 10.3, 10.31, 0, 0, { ...stone, roof: PALE }); 
  d.slope([[4, -6.2], [4.8, -6.2], [4.8, 0], [4, 0]], [0, -1], 10.4, 13.3, { base: 10.2, wall: PALE, roof: PALE }); d.slope([[4, 0], [4.8, 0], [4.8, 6.2], [4, 6.2]], [0, 1], 10.4, 13.3, { base: 10.2, wall: PALE, roof: PALE });
  const near = ["u", 4.7, 1];
  d.pane(near, 0, 2.2, 0, 3.3, { arch: true, color: "#5b4433" }); for (const v of [-3.6, 3.6]) d.pane(near, v, 1.1, 3.6, 5.6, { arch: true, color: "#a8935f" }); for (const v of [-5.4, -2.1, 2.1, 5.4]) d.pane(near, v, 0.7, 0.4, 8.6, { color: PALE, thick: 0.15 });
  for (const v of [-5, 5]) d.pane(near, v * 0.86, 1, 0, 1.6);
  d.pane(front, 0, 1.7, 17.2, 21.8, { arch: true });
  for (const wall of [["u", 3.6, 1], ["u", -3.6, -1], ["v", 3.5, 1], ["v", -3.5, -1]]) {
    d.pane(wall, 0, 1.5, 25.2, 27.7, { arch: true });
    // The clock is a stack of slices, because sections have upright walls.
    for (let i = -3; i <= 3; i++) d.pane(wall, 0, 2 * sqrt(max(0, 0.92 ** 2 - (i * 0.25) ** 2)), 30 + i * 0.25 - 0.125, 30 + i * 0.25 + 0.125, { color: "#eef0f0", thick: 0.12 });
    d.pane(wall, 0, 0.1, 30, 30.7, { thick: 0.17 }); d.pane(wall, 0.2, 0.45, 29.95, 30.06, { thick: 0.17 });
  }
  for (const u of [-19, -14, -9]) for (const k of [-1, 1]) d.pane(["v", k * 8.35, k], u, 1.5, 4, 8, { arch: true });
  for (const u of [-20.8, -16.5, -11.5, -6.5]) for (const k of [-1, 1]) d.box(u - 0.5, u + 0.5, min(k * 8, k * 9.6), max(k * 8, k * 9.6), 7.5, { ...stone, roof: PALE });
  for (const k of [-1, 1]) d.pane(["v", k * 12.8, k], -27, 1.7, 4, 8.3, { arch: true });
  done.push(["w81536030", "Église Saint-Dagobert", d, 381.6, 40, ["Eglise Saint-Dagobert de Longwy 02.jpg", "Eglise Saint Dagobert.jpg"], `${NOTE} The flag on the tower is left out.`]);
}

{ // The old town hall on Place Darche. u runs south and the front looks toward smaller v.
  const d = drawing([49.52434, 5.7623], [0.45, -0.2], 93), stone = { wall: "#bf9f68", roof: SLATE }, front = ["v", -8.3, -1];
  d.hip(-13.3, 14.3, -8.3, 8.3, 12.8, 18.9, 4, 4, stone, ["none", "separate", "separate", "separate"]);
  d.box(-13.6, 14.6, -8.6, 8.6, 12.9, { base: 12.3, ...stone, wall: PALE }); d.box(-13.45, 14.45, -8.45, 8.45, 5.5, { base: 5.1, ...stone, wall: PALE });
  d.gable(-5.4, 6.4, -8.9, -2.5, 12.7, 15.7, stone);
  for (const u of [-5.8, 6.8]) d.box(u - 0.55, u + 0.55, -3.7, -0.4, 20.6, stone);
  for (const u of [-9.8, 10.8]) { d.gable(u - 0.9, u + 0.9, -7.9, -4, 14.5, 15.1, { ...stone, wall: PALE }); d.pane(["v", -7.9, -1], u, 0.9, 13, 14.2); }
  for (const u of [-10.6, -7.4, 8.4, 11.6]) { d.pane(front, u, 1.5, 6, 9.8); d.pane(front, u, 1.5, 0.8, 3.3, { arch: true, color: "#6d7f96" }); }
  for (const u of [-3.4, 0.5, 4.4]) { d.pane(front, u, 1.9, 6, 9.6, { arch: true }); d.pane(front, u, 2.1, 0.2, 3.6, { arch: true }); }
  done.push(["w81536024", "Ancien hôtel de ville", d, 383.4, 26, ["Ancienne Mairie Longwy.jpg", "Mairie de Longwy 01.jpg"], `${NOTE} The flags and the carving in the pediment are left out.`]);
}

{ // The museum, in the garrison's old bakery, with its buttresses.
  const d = drawing([49.52256, 5.76337], [0, 0], 3), stone = { wall: OCHER, roof: SLATE, windows: "separate" }, plain = { wall: OCHER, roof: PALE };
  d.hip(-16.2, 16.2, -8.4, 8.6, 11, 17.7, 7.5, 7.5, stone);
  for (const u of [-9, -1.4, 6.3]) for (const k of [-1, 1]) { d.gable(u - 0.8, u + 0.8, min(k * 7.4, k * 4.6), max(k * 7.4, k * 4.6), 13, 13.7, { wall: PALE, roof: SLATE }); d.pane(["v", k * 7.4, k], u, 0.9, 11.6, 12.8); }
  for (const u of [-10.3, -5.9, 6.3]) d.box(u - 0.5, u + 0.5, -9.8, -8, 7.8, plain);
  for (const u of [-10.5, -6, 1.8, 6.2, 9.9]) d.box(u - 0.5, u + 0.5, 8, 9.9, 7.8, plain);
  for (const v of [-4, 3]) for (const k of [-1, 1]) d.box(min(k * 16, k * 17), max(k * 16, k * 17), v - 0.5, v + 0.5, 7.8, plain);
  for (const a of [-1, 1]) for (const b of [-1, 1]) { const [u, v] = [a * 16, b * 8.3]; d.add([[u - a * 0.9, v + b * 0.2], [u + a * 0.6, v + b * 1.6], [u + a * 1.4, v + b * 0.8], [u + a * 0.1, v - b * 0.9]], 7.8, plain); }
  d.box(-16.35, 16.35, -8.55, 8.75, 6.1, { ...plain, base: 5.7, wall: PALE });
  done.push(["w81536134", "Musée des émaux et faïences", d, 375.7, 48, ["Musée des émaux et faïences de Longwy en lumière.jpg"], NOTE]);
}

{ // The siege well, a round house over the fortress's well.
  const d = drawing([49.52375, 5.7629], [33.2, -37.3], 0), stone = { wall: OCHER, roof: SLATE };
  d.add(d.circle(0.1, 0, 5.9, 32), 4.9, stone); d.add(d.circle(0.1, 0, 6.05, 32), 0.7, { wall: "#a8925f", roof: PALE }); d.add(d.circle(0.1, 0, 6.1, 32), 5, { ...stone, base: 4.5, wall: PALE });
  d.add(d.circle(0.1, 0, 6.35, 32), 10.2, { ...stone, base: 4.95 }); d.parts.at(-1).cone = 5.2;
  d.add(d.circle(0.1, 0, 0.13, 6), 12.3, { base: 9.9, wall: DARK, roof: DARK });
  for (let i = 0; i < 8; i++) { const a = (i * PI) / 4, w = i % 2 ? "#a8925f" : "#7a4a3a", t = [-sin(a), cos(a)], q = (r, s) => [0.1 + r * cos(a) + s * t[0], r * sin(a) + s * t[1]]; d.add([q(5.6, -0.7), q(5.98, -0.7), q(5.98, 0.7), q(5.6, 0.7)], 3.4, { base: 1.6, wall: w, roof: w }); }
  done.push(["w295677947", "Puits de siège", d, 381.4, 70, ["Puits Longwy.jpg", "Puits de Siège, Longwy.jpg"], NOTE]);
}

{ // Porte de France: the gate in the rampart, its vault under the earth, and the two guardhouses. v runs south, out of the town.
  const d = drawing([49.52232, 5.76295], [-1.2, 15], 2.4), Z = 374.6, h = (sea) => sea - Z, stone = { wall: PALE, roof: SLATE }, cap = { wall: PALE, roof: PALE }, W = 1.7;
  const arch = (v0, v1, half, top, how) => { d.box(-half, -W, v0, v1, top, how); d.box(W, half, v0, v1, top, how); d.box(-W, W, v0, v1, top, { ...how, base: 4.5 }); for (const k of [-1, 1]) { d.box(min(k * W, k * 1.3), max(k * W, k * 1.3), v0, v1, 4.6, { ...how, base: 3 }); d.box(min(k * 1.3, k * 0.75), max(k * 1.3, k * 0.75), v0, v1, 4.6, { ...how, base: 4 }); } };
  arch(-18.4, -9, 4.4, h(380.5), { wall: OCHER, roof: GRASS });
  arch(-9, -1.4, 3.5, h(383.6), stone); d.gable(-3.6, 3.6, -9.1, -1, h(383.7), h(386.6), { ...stone, base: h(383.4) });
  arch(-1.6, 1, 3.7, h(384.9), { ...cap }); d.hip(-3.8, 3.8, -2, 1.2, h(385), h(386.7), 0, 0, { ...stone, base: h(384.7) });
  for (const k of [-1, 1]) {
    const p = (a, b, v0, v1, z, how) => d.box(min(k * a, k * b), max(k * a, k * b), v0, v1, z, how);
    p(3.6, 7.3, -1.8, 1.9, h(385.2), cap); p(3.4, 7.6, -2, 2.2, h(385.9), { ...cap, base: h(385.2) }); p(3.5, 7.4, -1.8, 2.05, h(375.6), cap);
    p(4.4, 6.5, 1.6, 2.05, h(383.4), { ...cap, base: h(377), wall: "#c5b287" });
    p(4.7, 6.2, -0.7, 0.8, h(386.7), { ...cap, base: h(385.9) }); p(4.9, 6, -0.4, 0.5, h(388), { ...cap, base: h(386.7), wall: "#a99b7c" }); 
  }
  // The deeper frame over the arch, with its carved shield left plain.
  d.box(-2.9, 2.9, 0.8, 1.25, h(383.9), { ...cap, base: h(383.4) }); d.box(-1.5, 1.5, 0.8, 1.15, h(382.6), { ...cap, base: h(380.6), wall: "#c5b287" });
  for (const [u, v] of [[-10.3, -23.5], [12.2, -22.6]]) {
    const s = { wall: OCHER, roof: SLATE, windows: "separate" }, f = h(376) ;
    // A steep roof that ends in an upright dormer toward the street, and slopes away on the other sides.
    d.slope([[u - 5.4, v - 5.4], [u, v - 4.4], [u, v], [u - 5.4, v + 5.5]], [-1, 0], f + 5.4, f + 14.3, s); d.slope([[u, v - 4.4], [u + 5.4, v - 5.4], [u + 5.4, v + 5.5], [u, v]], [1, 0], f + 5.4, f + 14.3, s);
    d.slope([[u, v], [u + 5.4, v + 5.5], [u - 5.4, v + 5.5]], [0, 1], f + 5.4, f + 14.3, s); d.slope([[u - 5.4, v - 5.4], [u + 5.4, v - 5.4], [u, v - 4.4]], [0, -1], f + 5.4, f + 14.3, s);
    d.box(u - 1.2, u + 1.2, v - 5.5, v - 4, f + 8.6, { wall: PALE, roof: SLATE }); d.pane(["v", v - 5.5, -1], u, 1.2, f + 6.2, f + 8);
  }
  gate = d;
}

{ // The town hall in the lower town, around a court that opens onto the square, toward larger v. Nobody found who designed it, so it may still be protected by copyright and stays a simple shape: the wings at their measured heights under plain flat roofs.
  const d = drawing([49.51448, 5.76857], [-8.1, 1.25], 62), plain = { wall: WHITE, roof: ZINC, windows: "separate" };
  d.box(-19.5, 10, -19.4, -7, 9.6, plain); d.box(-10, 10, -7, 3.2, 15.5, plain); d.box(-20.6, -9.6, -8, 12.5, 15.9, plain); d.box(9.6, 20.6, -31, 12.5, 16.1, plain);
  done.push(["w81539677", "Hôtel de Ville", d, 256.1, 40, ["Longwy (Meurthe-et-M.) Hôtel de Ville.JPG"], "A simple shape on purpose, because its architect isn't known and the design may be protected. The outline of the wings and their heights were measured in IGN's laser scan, and the wall color is estimated from a photo."]);
}

{ // The station. u runs north along the tracks, and the square is on the side of larger v.
  const d = drawing([49.5131, 5.7692], [22.97, 8.75], -76), plaster = { wall: WHITE, roof: "#66707b", windows: "separate" }, buff = { wall: "#d8bd84", roof: "#d8bd84" };
  d.hip(-59, -12.3, -7.6, 2.4, 5.4, 8.5, 5, 0, { ...plaster, roof: "#6b625e" }, [], -2.8); d.hip(13, 59.4, -7.6, 1.6, 5.2, 8.5, 0, 5, { ...plaster, roof: "#6b625e" }, [], -3);
  d.box(-27.5, -12.3, 2.4, 8.4, 4.5, { wall: WHITE, roof: ZINC, windows: "bands" });
  d.box(-12.3, 13, -7.4, 5.5, 9.3, plaster); d.box(-12.6, 13.3, -7.7, 5.8, 9.4, { ...buff, base: 8.9 }); d.box(-12.45, 13.15, -7.55, 5.65, 4.9, { ...buff, base: 4.5 });
  d.mansard(-12.3, 13, -7.4, 5.5, 9.3, 12.3, 0.9, plaster); d.hip(-11.4, 12.1, -6.5, 4.6, 12.3, 14.3, 5, 5, { ...plaster, base: 12.2, windows: "none" });
  for (const u of [-12.3, 13]) for (const v of [-7.4, 5.5]) d.box(u - 0.35 - (u < 0 ? 0.05 : -0.05) * 2, u + 0.35 - (u < 0 ? 0.05 : -0.05) * 2, v - 0.4, v + 0.4, 9, buff);
  for (const u of [-10, -6.7, -3.3, 3.9, 7.3, 10.6]) { d.box(u - 0.75, u + 0.75, 3.6, 5.3, 11.9, { ...buff, base: 9.4, roof: "#66707b" }); d.pane(["v", 5.3, 1], u, 0.95, 9.9, 11.5); }
  d.box(-0.9, 1.5, 3.4, 5.5, 12.6, { ...buff, base: 9.4 }); for (let i = -3; i <= 3; i++) d.pane(["v", 5.5, 1], 0.3, 2 * sqrt(max(0, 0.72 ** 2 - (i * 0.2) ** 2)), 11.2 + i * 0.2 - 0.1, 11.2 + i * 0.2 + 0.1, { color: "#dfe3e4" });
  done.push(["w709154233", "Gare de Longwy", d, 254.7, 74, ["Gare de Longwy Mai 2024.jpg", "Bahnhof Longwy.jpg"], `${NOTE} The name and the logo on the front are left out.`]);
}

{ // The Romanesque priory church of Saint-Martin, on its hill. u runs toward the choir.
  const d = drawing([49.54075, 5.78081], [-2.6, 0], -17.5), stone = { wall: PALE, roof: TILE }, slab = { wall: PALE, roof: "#a89c86" };
  d.hip(-11.4, 10.8, -7.1, 6.9, 6.8, 11.6, 0, 0, stone, [], -0.3);
  d.box(4, 8.4, -7.4, -3, 15.2, stone); d.gable(3.9, 8.5, -7.5, -2.9, 15.3, 16.2, { ...stone, base: 15 });
  const apse = (u, v, r, eave, top) => { d.add(d.circle(u, v, r, 14, -90, 90), eave, slab); d.add(d.circle(u, v, r + 0.15, 14, -90, 90), top, { ...slab, base: eave - 0.1 }); d.parts.at(-1).cone = top - eave; };
  apse(10.7, -0.4, 3.5, 5.6, 7.9); apse(10.7, 4.4, 2, 4.6, 6); d.box(10.7, 16.6, -3.1, 1.7, 4.6, slab); apse(16.6, -0.7, 2.4, 4.6, 5.6);
  for (const u of [-8.6, -4.4, -0.2, 4, 8.2]) for (const [v, k] of [[-7.1, -1], [6.9, 1]]) { if (!(k < 0 && u > 3)) d.pane([ "v", v, k], u, 0.8, 3.6, 5, { arch: true }); d.box(u - 2.4, u - 1.7, min(v, v + k * 0.4), max(v, v + k * 0.4), 6.2, stone); }
  d.pane(["u", -11.4, -1], -0.3, 1.6, 0, 2.4, { arch: true, color: "#5b4433" }); for (const v of [-0.3]) d.pane(["u", -11.4, -1], v, 0.9, 5.4, 7, { arch: true });
  for (const wall of [["v", -7.4, -1], ["v", -3, 1]]) d.pane(wall, 6.2, 0.9, 12.7, 13.8, { arch: true }); for (const wall of [["u", 8.4, 1], ["u", 4, -1]]) d.pane(wall, -5.2, 0.9, 12.7, 13.8, { arch: true });
  done.push(["w240763891", "Église du prieuré Saint-Martin", d, 337.3, 32, ["Eglise romane de Mont saint Martin.jpg", "Mtstmartin0001.jpg"], NOTE]);
}

/** The drawing as a 3D model, with its middle at `mid` in the frame. The map has only one of the gate's three buildings, so sections can't draw it. */
function modelOf(d, mid) {
  const s = shape(), o = d.grid(mid), kind = { [OCHER]: "ashlar", [PALE]: "ashlar", [SLATE]: "slate", [GRASS]: "lawn", [DARK]: "glass" }, m = (color) => `${kind[color] ?? "stone"} ${color}`;
  const lat = lambert93(d.home[0] + 1e-4, d.home[1]), here = lambert93(...d.home), lean = atan2(lat[0] - here[0], lat[1] - here[1]);
  const put = ([u, v], y) => { const [x, z] = d.grid([u, v]).map((q, i) => q - o[i]); return [x * cos(lean) - z * sin(lean), y, -(x * sin(lean) + z * cos(lean))]; };
  for (const p of d.parts) {
    const far = (r) => r[0] * p.down[0] + r[1] * p.down[1], all = p.down && p.ring.map(far), top = (r) => (p.down ? p.top - ((p.top - p.eave) * (far(r) - min(...all))) / (max(...all) - min(...all)) : p.top);
    // Corners run clockwise in the frame when their area is positive there, because v points to the right of u.
    const area = p.ring.reduce((t, [x, y], i) => { const [a, b] = p.ring[(i + 1) % p.ring.length]; return t + x * b - a * y; }, 0), ring = area > 0 ? [...p.ring].reverse() : p.ring;
    ring.forEach((a, i) => { const b = ring[(i + 1) % ring.length]; s.quad(m(p.wall), put(a, p.base), put(b, p.base), put(b, top(b)), put(a, top(a))); });
    for (let i = 1; i + 1 < ring.length; i++) { s.tri(m(p.roof), put(ring[0], top(ring[0])), put(ring[i], top(ring[i])), put(ring[i + 1], top(ring[i + 1]))); if (p.base > 0) s.tri(m(p.wall), put(ring[0], p.base), put(ring[i + 1], p.base), put(ring[i], p.base)); }
  }
  return glb(s);
}

{
  const file = join(tmpdir(), "longwy-porte-de-france.glb"), at = (u, v) => gate.earth(gate.grid([u, v]));
  writeFileSync(file, modelOf(gate, [0, -8]));
  await addLandmark(PLACE, file, { building: "r7744951", id: "porte-de-france", name: "Porte de France", by: BY, at: at(0, -8), source: SCAN, license: "ODbL-1.0", credit: "IGN, LiDAR HD",
    gates: [{ width: 3.2, height: 4, ends: [at(0, 3.2), at(0, -19.6)] }],
    notes: `${NOTE} The carved trophies and the shield are plain blocks. The vault under the rampart is estimated, because the scan sees only the earth over it. The map has only the western guardhouse, so the gate and the other guardhouse stand where the scan shows them.` }, console.log);
  // The command credits the drawing's own license. The scan's is another one.
  const own = join(PLACE, "place.json"), place = JSON.parse(readFileSync(own, "utf8"));
  for (const q of place.sources) if (q.url === SCAN) Object.assign(q, { license: "Licence Ouverte 2.0", used: "Roofs and shapes of the landmarks" });
  writeFileSync(own, `${JSON.stringify(place, null, 2)}\n`);
}

mkdirSync(OUT, { recursive: true });
await Promise.all(done.map(async ([id, name, d, floor, reach, photos, notes]) => {
  const [top, bare] = await Promise.all([scan("MNS", d.spot, reach), scan("MNT", d.spot, reach)]), sections = d.finish(floor, bare);
  const all = d.parts.flatMap((p) => p.ring), miss = [];
  for (let a = min(...all.map((p) => p[0])); a < max(...all.map((p) => p[0])); a += 0.5) for (let b = min(...all.map((p) => p[1])); b < max(...all.map((p) => p[1])); b += 0.5) { const h = d.over([a, b]), seen = top(d.grid([a, b])) - floor; if (h > 2 && seen > 2) miss.push(Math.abs(h - seen)); }
  miss.sort((a, b) => a - b);
  console.log(`${id} ${name}: ${sections.length} sections, up to ${max(...sections.map((q) => q.top)).toFixed(1)} m, usually ${miss[miss.length >> 1].toFixed(2)} m from the scan, ${(miss.reduce((t, m) => t + m, 0) / miss.length).toFixed(2)} m on average`);
  writeFileSync(join(OUT, `${id}.json`), `${JSON.stringify({ id, name, by: BY, shapeSources: [SCAN, ORTHO, ...photos.map(photo)], notes, sections }, null, 1).replace(/\[\s+(-?[\d.]+),\s+(-?[\d.]+)\s+\]/g, "[$1, $2]")}\n`);
}));
