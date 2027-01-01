// Draws St. Nikolaus and the Mittertor in Rosenheim, as building files with sections.
//   node site/scripts/art/rosenheim.mjs
// `rosenheim.json` holds the roof planes of both from the survey office's 3D model (LoD2), as meters east and north of a spot and above the building's lowest ground.
// What the survey leaves out (the onion domes, clocks, windows and the gate) is measured or estimated from openly licensed photos, which SOURCES.md lists.
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { fromMercator } from "../../../packages/opencities/src/builder/geo.mjs";
import { toGrid } from "../../../packages/opencities/src/builder/bavaria.mjs";

const here = dirname(fileURLToPath(import.meta.url)), out = join(here, "../../../places/de/rosenheim/buildings"), PLANES = JSON.parse(readFileSync(join(here, "rosenheim.json"), "utf8"));
const { PI, atan2, cos, hypot, max, min, round, sin } = Math, r2 = (v) => round(v * 100) / 100;
const LOD2 = "https://download1.bayernwolke.de/a/lod2/citygml/734_5304.gml", DOM = "https://geodaten.bayern.de/opengeodata/OpenDataDetail.html?pn=dom20", PHOTO = "https://commons.wikimedia.org/wiki/File:";

/** Collects the sections of one building around a spot. */
function builder(lat, lon) {
  const [e0, n0] = toGrid(lat, lon), sections = [];
  const spot = ([e, n]) => { const [x, y] = fromMercator(e0 + e - 500000, n0 + n, 9, 0.9996); return [round(y * 1e7) / 1e7, round(x * 1e7) / 1e7]; };
  const area = (r) => r.reduce((s, [x, y], i) => { const [a, b] = r[(i + 1) % r.length]; return s + x * b - a * y; }, 0) / 2;
  const h = {
    sections,
    block(ring, base, top, wall, more = {}) {
      const r = ring.filter((p, i) => { const q = ring.at(i - 1); return hypot(p[0] - q[0], p[1] - q[1]) > 0.06; });
      if (r.length < 3 || Math.abs(area(r)) < 0.09) return;
      sections.push({ outline: r.map(spot), ...(base > 0 && { base: r2(base) }), top: r2(top), wall, roofColor: wall, windows: "none", ...more });
    },
    /** One surveyed roof plane, with everything under it. */
    plane(ring, look) {
      const [a, b, c] = normal(ring), zs = ring.map((p) => p[2]), lo = min(...zs), hi = max(...zs), drop = hi - lo;
      h.block(ring, look.base ?? 0, hi, look.wall, { roofColor: look.roof, windows: look.windows ?? "none", ...(drop > 0.15 && c && { roof: "slope", roofHeight: r2(drop), slopeToward: (round((atan2(a, b) * 180) / PI) + 360) % 360 }) });
    },
    /** A wall from a to b, seen from outside with a on the left: u runs along it and d outward. */
    side(a, b) {
      const l = hypot(b[0] - a[0], b[1] - a[1]), t = [(b[0] - a[0]) / l, (b[1] - a[1]) / l], at = (u, d) => [a[0] + t[0] * u + t[1] * d, a[1] + t[1] * u - t[0] * d];
      return { l, at, slab: (u0, u1, d0, d1, y0, y1, color, more) => h.block([at(u0, d1), at(u1, d1), at(u1, d0), at(u0, d0)], y0, y1, color, more) };
    },
    round: (c, r, n, phase = 0) => Array.from({ length: n }, (_, i) => [c[0] + r * cos(phase + (i / n) * 2 * PI), c[1] + r * sin(phase + (i / n) * 2 * PI)]),
    /** An onion dome from rings of [height, radius]. */
    onion(c, rings, n, phase, color) {
      for (let k = 1; k < rings.length; k++) {
        const [y0, a] = rings[k - 1], [y1, b] = rings[k];
        if (b >= a) { h.block(h.round(c, (a + b) / 2, n, phase), y0, y1, color); continue; }
        h.block(h.round(c, b, n, phase), y0, y1, color);
        for (let i = 0; i < n; i++) {
          const [p, q] = [i, i + 1].map((j) => phase + (j / n) * 2 * PI), at = (r, t) => [c[0] + r * cos(t), c[1] + r * sin(t)];
          h.block([at(a, p), at(a, q), at(b, q), at(b, p)], y0 - 0.05, y1, color, { roof: "slope", roofHeight: r2(y1 - y0), slopeToward: (round(90 - ((p + q) / 2) * (180 / PI)) + 720) % 360 });
        }
      }
    },
  };
  return h;
}
/** The direction that a plane faces, upward. */
function normal(r) {
  const s = [0, 0, 0];
  r.forEach(([x, y, z], i) => { const [a, b, c] = r[(i + 1) % r.length]; s[0] += (y - b) * (z + c); s[1] += (z - c) * (x + a); s[2] += (x - a) * (y + b); });
  return s[2] < 0 ? s.map((v) => -v) : s;
}
/** The part of an outline where `side` is positive, with the heights of new corners. */
function cut(ring, side) {
  const out = [];
  ring.forEach((p, i) => {
    const q = ring[(i + 1) % ring.length], a = side(p), b = side(q);
    if (a >= 0) out.push(p);
    if (a >= 0 !== b >= 0) { const k = a / (a - b); out.push(p.map((v, j) => v + (q[j] - v) * k)); }
  });
  return out;
}
const middle = (r) => [0, 1, 2].map((k) => r.reduce((s, p) => s + p[k], 0) / r.length);

function nikolaus() {
  const h = builder(47.8557318, 12.128216), WALL = "#e9dfcb", TRIM = "#d8c7a6", SLATE = "#55585b", DARK = "#3a4046";
  for (const p of PLANES.nikolaus) if (max(...p.map((q) => q[2])) < 40) h.plane(p, { wall: WALL, roof: SLATE });
  // The windows between the buttresses of the nave, whose places the survey shows.
  const windows = (wall, list, low, high) => { for (const [u, w] of list) { wall.slab(u - w / 2 - 0.25, u + w / 2 + 0.25, -0.5, 0.1, low - 0.3, high, TRIM); wall.slab(u - w / 2, u + w / 2, -0.5, 0.16, low, high - 0.3, DARK, { windows: "glass" }); wall.slab(u - w / 4, u + w / 4, -0.5, 0.16, high - 0.3, high + 0.4, DARK, { windows: "glass" }); } };
  windows(h.side([-25.8, -25], [18.5, -0.8]), [[9.5, 1.5], [14.8, 1.5], [20, 1.5], [24.5, 1.5], [28.9, 1.5], [33.3, 1.5], [38.5, 2.4], [43.9, 1.5]], 4.6, 12.2);
  windows(h.side([8.9, 16.6], [-29.5, -4.4]), [[6.8, 1.5], [11.9, 1.5], [16.9, 1.5], [22.7, 1.5], [28.5, 1.5]], 4.6, 12.2);
  for (const [a, b] of [[[18.5, -0.8], [30.5, 6]], [[30.5, 6], [32.5, 13.8]], [[32.5, 13.8], [28.7, 20.8]], [[28.7, 20.8], [21.2, 23.2]], [[21.2, 23.2], [8.9, 16.6]]]) { const s = h.side(a, b), lo = h.side(a, b); lo.slab(s.l / 2 - 0.5, s.l / 2 + 0.5, -0.5, 0.1, 2, 4.4, DARK, { windows: "glass" }); }
  // The choir stands behind its low ring of chapels.
  for (const [a, b] of [[[16.1, 3.4], [27.1, 9.3]], [[27.1, 9.3], [27.9, 13.4]], [[27.9, 13.4], [25.8, 17.2]], [[25.8, 17.2], [22, 18]], [[22, 18], [11.3, 12.3]]]) { const s = h.side(a, b); for (const u of s.l > 9 ? [s.l * 0.3, s.l * 0.72] : [s.l / 2]) windows(s, [[u, 1.2]], 8.4, 13.4); s.slab(0, s.l, -0.4, 0.18, 14.4, 15.2, TRIM); }
  return { id: "w94420680", name: "St. Nikolaus", by: "mschneider84", shapeSources: [LOD2, `${PHOTO}Rosenheim,_St._Nikolaus_(25).jpg`],
    notes: "The nave and the choir. Walls, roofs and buttresses follow the state's 3D model. The windows and the colors are estimated from a photo, and the sides that it doesn't show repeat the others. The map has the tower as a building of its own.", sections: h.sections };
}

function bellTower() {
  const h = builder(47.8557318, 12.128216), WALL = "#e9dfcb", TRIM = "#d8c7a6", COPPER = "#6f9a86", DARK = "#3a4046", GOLD = "#c9a24a";
  // The tower: a square shaft, an eight-sided belfry and an onion dome of green copper.
  const A = [-22.4, -16], B = [-26, -9.4], C = [-32.6, -13], D = [-29, -19.6], c = [-27.5, -14.5], square = [A, B, C, D], turn = atan2(B[1] - A[1], B[0] - A[0]) + PI / 8;
  const wide = (k) => square.map((p) => [c[0] + (p[0] - c[0]) * k, c[1] + (p[1] - c[1]) * k]);
  h.block(square, 0, 40.9, WALL);
  for (const y of [13.4, 27.2, 34.2]) h.block(wide(1.04), y, y + 0.35, TRIM);
  h.block(wide(1.07), 40.9, 41.5, TRIM); h.block(wide(1.02), 41.5, 41.8, COPPER);
  for (const [a, b] of [[A, B], [B, C], [C, D], [D, A]]) {
    const s = h.side(a, b), m = s.l / 2;
    s.slab(m - 1.45, m + 1.45, -0.5, 0.1, 36.1, 39, GOLD); s.slab(m - 1.3, m + 1.3, -0.5, 0.14, 36.25, 38.85, "#22282c");
    s.slab(m - 0.07, m + 0.07, -0.9, 0.2, 37.5, 38.7, GOLD); s.slab(m, m + 0.85, -0.5, 0.2, 37.48, 37.62, GOLD);
    s.slab(m - 0.6, m + 0.6, -0.5, 0.1, 30, 32.8, DARK); s.slab(m - 0.3, m + 0.3, -0.5, 0.1, 21, 22.6, DARK); s.slab(m - 0.3, m + 0.3, -0.5, 0.1, 16.5, 18, DARK);
  }
  const eight = h.round(c, 3.35, 8, turn);
  h.block(eight, 41.8, 47.1, WALL); h.block(h.round(c, 3.6, 8, turn), 47.1, 47.6, TRIM);
  eight.forEach((p, i) => { const s = h.side(p, eight[(i + 1) % 8]), m = s.l / 2; s.slab(m - 0.55, m + 0.55, -0.5, 0.08, 42.9, 45.9, DARK); s.slab(m - 0.3, m + 0.3, -0.5, 0.08, 45.9, 46.3, DARK); });
  h.onion(c, [[47.6, 3.3], [48.3, 3.6], [49.6, 3.75], [50.4, 3.5], [51.2, 2.95], [52, 2.2], [52.9, 1.5], [54.1, 0.95], [55.6, 0.6], [57.4, 0.42], [59.4, 0.3]], 16, turn, COPPER);
  h.block(h.round(c, 0.5, 8), 59.4, 60.3, GOLD); h.block(h.round(c, 0.2, 6), 60.3, 65, GOLD);
  const x = h.side([c[0] - 0.9, c[1]], [c[0] + 0.9, c[1]]); x.slab(0, 1.8, -0.1, 0.1, 62.8, 63.1, GOLD);
  return { id: "w1200767137", name: "St. Nikolaus", by: "mschneider84", facts: { height: { value: 65, source: "https://de.wikipedia.org/wiki/St._Nikolaus_(Rosenheim)", checked: "2027-01-01" } },
    shapeSources: [LOD2, DOM, `${PHOTO}Rosenheim,_St._Nikolaus_(25).jpg`],
    notes: "The bell tower of St. Nikolaus. Its outline and the top of the shaft follow the state's 3D model, and the belfry and the dome's widest part the state's surface model. The published 65 m, which OpenStreetMap has too, is taken to include the cross. Wikidata says 61 m. The dome above 54 m, the clocks, the openings and the colors are estimated from a photo.", sections: h.sections };
}

function mittertor() {
  const h = builder(47.8564162, 12.1282826), WALL = "#e9e7e1", BASE = "#dcd8cf", SLATE = "#4c4f53", SHUTTER = "#b0664f", FRAME = "#f3f2ee", GLASS = "#4b5660", COPPER = "#78ab92";
  const from = [-2.2, -4], to = [4.2, 3.1], l = hypot(to[0] - from[0], to[1] - from[1]), t = [(to[0] - from[0]) / l, (to[1] - from[1]) / l];
  // How far a spot is to the right of the lane that runs through the gate.
  const off = ([x, y]) => (x - from[0]) * t[1] - (y - from[1]) * t[0], HALF = 1.7, CLEAR = 4.3;
  const tower = [-4.6, 0.7];
  for (const p of PLANES.mittertor) {
    const hi = max(...p.map((q) => q[2])), m = middle(p);
    if (hi > 18.5) continue;
    // Fronts toward the Max-Josefs-Platz get their real windows below.
    const look = { wall: WALL, roof: SLATE, windows: m[0] + m[1] > 2 && hi > 6 && normal(p)[0] > 0 ? "separate" : "none" };
    if (hi < 10) { h.plane(p, look); continue; }
    h.plane(cut(p, (q) => off(q) - HALF), look); h.plane(cut(p, (q) => -HALF - off(q)), look);
    h.plane(cut(cut(p, (q) => off(q) + HALF), (q) => HALF - off(q)), { ...look, base: CLEAR });
  }
  const front = h.side([-2.1, -1.5], [11.2, -16.5]);
  front.slab(0.1, front.l, -0.3, 0.06, 5.9, 6.12, BASE); front.slab(3.5, front.l, -0.3, 0.05, 0, 0.5, BASE);
  const window = (u, y0, y1) => {
    front.slab(u - 0.62, u + 0.62, -0.3, 0.06, y0 - 0.08, y1 + 0.08, FRAME); front.slab(u - 0.5, u + 0.5, -0.3, 0.1, y0, y1, GLASS, { windows: "glass" }); front.slab(u - 0.04, u + 0.04, -1.2, 0.13, y0, y1, FRAME); front.slab(u - 0.5, u + 0.5, -0.3, 0.13, (y0 + y1) / 2 + 0.15, (y0 + y1) / 2 + 0.22, FRAME);
    for (const s of [-1, 1]) front.slab(u + s * 0.9 - 0.27, u + s * 0.9 + 0.27, -0.3, 0.12, y0 - 0.05, y1 + 0.05, SHUTTER);
  };
  for (const u of [0.95, 3.1, 5.6, 8.6, 11.5, 13.8, 16.8]) { window(u, 6.9, 8.3); window(u, 9.6, 10.9); }
  for (const u of [8.6, 11.5, 13.8, 16.8]) front.slab(u - 0.55, u + 0.55, -0.3, 0.05, 4.1, 5.2, "#56595b");
  // The pointed arch of the gate, in steps, on both sides.
  const gate = (at, sign) => { for (let k = 0; k < 5; k++) { const w = HALF * (1 - ((k + 1) / 5) ** 2 * 0.98), y = 2.6 + k * 0.34; for (const s of [-1, 1]) { const p = (o, d) => [at[0] + t[1] * o + t[0] * d * sign, at[1] - t[0] * o + t[1] * d * sign]; h.block([p(s * w, 0), p(s * HALF, 0), p(s * HALF, 1.2), p(s * w, 1.2)], y, k === 4 ? CLEAR : y + 0.34, WALL); } } };
  gate([from[0] + t[0] * 2, from[1] + t[1] * 2], 1); gate([to[0] - t[0] * 0.6, to[1] - t[1] * 0.6], -1);
  // The gable with the clock over the gate, and the small bell turret behind it.
  front.slab(1.55, 4.35, -2.6, 0.1, 11.4, 14.6, WALL); front.slab(1.4, 4.5, -2.6, 0.2, 14.5, 15.8, WALL, { roof: "gable", ridge: "short", roofHeight: 1.25, roofColor: SLATE });
  front.slab(2.25, 3.65, -0.3, 0.16, 13.1, 14.5, "#d9c9a8"); front.slab(2.4, 3.5, -0.3, 0.2, 13.25, 14.35, "#b9684a"); front.slab(2.9, 3, -1, 0.24, 13.8, 14.3, "#22282c"); front.slab(2.95, 3.35, -0.3, 0.24, 13.76, 13.84, "#22282c");
  front.slab(2.5, 3.4, -0.3, 0.14, 11.8, 12.8, GLASS, { windows: "glass" });
  const bell = front.at(3.1, -3.9); h.block(h.round(bell, 0.75, 8), 15, 17.6, "#6b4a3a"); h.onion(bell, [[17.6, 0.85], [18, 0.95], [18.4, 0.6], [19, 0.36], [20.3, 0.16]], 8, 0, COPPER);
  // The tower at the corner: eight sides on a square foot, under an onion dome of slate.
  const turn = PI / 8 + atan2(t[1], t[0]), eight = h.round(tower, 1.85, 8, turn);
  h.block(eight, 14.4, 17, WALL); h.block(h.round(tower, 2, 8, turn), 16.9, 17.1, BASE);
  eight.forEach((p, i) => { if (i % 2 === 0) { const s = h.side(p, eight[(i + 1) % 8]), m = s.l / 2; s.slab(m - 0.4, m + 0.4, -0.3, 0.05, 15.2, 16.4, GLASS, { windows: "glass" }); } });
  h.onion(tower, [[17.1, 1.75], [17.5, 2], [18.2, 2.1], [18.7, 1.95], [19.2, 1.55], [19.6, 1.05], [20, 0.5], [20.6, 0.15]], 16, turn, SLATE);
  return { id: "w94544826", name: "Mittertor", by: "mschneider84", shapeSources: [LOD2, DOM, `${PHOTO}GER_Rosenheim,_Mittertor_0001.jpg`, "https://www.openstreetmap.org/way/47661027"],
    notes: "Walls and roofs follow the state's 3D model, and the tower's height the state's surface model. The line of the gate is from OpenStreetMap. Its width, its height and its arch, the clock, the bell turret, both onion domes, the windows and the colors are estimated from a photo of the front toward Max-Josefs-Platz. The windows on the other front are typical.", sections: h.sections };
}

mkdirSync(out, { recursive: true });
for (const b of [nikolaus(), bellTower(), mittertor()]) { writeFileSync(join(out, `${b.id}.json`), JSON.stringify(b, null, 1).replace(/\[\s+(-?[\d.]+),\s+(-?[\d.]+)\s+\]/g, "[$1, $2]") + "\n"); console.log(b.name, b.sections.length, "sections,", max(...b.sections.map((s) => s.top)), "m"); }
