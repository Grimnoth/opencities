// Sights of Koh Chang, in Thailand: the lighthouse of Laem Ngop as sections, and two light 3D models, the pier of Bang Bao with its lighthouse and the waterfall Khlong Phlu.
// Outlines and places are from OpenStreetMap. Shapes and colors are estimated from openly licensed photos on Wikimedia Commons, named in each file.
// Run with: node site/scripts/art/koh-chang.mjs GITHUB_USERNAME
import { mkdirSync, writeFileSync } from "node:fs";

const by = process.argv[2], out = new URL("../../../places/th/koh-chang/buildings/", import.meta.url), TODAY = "2026-12-26";
if (!by) throw new Error("Give your GitHub username.");
const { cos, sin, PI } = Math, KY = 111320, osm = (id) => `https://www.openstreetmap.org/way/${id}`, photo = (name) => `https://commons.wikimedia.org/wiki/File:${encodeURIComponent(name.replaceAll(" ", "_"))}`;

/** Sections around a spot. `turn` is how far the building's long side is turned from east, counterclockwise in degrees. */
function draw([lat, lon], turn = 0) {
  const list = [], c = cos((turn * PI) / 180), s = sin((turn * PI) / 180), kx = KY * cos((lat * PI) / 180);
  const at = ([u, v]) => [lat + (u * s + v * c) / KY, lon + (u * c - v * s) / kx].map((n) => Math.round(n * 1e7) / 1e7);
  const add = (ring, base, top, wall, more = {}) => list.push({ outline: ring.map(at), ...(base > 0 && { base: r2(base) }), top: r2(top), windows: "none", wall, roofColor: wall, ...more });
  const d = {
    list, add,
    box: (u0, v0, u1, v1, base, top, wall, more) => add([[u0, v0], [u1, v0], [u1, v1], [u0, v1]], base, top, wall, more),
    ring: (r, base, top, wall, { n = 8, u = 0, v = 0, off = 0, long = 1, ...more } = {}) => add(Array.from({ length: n }, (_, i) => { const a = ((i + off) / n) * 2 * PI; return [u + r * long * cos(a), v + r * sin(a)]; }), base, top, wall, more),
    /** A round body from [height, radius] pairs, in thin steps. */
    turned(pairs, wall, { step = 0.4, ...more } = {}) {
      for (let i = 0; i + 1 < pairs.length; i++) { const [a, p] = pairs[i], [b, q] = pairs[i + 1], n = Math.max(1, Math.round((b - a) / step)); for (let k = 0; k < n; k++) d.ring(p + ((q - p) * (k + 0.5)) / n, a + ((b - a) * k) / n, a + ((b - a) * (k + 1)) / n, wall, more); }
    },
  };
  return d;
}
const r2 = (n) => Math.round(n * 100) / 100;
mkdirSync(out, { recursive: true });
const save = (id, name, d, { height, ...more }) => writeFileSync(new URL(`${id}.json`, out), JSON.stringify({ id, name, by, ...(height && { facts: { height: { ...height, checked: TODAY } } }), ...more, sections: d.list }, null, 1) + "\n");

const WHITE = "#e9e7e0", RED = "#c23a2c", ROOF = "#8f908c", DARK = "#4a4d50";

// The lighthouse of Laem Ngop: eight sides, two red bands, a balcony, and a lamp room under a wide roof.
{
  const d = draw([12.1700155, 102.3923415], 0), o = { n: 8, off: 0.5 };
  d.ring(5.4, 0, 0.5, "#77706a", o);
  // How wide the tower is at a height.
  const wide = (y) => 3.3 - (1.25 * y) / 9;
  for (const [a, b, c] of [[0.5, 2, WHITE], [2, 4.5, RED], [4.5, 6, WHITE], [6, 7.6, RED], [7.6, 9, WHITE]]) { const n = Math.max(1, Math.round((b - a) / 0.6)); for (let k = 0; k < n; k++) d.ring(wide(a + ((b - a) * (k + 0.5)) / n), a + ((b - a) * k) / n, a + ((b - a) * (k + 1)) / n, c, o); }
  d.ring(2.7, 8.7, 9, WHITE, o); d.ring(3.25, 9, 9.35, WHITE, o); for (let i = 0; i < 16; i++) { const a = (i / 16) * 2 * PI; d.ring(0.12, 9.35, 10.3, DARK, { n: 4, u: 3.1 * cos(a), v: 3.1 * sin(a) }); }
  d.ring(2, 9.35, 13.2, WHITE, o); d.ring(1.95, 13.2, 14.7, DARK, o); for (let i = 0; i < 8; i++) { const a = ((i + 0.5) / 8) * 2 * PI; d.ring(0.2, 13.2, 14.7, WHITE, { n: 4, u: 1.95 * cos(a), v: 1.95 * sin(a) }); }
  d.ring(2.9, 14.7, 15.6, DARK, { ...o, roof: "pointed", roofHeight: 0.85 }); d.ring(1.6, 14.9, 16.2, ROOF, o); d.ring(1.25, 16.2, 16.8, ROOF, o);
  d.box(-0.6, -3.5, 0.6, -3, 0.5, 2.6, DARK);
  save("w1128091355", "Laem Ngop Lighthouse", d, { shapeSources: ["https://www.openstreetmap.org/way/1128091355", photo("Anuson Sathan, Tambon Laem Ngop, Amphoe Laem Ngop, Chang Wat Trat 23120, Thailand - panoramio (2).jpg")], notes: "The outline is from OpenStreetMap. The height of about 17 m, the bands, the balcony and the lamp room are estimated from a photo, with the mapped width as a measure. Which side the door is on is an assumption." });
}

/** A light model: corners in decimeters east, up and north of a spot, and faces by color. */
function model([lat, lon]) {
  const corners = [], faces = new Map(), kx = KY * cos((lat * PI) / 180), of = (color) => faces.get(color) ?? faces.set(color, []).get(color);
  const put = ([e, n], up) => corners.push([e, up, n].map((v) => Math.round(v * 10))) - 1;
  const m = {
    /** A place on the map in meters east and north. */
    spot: ([a, b]) => [(b - lon) * kx, (a - lat) * KY],
    /** Corners as [east, north, up], counterclockwise as seen from outside. */
    face(points, color) { const p = points.map(([e, n, up]) => put([e, n], up)), f = of(color); for (let i = 1; i + 1 < p.length; i++) f.push(p[0], p[i], p[i + 1]); },
    /** A solid between two rings, counterclockwise from above, with a flat top. */
    solid(low, a, high, b, color, top = color) { const f = of(color), p = low.map((q) => put(q, a)), t = high.map((q) => put(q, b)), n = p.length; for (let i = 0; i < n; i++) { const j = (i + 1) % n; f.push(p[i], p[j], t[j], p[i], t[j], t[i]); } const g = of(top); for (let i = 1; i + 1 < n; i++) g.push(t[0], t[i], t[i + 1]); },
    circle: ([e, n], r, k = 12) => Array.from({ length: k }, (_, i) => [e + r * cos((i * 2 * PI) / k), n + r * sin((i * 2 * PI) / k)]),
    /** A box along a line, with its width to both sides. */
    along: ([x0, y0], [x1, y1], half) => { const l = Math.hypot(x1 - x0, y1 - y0), px = (-(y1 - y0) / l) * half, py = ((x1 - x0) / l) * half; return [[x0 - px, y0 - py], [x1 - px, y1 - py], [x1 + px, y1 + py], [x0 + px, y0 + py]]; },
    save(id, name, notes) {
      const models = new URL("../models/", out); mkdirSync(models, { recursive: true });
      writeFileSync(new URL(`${id}.json`, models), JSON.stringify({ id, name, building: id, by, at: [lat, lon], corners: corners.flatMap((c, i) => c.map((n, k) => n - (corners[i - 1]?.[k] ?? 0))), faces: [...faces].map(([color, list]) => [color, "plain", ...list]), source: "https://www.openstreetmap.org/copyright", license: "ODbL-1.0", near: false, replaces: [], notes }) + "\n");
      console.log(name, corners.length, "corners");
    },
  };
  return m;
}

// The pier of Bang Bao: a covered walkway between the houses on stilts, an open pier with tour boats, and the lighthouse near its end.
{
  const AT = [11.967444, 102.316778]; let m = model(AT); const PLANK = "#b5aa97", POST = "#6f675b", DECK = 1.9, line = [[11.970414, 102.313328], [11.969953, 102.313852], [11.969623, 102.314189], [11.969297, 102.314521], [11.968926, 102.314972], [11.968857, 102.315052], [11.967444, 102.316778]].map(m.spot);
  const deck = (a, b, half) => { const r = m.along(a, b, half); m.solid(r, DECK - 0.5, r, DECK, PLANK); const l = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(2, Math.round(l / 9)); for (let i = 0; i < n; i++) for (const s of [-1, 1]) { const t = (i + 0.5) / n, x = a[0] + (b[0] - a[0]) * t - ((b[1] - a[1]) / l) * s * (half - 0.4), y = a[1] + (b[1] - a[1]) * t + ((b[0] - a[0]) / l) * s * (half - 0.4), q = m.circle([x, y], 0.25, 6); m.solid(q, -3, q, DECK - 0.5, POST); } };
  const [a, b] = [line[5], line[6]], l = Math.hypot(b[0] - a[0], b[1] - a[1]), ux = (b[0] - a[0]) / l, uy = (b[1] - a[1]) / l, to = (t, off) => [a[0] + ux * t - uy * off, a[1] + uy * t + ux * off], CUT = l - 62;
  /** Tour boats moored along the open part, `t` meters along it and `off` meters to one side. */
  const boats = (list) => list.forEach(([t, off, color]) => {
    const hull = (k, half, long) => [to(t - long, off - half), to(t + long * 0.55, off - half), to(t + long + k, off), to(t + long * 0.55, off + half), to(t - long, off + half)], r = (long, half) => [to(t - long, off - half), to(t + long * 0.6, off - half), to(t + long * 0.6, off + half), to(t - long, off + half)];
    m.solid(hull(0, 1.9, 8), -0.4, hull(1.2, 2.4, 8.5), 1.8, color, "#a58a63"); m.solid(r(6.8, 1.7), 1.8, r(6.8, 1.7), 3.9, "#d9c9a4"); m.solid(r(7.4, 2.2), 3.9, r(7.4, 2.2), 4.1, color); for (const x of [-7, -1.5, 4]) for (const s of [-1, 1]) { const q = m.circle(to(t + x, off + s * 1.9), 0.08, 4); m.solid(q, 4.1, q, 6, WHITE); } m.solid(r(7.2, 2.1), 6, r(7.2, 2.1), 6.15, "#dfe3e2");
  });
  const PHOTOS = `${photo("Lighthouse - Flickr - Mondo79.jpg")}, ${photo("Bang Bao.jpg")} and ${photo("Bang Bao Pier, Koh Chang.jpg")}`;
  // First the end of the pier, which the tour shows.
  deck(to(CUT, 0), b, 2.6); boats([[CUT + 14, 6.2, "#c4552d"], [CUT + 36, 6.2, "#2f7f8c"], [CUT + 12, -6.2, "#2c6f55"], [CUT + 35, -6.2, "#b8443a"]]);
  // The two arms at the end, and the wide head around the lighthouse.
  deck(line.at(-1), m.spot([11.967632, 102.317503]), 4); deck(line.at(-1), m.spot([11.966972, 102.316718]), 4); { const q = m.circle([0, 0], 9, 12); m.solid(q, DECK - 0.5, q, DECK, PLANK); }
  // The lighthouse.
  const O = [0, 0], up = (pairs, color, top) => { for (let i = 0; i + 1 < pairs.length; i++) m.solid(m.circle(O, pairs[i][1]), DECK + pairs[i][0], m.circle(O, pairs[i + 1][1]), DECK + pairs[i + 1][0], color, top); };
  up([[0, 1.95], [0.35, 1.95]], RED); up([[0.35, 1.9], [0.8, 1.6], [1.4, 1.42]], WHITE); up([[1.4, 1.4], [3.5, 1.22]], RED); up([[3.5, 1.3], [3.8, 1.9], [4.05, 1.95]], WHITE); up([[4.05, 1.15], [7.2, 0.98]], WHITE); up([[7.2, 1.08], [7.45, 1.08]], WHITE); up([[7.45, 0.95], [8.5, 0.95]], RED);
  for (let i = 0; i < 12; i++) { const a = (i / 12) * 2 * PI, q = m.circle([1.85 * cos(a), 1.85 * sin(a)], 0.05, 4); m.solid(q, DECK + 4.05, q, DECK + 4.85, DARK); } for (const y of [4.45, 4.8]) { const q = m.circle(O, 1.88, 12); q.forEach((a, i) => { const b = q[(i + 1) % 12], r = m.along(a, b, 0.04); m.solid(r, DECK + y, r, DECK + y + 0.06, DARK); }); }
  up([[8.5, 1.5], [8.6, 1.5], [9.1, 0.85]], ROOF); up([[9.1, 0.75], [9.6, 0.75]], WHITE); up([[9.6, 1.15], [9.7, 1.15], [10.3, 0.2]], ROOF); up([[10.3, 0.18], [11.6, 0.02]], ROOF);
  { const t = PI * 0.75, r = m.along([1.2 * cos(t), 1.2 * sin(t)], [1.62 * cos(t), 1.62 * sin(t)], 0.5); m.solid(r, DECK, r, DECK + 2.3, WHITE); const q = m.along([1.62 * cos(t), 1.62 * sin(t)], [1.67 * cos(t), 1.67 * sin(t)], 0.36); m.solid(q, DECK, q, DECK + 2.05, RED); }
  m.save("w793416777", "Bang Bao Pier", `Drawn in code by site/scripts/art/koh-chang.mjs. The pier's line is from OpenStreetMap. The lighthouse of about 12 m, the boats and all widths and colors are estimated from ${PHOTOS}.`);
  // Then the long way to the shore, in the same place.
  m = model(AT); for (let i = 0; i < 5; i++) deck(line[i], line[i + 1], 2.2); deck(a, to(CUT, 0), 2.4);
  // The roof over the shops, on posts, with a ridge in the middle.
  for (let i = 0; i < 4; i++) {
    const a = line[i], b = line[i + 1], [p, q, r, s] = m.along(a, b, 2.7), E = DECK + 2.9, R = DECK + 4.2;
    m.face([[...p, E], [...q, E], [...b, R], [...a, R]], "#a9743f"); m.face([[...r, E], [...s, E], [...a, R], [...b, R]], "#b98a52"); m.face([[...q, E], [...p, E], [...a, R], [...b, R]], "#8d6a42"); m.face([[...s, E], [...r, E], [...b, R], [...a, R]], "#8d6a42");
    const n = Math.max(2, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / 5)); for (let k = 0; k <= n; k++) for (const [u, v] of [[p, q], [s, r]]) { const c = m.circle([u[0] + ((v[0] - u[0]) * k) / n, u[1] + ((v[1] - u[1]) * k) / n], 0.12, 4); m.solid(c, DECK, c, E, POST); }
  }
  m.save("w83672699", "Bang Bao Pier, between the houses", `Drawn in code by site/scripts/art/koh-chang.mjs. The pier's line is from OpenStreetMap. The roof over the shops, the widths and the colors are estimated from ${PHOTOS}.`);
}

// Khlong Phlu: water in a cleft between two dark cliffs, a smaller step, and a pool. The stream flows southwest.
{
  const m = model([12.0658, 102.3141]), TURN = (225 * PI) / 180, to = (f, s) => [f * cos(TURN) - s * sin(TURN), f * sin(TURN) + s * cos(TURN)], ROCKS = ["#5a463d", "#6b5548", "#4d3d37", "#756052"];
  let seed = 7; const roll = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  /** A lump of rock around a spot: `f` meters down the stream, `s` meters to its left. */
  const rock = (f, s, long, wide, low, high, color) => { const n = 7, at = Array.from({ length: n }, (_, i) => { const k = 0.8 + 0.35 * roll(); return [long * k * cos((i * 2 * PI) / n), wide * k * sin((i * 2 * PI) / n)]; }), ring = (k) => at.map(([x, y]) => to(f + x * k, s + y * k)), mid = low + (high - low) * 0.6; m.solid(ring(1), low, ring(0.9), mid, color); m.solid(ring(0.9), mid, ring(0.62), high, color); };
  for (const s of [-1, 1]) for (const [f, off, long, wide, high, c] of [[-9, 9, 9, 6.5, 24, 0], [-2, 10.5, 7, 6, 20, 2], [5, 12, 6, 5, 14, 1], [11, 13.5, 5, 4.5, 8, 3], [16, 14, 4, 3.5, 4, 1]]) rock(f, s * off, long, wide, -8, high + 2 * roll(), ROCKS[c]);
  rock(-11, 0, 7, 6, -8, 20, ROCKS[2]); rock(-1.5, 1.5, 4, 5, -8, 5.5, ROCKS[3]);
  // The water comes down in short steps, white where it falls.
  const water = [[-6, 20.4, 1], [-3.8, 20.2, 1], [-3.2, 15, 1.1], [-2.8, 10, 1.3], [-2.2, 6.1, 1.6], [2.2, 5.8, 1], [3, 3, 0.9], [3.4, 0.7, 1.1]];
  for (let i = 0; i + 1 < water.length; i++) { const [f, y, w] = water[i], [g, z, v] = water[i + 1], a = to(f, -w), b = to(f, w), c = to(g, v), e = to(g, -v); m.face([[...e, z], [...c, z], [...b, y], [...a, y]], i % 2 ? "#e6eff0" : "#f4f8f8"); }
  const pool = Array.from({ length: 14 }, (_, i) => { const t = (i / 14) * 2 * PI; return to(12 + 9.5 * cos(t), 8.5 * sin(t)); }); m.solid(pool, -8, pool, 0.6, ROCKS[1], "#3f5f56");
  for (let i = 0; i < 12; i++) { const t = -1.1 + (2.2 * i) / 11; rock(12 + 11 * cos(t), 10 * sin(t), 1.2 + roll(), 1.2 + roll(), -8, 0.9 + 1.2 * roll(), ROCKS[i % 4]); }
  m.save("n7121055787", "Khlong Phlu Waterfall", `Drawn in code by site/scripts/art/koh-chang.mjs. The spot and the way the stream flows are from OpenStreetMap. The height of about 20 m, the cliffs, the pool and the colors are estimated from ${photo("Klong Plu Waterfall.jpg")} and from people in "1045 น้ำตกคลองพลู อุทยานแห่งชาติหมู่เกาะช้าง.jpg" on Wikimedia Commons.`);
}

// The boardwalk through the mangroves near Salak Phet, on thin posts, with low dense trees on both sides.
{
  const PATH = [[12.000007,102.37988],[12.000492,102.379723],[12.000615,102.379627],[12.000936,102.379453],[12.001011,102.379388],[12.00105,102.379329],[12.001041,102.379186],[12.001027,102.378998],[12.000984,102.378723],[12.00135,102.378108],[12.001391,102.378033],[12.001437,102.37799],[12.001568,102.378023],[12.00178,102.378051],[12.001947,102.378038],[12.001995,102.378025],[12.002019,102.378004],[12.002152,102.377767],[12.002203,102.377719],[12.002375,102.377658],[12.002484,102.377675],[12.002561,102.377612],[12.002668,102.377553],[12.00278,102.377511],[12.002857,102.377455],[12.002895,102.377377],[12.00295,102.377353],[12.002798,102.377336],[12.002704,102.37729],[12.002657,102.377178],[12.00264,102.377107],[12.002498,102.377067],[12.002338,102.377044],[12.0021,102.377038],[12.001946,102.377034],[12.001884,102.377059],[12.001853,102.377093],[12.001712,102.37735],[12.001701,102.377459],[12.001687,102.377547],[12.001586,102.377628],[12.001532,102.377681],[12.001454,102.377782],[12.001383,102.377799],[12.001357,102.377839],[12.001338,102.377867],[12.001323,102.377883],[12.001288,102.377893],[12.00127,102.3779],[12.001262,102.377917],[12.001268,102.377951],[12.001273,102.377974],[12.001266,102.378013],[12.001283,102.378042],[12.00135,102.378108]], m = model([12.0018, 102.3777]), line = PATH.map(m.spot).filter((p) => Math.hypot(...p) < 160);
  for (let i = 0; i + 1 < line.length; i++) { const r = m.along(line[i], line[i + 1], 0.8); m.solid(r, 1.35, r, 1.5, "#a89c8b"); const l = Math.hypot(line[i + 1][0] - line[i][0], line[i + 1][1] - line[i][1]), n = Math.max(1, Math.round(l / 4)); for (let k = 0; k < n; k++) for (const s of [0, 1]) { const [p, q] = s ? [r[3], r[2]] : [r[0], r[1]], c = m.circle([p[0] + ((q[0] - p[0]) * (k + 0.5)) / n, p[1] + ((q[1] - p[1]) * (k + 0.5)) / n], 0.09, 4); m.solid(c, -1, c, 1.35, "#6f6659"); } }
  let seed = 11; const roll = () => ((seed = (seed * 16807) % 2147483647) / 2147483647), GREENS = ["#5f8a35", "#6e9a3e", "#4f7730", "#7ba548"];
  const off = ([x, y]) => Math.min(...line.slice(1).map((b, i) => { const a = line[i], dx = b[0] - a[0], dy = b[1] - a[1], t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (y - a[1]) * dy) / (dx * dx + dy * dy || 1))); return Math.hypot(x - a[0] - t * dx, y - a[1] - t * dy); }));
  for (let x = -150; x <= 150; x += 5.2) for (let y = -150; y <= 150; y += 5.2) {
    const at = [x + 3 * (roll() - 0.5), y + 3 * (roll() - 0.5)], far = off(at), r = 2.4 + 0.9 * roll(), high = 2.6 + 1.9 * roll(), c = GREENS[Math.floor(roll() * 4)];
    if (far < r + 1 || far > 17 * (0.8 + 0.4 * roll())) continue;
    m.solid(m.circle(at, r * 0.75, 5), 0.7, m.circle(at, r, 5), high * 0.6, c); m.solid(m.circle(at, r, 5), high * 0.6, m.circle(at, r * 0.45, 5), high, c); { const q = m.circle(at, 0.5, 3); m.solid(q, -1, q, 0.7, "#6a5b48"); }
  }
  m.save("w400345952", "Salak Phet Mangrove Trail", `Drawn in code by site/scripts/art/koh-chang.mjs. The trail's line is from OpenStreetMap. The planks, posts, trees and colors are estimated from "ID 1045 Salakpetch Mangrove Forest, Mu Ko Chang National Park, อช.หมู่เกาะช้าง YMD 20200213 172218.jpg" on Wikimedia Commons. Where each tree stands is made up.`);
}

// A stretch of White Sand Beach: sand, sunshades and chairs, palms, and two small boats at the water.
{
  const AT = [12.10797, 102.26985], m = model(AT), shore = [[12.10976, 102.26927], [12.10903, 102.26969], [12.1081, 102.27022], [12.10699, 102.27086]].map(m.spot);
  const [a, b] = [shore[0], shore[3]], l = Math.hypot(b[0] - a[0], b[1] - a[1]), ux = (b[0] - a[0]) / l, uy = (b[1] - a[1]) / l, to = (t, off) => [a[0] + ux * t - uy * off, a[1] + uy * t + ux * off];
  // `off` is toward the land. Heights count from the sea, and the sand slopes up to the ground behind it, wet and darker at the water.
  const SLOPE = [[-17, -0.3], [-10, 0.9], [-3, 2.2], [10, 4.4]], high = (off) => { const k = off < -10 ? 0 : off < -3 ? 1 : 2, [p, y] = SLOPE[k], [q, z] = SLOPE[k + 1]; return y + ((z - y) * (off - p)) / (q - p); };
  for (let k = 0; k < 3; k++) { const [p, y] = SLOPE[k], [q, z] = SLOPE[k + 1]; m.face([[...to(20, p), y], [...to(l - 20, p), y], [...to(l - 20, q), z], [...to(20, q), z]], ["#c9b58c", "#dfcda3", "#ecdcb6"][k]); for (const t of [20, l - 20]) { const f = [[...to(t, p), y], [...to(t, q), z], [...to(t, q), -2], [...to(t, p), -2]]; m.face(t > 20 ? f.reverse() : f, "#cbb78f"); } }
  const COLORS = ["#d9503f", "#2f7fa8", "#e8b53a", "#e9e7e0"];
  for (let i = 0; i < 17; i++) { const t = 34 + (i * (l - 68)) / 16, o = -1.5 + 2 * (i % 2), y = high(o), p = to(t, o), c = m.circle(p, 0.06, 4); m.solid(c, y, c, y + 2.2, "#8a7458"); m.solid(m.circle(p, 1.7, 8), y + 1.8, m.circle(p, 0.12, 8), y + 2.5, COLORS[i % 4]); for (const s of [-1, 1]) { const r = [to(t + s * 0.9 - 0.32, -3.4 + 2 * (i % 2)), to(t + s * 0.9 + 0.32, -3.4 + 2 * (i % 2)), to(t + s * 0.9 + 0.32, -1.5 + 2 * (i % 2)), to(t + s * 0.9 - 0.32, -1.5 + 2 * (i % 2))]; m.solid(r, y + 0.25, r, y + 0.4, "#b88a55"); } }
  // Coconut palms, leaning to the sea.
  for (let i = 0; i < 11; i++) { const t = 28 + (i * (l - 56)) / 10 + (i % 3), p = to(t, 6.5 + (i % 2)), q = to(t + 0.6, 4.4 + (i % 2)), H = 12 + (i % 4) * 0.9; m.solid(m.circle(p, 0.26, 6), 2, m.circle(q, 0.15, 6), H, "#8b7a63"); for (let k = 0; k < 8; k++) { const w = (k / 8) * 2 * PI + i, far = [q[0] + 3.3 * cos(w), q[1] + 3.3 * sin(w)], half = [q[0] + 1.8 * cos(w), q[1] + 1.8 * sin(w)], n = [-sin(w) * 0.55, cos(w) * 0.55], L = [half[0] - n[0], half[1] - n[1]], R = [half[0] + n[0], half[1] + n[1]], green = k % 2 ? "#5d8a3a" : "#4c7a33"; m.face([[...q, H], [...L, H + 0.7], [...R, H + 0.7]], green); m.face([[...L, H + 0.7], [...far, H - 0.9], [...R, H + 0.7]], green); m.face([[...R, H + 0.7], [...L, H + 0.7], [...q, H]], green); m.face([[...R, H + 0.7], [...far, H - 0.9], [...L, H + 0.7]], green); } }
  for (const [t, off, color] of [[150, -22, "#5a4a3a"], [185, -21, "#6b5846"]]) { const h = (half, long) => [to(t - long, off - half), to(t + long * 0.5, off - half), to(t + long, off), to(t + long * 0.5, off + half), to(t - long, off + half)]; m.solid(h(0.5, 2.6), -0.2, h(0.9, 3.1), 0.9, color, "#c9b48a"); }
  m.save("r5661081", "White Sand Beach", `Drawn in code by site/scripts/art/koh-chang.mjs. OpenStreetMap has the beach, more than 2 km long, and this is a stretch of about 310 m near its middle. The colors are estimated from ${photo("White Sand Beach, Koh Chang (3689528461).jpg")} and "1045 หาดทรายขาว อุทยานแห่งชาติหมู่เกาะช้าง.jpg" on Wikimedia Commons. Where the sunshades, palms and boats stand is made up.`);
}
