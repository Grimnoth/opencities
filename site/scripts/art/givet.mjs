// Draws four landmarks of Givet as sections, from IGN's laser scan (LiDAR HD) and openly licensed photos.
//   node site/scripts/art/givet.mjs
// Each has a frame: a spot in France's own grid and the direction of its long wall. `u` runs along it and `v` to its left, in meters. Heights count from the ground at the spot.
// The lengths were read from the scan. The script prints how far each finished roof is from it.
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { lambert93 } from "../../../packages/opencities/src/builder/france.mjs";
import { inside } from "../../../packages/opencities/src/builder/geo.mjs";
import { getBytes } from "../../../packages/opencities/src/builder/net.mjs";

const OUT = join(import.meta.dirname, "../../../places/fr/givet/buildings"), { PI, cos, sin, atan2, min, max, abs, round } = Math;
const SCAN = "https://www.data.gouv.fr/datasets/mns-lidar-hd", CHECKED = "2026-12-31", photo = (name) => `https://commons.wikimedia.org/wiki/File:${encodeURIComponent(name.replaceAll(" ", "_"))}`;
const STONE = "#b3afa5", PALE = "#c3beb2", BRICK = "#99634f", SLATE = "#5d6067", DARK = "#383a3f", WOOD = "#5a4636", DIAL = "#eceae4";

async function scan(model, [x, y], r) {
  const n = r * 4, b = await getBytes(`https://data.geopf.fr/wms-r?${new URLSearchParams({ SERVICE: "WMS", VERSION: "1.3.0", REQUEST: "GetMap", LAYERS: `IGNF_LIDAR-HD_${model}_ELEVATION.ELEVATIONGRIDCOVERAGE.LAMB93`, STYLES: "", CRS: "EPSG:2154", BBOX: [x - r, y - r, x + r, y + r].join(), WIDTH: n, HEIGHT: n, FORMAT: "image/x-bil;bits=32" })}`);
  if (b.length !== n * n * 4) throw new Error("The heights came back in another form.");
  return ([e, s]) => { const i = Math.floor((e - x + r) * 2), j = Math.floor((y + r - s) * 2); return i < 0 || j < 0 || i >= n || j >= n ? NaN : b.readFloatLE((j * n + i) * 4); };
}

function drawing(near, spot, turn) {
  const a = (turn * PI) / 180, c = cos(a), s = sin(a), parts = [], grid = ([u, v]) => [spot[0] + u * c - v * s, spot[1] + u * s + v * c];
  // Back from the survey's grid to latitude and longitude, from a known spot nearby.
  const STEP = 1e-4, at = lambert93(...near), n = lambert93(near[0] + STEP, near[1]), e = lambert93(near[0], near[1] + STEP), nx = [(n[0] - at[0]) / STEP, (n[1] - at[1]) / STEP], ex = [(e[0] - at[0]) / STEP, (e[1] - at[1]) / STEP], det = ex[0] * nx[1] - ex[1] * nx[0], lean = (atan2(...nx) * 180) / PI;
  const earth = ([x, y]) => { const p = x - at[0], q = y - at[1]; return [+(near[0] + (ex[0] * q - ex[1] * p) / det).toFixed(7), +(near[1] + (p * nx[1] - q * nx[0]) / det).toFixed(7)]; };
  const d = {
    parts, grid,
    add(ring, top, { base = 0, wall = STONE, roof = SLATE, windows = "none", ...more } = {}) { parts.push({ ring, base, top, wall, roof, windows, ...more }); },
    box: (u0, u1, v0, v1, top, how) => d.add([[u0, v0], [u1, v0], [u1, v1], [u0, v1]], top, how),
    /** One even slope: it falls toward `down`, from `top` at its highest corner to `eave` at its lowest. */
    slope: (ring, down, eave, top, how) => d.add(ring, top, { ...how, eave, down }),
    /** A roof with its ridge along u, or along v. */
    along: (u0, u1, v0, v1, mid, eave, top, how) => { d.slope([[u0, v0], [u1, v0], [u1, mid], [u0, mid]], [0, -1], eave[0], top, how); d.slope([[u0, mid], [u1, mid], [u1, v1], [u0, v1]], [0, 1], eave[1], top, how); },
    across: (u0, u1, v0, v1, eave, top, how) => { const m = (u0 + u1) / 2; d.slope([[u0, v0], [m, v0], [m, v1], [u0, v1]], [-1, 0], eave, top, how); d.slope([[m, v0], [u1, v0], [u1, v1], [m, v1]], [1, 0], eave, top, how); },
    circle: (u, v, r, n = 24, from = 0) => Array.from({ length: n }, (_, i) => [u + r * cos(((from + (i * 360) / n) * PI) / 180), v + r * sin(((from + (i * 360) / n) * PI) / 180)]),
    cone: (ring, base, top, how) => d.add(ring, top, { wall: SLATE, ...how, base, cone: top - base }),
    /** Something flat on a wall that looks toward `face` degrees and stands `far` meters from (u, v). An arch adds two narrower steps. */
    pane(u, v, far, face, w, z0, z1, { color = DARK, arch = false } = {}) {
      const f = (face * PI) / 180, p = (k, o) => [u + (far + o) * cos(f) - k * sin(f), v + (far + o) * sin(f) + k * cos(f)], put = (h, a, b) => d.add([p(-h, -0.4), p(-h, 0.1), p(h, 0.1), p(h, -0.4)], b, { base: a, wall: color, roof: color });
      put(w / 2, z0, z1); if (arch) { put(w * 0.42, z1, z1 + w * 0.22); put(w * 0.27, z1 + w * 0.22, z1 + w * 0.4); }
    },
    clock(u, v, far, face, r, z) { for (let i = -3; i <= 3; i++) d.pane(u, v, far, face, 2 * Math.sqrt(r * r - (i * r * 0.27) ** 2), z + (i - 0.5) * r * 0.27, z + (i + 0.5) * r * 0.27, { color: DIAL }); },
  };
  d.sections = (floor, ground) => {
    // The viewer counts from the average ground under all corners.
    const spots = parts.flatMap((p) => p.ring.map((q) => ground(grid(q)))), zero = spots.reduce((t, h) => t + h, 0) / spots.length, up = (h) => round((h + floor - zero) * 100) / 100;
    return parts.map((p) => {
      const one = { outline: p.ring.map((q) => earth(grid(q))), ...(p.base > 0 ? { base: max(0, up(p.base)) } : {}), top: up(p.top), wall: p.wall, roofColor: p.roof, windows: p.windows };
      if (p.down) { const [x0, y0] = grid([0, 0]), [x1, y1] = grid(p.down); Object.assign(one, { roof: "slope", roofHeight: round((p.top - p.eave) * 100) / 100, slopeToward: round((atan2(x1 - x0, y1 - y0) * 180) / PI - lean + 720) % 360 }); }
      if (p.cone) Object.assign(one, { roof: "pointed", roofHeight: round((up(p.top) - max(0, up(p.base))) * 100 - 1) / 100 });
      return one;
    });
  };
  /** The highest slope or flat top over a spot, or 0. */
  d.over = (p) => parts.reduce((h, q) => { if (q.cone || !inside(p, q.ring)) return h; if (!q.down) return max(h, q.top); const far = (r) => r[0] * q.down[0] + r[1] * q.down[1], all = q.ring.map(far), lo = min(...all), hi = max(...all); return max(h, q.top - ((q.top - q.eave) * (far(p) - lo)) / (hi - lo)); }, 0);
  return d;
}

const NOTE = "Heights, roofs and outlines were measured in IGN's laser scan. Windows, doors and all colors are estimated from photos.";
async function finish(id, name, height, d, center, r, photos, notes = NOTE) {
  const [top, ground] = await Promise.all([scan("MNS", center, r), scan("MNT", center, r)]), floor = ground(center), miss = [];
  for (let u = -r; u < r; u += 0.5) for (let v = -r; v < r; v += 0.5) { const h = d.over([u, v]); if (h > 3) { const real = top(d.grid([u, v])) - floor; if (real > 2) miss.push(abs(h - real)); } }
  miss.sort((a, b) => a - b); console.log(`${name}: ${d.parts.length} sections, usually ${miss[miss.length >> 1]?.toFixed(2)} m from the scan, 9 in 10 within ${miss[Math.floor(miss.length * 0.9)]?.toFixed(2)} m.`);
  mkdirSync(OUT, { recursive: true });
  writeFileSync(join(OUT, `${id}.json`), JSON.stringify({ id, name, by: "HackTechDev", facts: { height: { value: height, source: SCAN, checked: CHECKED } }, shapeSources: [SCAN, ...photos.map(photo)], notes, sections: d.sections(floor, ground) }, null, 1).replace(/\[\s+(-?[\d.]+),\s+(-?[\d.]+)\s+\]/g, "[$1, $2]") + "\n");
}
/** The middle of each landmark in France's own grid, in meters. */
const CENTERS = { "w99636851": [830517, 7005608], "w99634759": [830781, 7005401], "w99639974": [830595, 7005701], "w99635999": [830987, 7005746] };

{ // Tour Victoire: stone below, brick above, under a slate cone that flares at its foot.
  const c = CENTERS.w99636851, d = drawing([50.13513, 4.82374], c, 0), [u, v] = [-0.9, -0.05];
  d.add(d.circle(u, v, 4.05), 5.6, { wall: PALE }); d.add(d.circle(u, v, 3.98), 11.9, { base: 5.6, wall: BRICK }); d.add(d.circle(u, v, 4.2), 12, { base: 11.65, wall: PALE, roof: PALE });
  d.cone(d.circle(u, v, 4.35), 12, 13.9); d.cone(d.circle(u, v, 2.7), 12.7, 17.1);
  d.box(1.2, 2.1, -1, -0.1, 14.6, { base: 12, wall: BRICK, roof: BRICK });
  d.pane(u, v, 4.05, 300, 1.1, 0.6, 2.7, { color: WOOD, arch: true }); d.pane(u, v, 3.98, 345, 0.7, 8.6, 9.4); d.pane(u, v, 3.98, 210, 0.7, 8.6, 9.4);
  await finish("w99636851", "Tour Victoire", 17.1, d, c, 16, ["Givet - Tour Victoire.jpg", "Givet - Tour Victoire 2.jpg", "Tour Victoire Givet 03085.JPG"], `${NOTE} Which way the door and the small windows look is a guess.`);
}

{ // Tour Grégoire, on the cliff of the Mont d'Haurs: a lookout under a low, eight-sided roof on posts.
  const c = CENTERS.w99634759, d = drawing([50.13322, 4.82736], c, 0), [u, v] = [0.35, 0.1];
  d.add(d.circle(u, v, 4.7), 4); d.add(d.circle(u, v, 4.5), 8, { base: 4 }); d.add(d.circle(u, v, 4.35), 11.7, { base: 8 }); d.add(d.circle(u, v, 3.7, 16), 13.4, { base: 11.7, wall: DARK, roof: DARK });
  for (const [x, y] of d.circle(u, v, 4.05, 8, 22.5)) d.add(d.circle(x, y, 0.28, 6), 13.4, { base: 11.7, wall: WOOD, roof: WOOD });
  d.cone(d.circle(u, v, 5.1, 8, 22.5), 13.3, 15.2, { roof: "#6a6460", wall: "#6a6460" });
  for (const f of [20, 110, 200, 290]) { d.pane(u, v, 4.35, f, 0.8, 9.3, 10.6); d.pane(u, v, 4.5, f + 25, 0.6, 6, 6.8); d.pane(u, v, 4.7, f, 0.6, 2.8, 3.6); }
  await finish("w99634759", "Tour Grégoire", 15.2, d, c, 16, ["Givet Tour Gregoire 006.JPG", "Givet (Ardennes) - Tour Grégoire (29456281034).jpg"], `${NOTE} Which way the windows look is a guess.`);
}

{ // Église Saint-Hilaire. u runs from its front to the apse in the southeast.
  const c = CENTERS.w99639974, d = drawing([50.13595, 4.82485], c, 317.5), R = -0.9, TOP = 24, END = 24.4;
  d.along(-14.1, 9.1, -9.9, 8.3, R, [13.9, 14.1], TOP); d.along(9.1, END, -6.9, 5.9, R, [17.2, 16.5], TOP);
  const apse = [[END, -6.9], [26.6, -5.6], [29.8, -2.4], [29.8, 1.6], [26.6, 5.1], [END, 5.9]];
  apse.slice(1).forEach((q, i) => { const p = apse[i], l = Math.hypot(q[0] - p[0], q[1] - p[1]); d.slope([p, q, [END, R]], [(q[1] - p[1]) / l, -(q[0] - p[0]) / l], 16.6, TOP); });
  d.box(9.1, 12, -6.9, -6.5, 17, {}); d.slope([[19, -7.9], [23.7, -7.9], [23.7, -6.9], [19, -6.9]], [0, -1], 5, 6);
  // The front with its lower wing, and the tower at its north corner.
  d.along(-21.3, -14.1, -10.9, 3.8, -4.4, [14.4, 15.4], 17.4); d.box(-15.6, -13.9, -9.8, 3.8, 17.4, {});
  const T = [-17.4, 6.6]; d.box(T[0] - 3.5, T[0] + 3.5, T[1] - 3.4, T[1] + 3.4, 23, {}); d.box(T[0] - 3.8, T[0] + 3.8, T[1] - 3.7, T[1] + 3.7, 23.3, { base: 22.9, wall: PALE });
  const oct = (r) => d.circle(...T, r, 8, 22.5);
  d.cone(d.circle(...T, 5.2, 4, 45), 23.3, 27.6); d.add(oct(2.5), 27.4, { base: 25, wall: SLATE }); d.cone(oct(2.9), 27.2, 29.6); d.add(oct(1.75), 31.8, { base: 28, wall: SLATE });
  d.cone(oct(2.1), 31.8, 33); d.add(oct(1.4), 32.9, { base: 32, wall: SLATE }); d.cone(oct(1.4), 32.9, 34); d.add(d.circle(...T, 0.4, 8), 34.6, { base: 33.6, wall: SLATE }); d.cone(d.circle(...T, 0.16, 6), 34.6, 35.6);
  for (const f of [0, 90, 180, 270]) { d.pane(...T, f % 180 ? 3.4 : 3.5, f, 1.3, 18.8, 20.9, { arch: true }); d.clock(...T, 1.62, f, 0.85, 30.4); }
  d.pane(-21.3, -3.5, 0, 180, 2.4, 0, 3.6, { arch: true, color: WOOD }); d.pane(-21.3, -3.5, 0, 180, 1.8, 7, 10.5, { arch: true });
  for (const u of [-10, -5, 0, 5]) { d.pane(u, -9.9, 0, 270, 1.7, 4.5, 9.5, { arch: true }); d.pane(u, 8.3, 0, 90, 1.7, 4.5, 9.5, { arch: true }); }
  for (const u of [-7.5, -2.5, 2.5]) { d.box(u - 0.45, u + 0.45, -11, -9.8, 10.5, { roof: PALE }); d.box(u - 0.45, u + 0.45, 8.2, 9.3, 9.5, { roof: PALE }); }
  for (const u of [14, 20]) { d.pane(u, -6.9, 0, 270, 1.6, 8, 12.5, { arch: true }); d.pane(u, 5.9, 0, 90, 1.6, 6, 12, { arch: true }); }
  await finish("w99639974", "Église Saint-Hilaire", 35.6, d, c, 40, ["Givet - Vue de la Meuse et du fort de Charlemont Redim.jpg", "Givet (Ardennes) (cropped).jpg"], `${NOTE} The thin tip of the spire may reach a little higher than the scan saw. The north and south windows are typical, because no open photo shows them.`);
}

{ // Église Notre-Dame. u runs from the tower by the river to the front with the pediment.
  const c = CENTERS.w99635999, d = drawing([50.13628, 4.83034], c, 338.2), T = [-21.4, -0.1];
  d.along(-18, -3.6, -8.2, 5.4, 0.1, [8.6, 10.7], 16.2); d.along(-3.6, 23.8, -8.6, 6.9, -0.7, [9.3, 9], 18.6);
  d.across(-3.4, 4.1, 0, 9.3, 9, 13.2); d.across(-3.8, 3.2, -11.2, -2, 9.6, 14.2); d.slope([[-3.8, -12.5], [3.2, -12.5], [3.2, -11.2], [-3.8, -11.2]], [0, -1], 7, 9.6);
  d.box(4.1, 11.5, -12.6, -8.6, 4.8, {}); d.slope([[-26.3, 4.3], [-19.3, 4.3], [-19.3, 8.3], [-26.3, 8.3]], [0, 1], 6.7, 9.5);
  // The front: its gable stands a little above the roof.
  d.along(23.6, 25.2, -8.4, 6.9, -0.7, [10.6, 10.3], 19.4, { roof: PALE, wall: PALE }); d.box(25, 25.45, -8.5, 7, 9.3, { base: 8.9, wall: PALE, roof: PALE });
  const E = [25.2, -0.7]; d.pane(...E, 0, 0, 2.6, 0, 4.4, { arch: true, color: WOOD }); d.pane(...E, 0, 0, 2, 9.7, 12.7, { arch: true });
  for (const k of [-1, 1]) d.pane(E[0], E[1] + k * 4, 0, 0, 1.5, 2.8, 5.2, { arch: true }); d.clock(E[0], E[1] + 3, 0, 0, 0.6, 14.1); d.pane(E[0], E[1], 0, 0, 0.7, 15.8, 17.1, { arch: true });
  // The tower, and its spire that flares at the foot.
  d.box(T[0] - 4.1, T[0] + 4.1, T[1] - 4.4, T[1] + 4.4, 21.4, {}); for (const z of [9.5, 16]) d.box(T[0] - 4.2, T[0] + 4.2, T[1] - 4.5, T[1] + 4.5, z + 0.25, { base: z, wall: PALE, roof: PALE });
  d.cone(d.circle(...T, 6.4, 4, 45), 21.4, 26.8); d.cone(d.circle(...T, 2.7, 8, 22.5), 23.6, 42.8);
  for (const f of [0, 90, 180, 270]) d.pane(...T, f % 180 ? 4.4 : 4.1, f, 1.2, 17, 18.9, { arch: true });
  d.clock(T[0], T[1] + 2.4, 4.1, 180, 0.75, 18.4);
  for (const u of [-15, -10.5, -6]) { d.pane(u, -8.2, 0, 270, 1.4, 3.2, 6.4, { arch: true }); d.pane(u, 5.4, 0, 90, 1.4, 3.5, 7.4, { arch: true }); }
  for (const u of [8, 13.5, 19]) { if (u > 12) d.pane(u, -8.6, 0, 270, 1.5, 3.2, 6.8, { arch: true }); d.pane(u, 6.9, 0, 90, 1.5, 3.2, 6.8, { arch: true }); }
  await finish("w99635999", "Église Notre-Dame", 42.8, d, c, 36, ["Givet - Eglise Notre-Dame - Façade.jpg", "0 Givet - L'église Notre-Dame (1).JPG", "Givet1.JPG"], `${NOTE} The cross on the spire is left out.`);
}
