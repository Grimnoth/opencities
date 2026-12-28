// Details for the houses of Stockholm's old town: cornices, doors, dormers and chimneys, as extra sections in places/se/stockholm/buildings.
// It also writes the smaller palaces on and near Riddarholmen, with colors from the openly licensed photos listed in SOURCES.md.
// The spots of doors, dormers and chimneys are typical for the old town. They aren't measured, and each file says so.
// Run with: node site/scripts/art/stockholm-details.mjs, before and after stockholm-houses.mjs, then npm run new for Stockholm. It takes its own older details away first, so it can run again.
import { existsSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { project } from "../../../packages/opencities/src/builder/geo.mjs";

const { abs, cos, hypot, max, min, PI, round, sin } = Math, PLACE = "places/se/stockholm", BY = "jgerell", json = (f) => JSON.parse(readFileSync(`${PLACE}/${f}`, "utf8")), scene = json("scene.json"), facts = json("facts.json"), map = project(json("place.json").center), KINDS = ["flat", "pointed", "dome", "gable", "slope"];
const COMMONS = "https://commons.wikimedia.org/wiki/File:", cm = (v) => round(v * 100) / 100;
const latLon = (p) => { const q = map.from(p.map((v) => v * 2)); return [q.lat, q.lon].map((v) => round(v * 1e7) / 1e7); }, meters = ([lat, lon]) => map.to({ lat, lon }).map((v) => v / 2);
const points = (f) => Array.from({ length: f.length / 2 }, (_, i) => [f[i * 2] / 2, f[i * 2 + 1] / 2]), inside = (r, [x, y]) => r.reduce((is, a, i) => { const b = r[(i + 1) % r.length]; return a[1] > y !== b[1] > y && x < ((b[0] - a[0]) * (y - a[1])) / (b[1] - a[1]) + a[0] ? !is : is; }, false);
const parts = [...scene.buildings.map(([id, h, ...r]) => ({ id, top: h / 2, base: 0, roof: 0, rise: 0, turn: 0, ring: points(r) })), ...scene.parts.map((p) => ({ id: p[9], top: p[0] / 2, base: p[1] / 2, roof: p[2], rise: p[3] / 2, turn: p[4], ring: points(p.slice(10)) }))];

// ---------------------------------------------------------------- the smaller palaces
const RED = "#a2563f", BLACK = "#3a3c3e", GREEN = "#7aa390", PALACES = {
  w23841414: { wall: "#dd8f80", roof: GREEN, trim: "#d9d1c0", photo: "Stenbockska_palatset_torgsidan.jpg", corners: true },
  w23841408: { wall: "#e9cd86", roof: RED, trim: "#d6cfbf", photo: "Hessensteinska_palatset_september_2011a.jpg", corners: true },
  w16095343: { wall: "#e2ddd0", roof: "#57605f", trim: "#c9c3b3", photo: "Bonde_Palace_February_2007.jpg", corners: true },
  w108507572: { wall: "#ecd394", roof: BLACK, trim: "#d9d0b9", photo: "Riddarholmskyrkan_helikopter.JPG" },
  w108507606: { wall: "#efd6a6", roof: BLACK, trim: "#d9d0b9", photo: "Riddarholmskyrkan_helikopter.JPG" },
  w23841429: { wall: "#ecd394", roof: BLACK, trim: "#d9d0b9", photo: "Riddarholmskyrkan_helikopter.JPG" },
  w108507592: { wall: "#efd4a5", roof: BLACK, trim: "#d2c6ab", photo: "Wrangelska_palatset_Stockholm_2022-09-20_01.jpg" },
  w108507585: { wall: "#ebe6d8", roof: BLACK, trim: "#cfc8b6", photo: "Wrangelska_palatset_Stockholm_2022-09-20_01.jpg" },
  w23841351: { wall: "#dfa75c", roof: BLACK, trim: "#d3bf94", photo: "Riddarholmen_dec_2011.jpg" },
  w108507595: { wall: "#e8cf95", roof: BLACK, trim: "#d5cbb2", photo: "Stenbockska_palatset_torgsidan.jpg" },
  r21288970: { wall: "#ece8dd", roof: BLACK, trim: "#cfcabc", photo: "Riddarholmen_dec_2011.jpg" },
  r1552669: { wall: "#d39a58", roof: GREEN, trim: "#c9b48c", photo: "Kanslihuset_September_2014_07.jpg", top: 19, name: "Kanslihuset" },
  w23841358: { wall: "#dcc4ab", roof: BLACK, trim: "#cdbda6", photo: "Riddarholmen_dec_2011.jpg" },
  w34590001: { tower: true, photo: "Birger_jarls_torn_dec_2011b.jpg" },
};
const link = (id) => `https://www.openstreetmap.org/${id[0] === "r" ? "relation" : "way"}/${id.slice(1)}`, save = (o) => writeFileSync(`${PLACE}/buildings/${o.id}.json`, `${JSON.stringify(o, null, 1)}\n`);
const read = (id) => (existsSync(`${PLACE}/buildings/${id}.json`) ? json(`buildings/${id}.json`) : null);
for (const [id, o] of Object.entries(PALACES)) {
  const list = parts.filter((p) => p.id === id), old = read(id); if (!list.length || (old && old.by !== BY)) continue;
  let sections;
  if (o.tower) {
    // Birger Jarl's tower: a white drum with a round window in every second bay under the cornice, and a low copper dome.
    const c = [-566.3, -35.3], ring = (r) => Array.from({ length: 28 }, (_, i) => latLon([c[0] + r * cos((i / 28) * 2 * PI), c[1] + r * sin((i / 28) * 2 * PI)])), white = { wall: "#ece4d8", roofColor: "#ece4d8", windows: "none" };
    sections = [{ outline: ring(7), top: 17, ...white }, { outline: ring(7.2), base: 14.2, top: 14.6, ...white }, { outline: ring(7.35), base: 16.4, top: 17, ...white, wall: "#d8cdbd", roofColor: "#d8cdbd" }, { outline: ring(7.8), base: 17, top: 17.6, ...white, wall: "#d8cdbd", roofColor: "#d8cdbd" }, { outline: ring(7.2), base: 17.6, top: 19.5, roof: "dome", roofHeight: 1.8, wall: GREEN, roofColor: GREEN, windows: "none" }];
    const hole = (g, z0, z1, w) => { const d = [cos(g), sin(g)], n = [-d[1], d[0]], at = (r, t) => latLon([c[0] + d[0] * r + n[0] * t, c[1] + d[1] * r + n[1] * t]); sections.push({ outline: [at(6.7, -w / 2), at(7.07, -w / 2), at(7.07, w / 2), at(6.7, w / 2)], base: z0, top: z1, wall: "#4a565c", roofColor: "#4a565c", windows: "none" }); };
    for (let i = 0; i < 14; i++) hole(((i + 0.5) / 14) * 2 * PI, 15.1, 15.9, 0.8); for (let i = 0; i < 7; i++) { const g = ((i + 0.5) / 7) * 2 * PI; hole(g, 3, 4.2, 1.5); hole(g, 6.4, 8.2, 1); hole(g, 10.6, 12.4, 1); }
  } else sections = list.map((b) => { const top = o.top ?? b.top; return { outline: b.ring.map(latLon), ...(b.base && { base: b.base }), top, ...(b.roof > 4 && { roof: "pointed", roofHeight: min(b.rise, 3.4) }), ...(b.roof && b.roof < 5 && { roof: KINDS[b.roof], roofHeight: b.rise, ...(b.roof === 4 && { slopeToward: b.turn }), ...(b.roof === 3 && b.turn && { ridge: "short" }) }), wall: o.wall, roofColor: o.roof, windows: "separate" }; });
  save({ id, name: o.name ?? facts[id]?.name ?? "House", by: BY, shapeSources: [link(id), COMMONS + o.photo], notes: `The outline is OpenStreetMap's. ${o.top ? "The height is estimated from a photo." : "The height is from OpenStreetMap."} Colors are estimated from the photo.`, sections });
}

// ---------------------------------------------------------------- what every house gets
// These pieces load with the city, so each house gets only what shows most: one cornice on each wall, dormers, chimneys and a door.
const hash = (id) => [...id].reduce((n, c) => (n * 31 + c.charCodeAt(0)) >>> 0, 7), OLD = "Cornices, the stone foot, the ground floor, doors, dormers and chimneys are typical for the old town, not measured.", ADDED = "Cornices, doors, dormers and chimneys are typical for the old town, not measured.";
const mix = (a, b, t) => `#${[1, 3, 5].map((i) => round(parseInt(a.slice(i, i + 2), 16) * (1 - t) + parseInt(b.slice(i, i + 2), 16) * t).toString(16).padStart(2, "0")).join("")}`;
let files = 0, extra = 0;
const houses = readdirSync(`${PLACE}/buildings`).map((f) => json(`buildings/${f}`)).filter((h) => h.by === BY && h.sections?.length && h.shapeSources?.[0] === link(h.id)).filter((h) => { const [x, y] = meters(h.sections[0].outline[0]); return x > -640 && x < 340 && y > -480 && y < 90; });
for (const h of houses) {
  const o = PALACES[h.id] ?? {}; if (o.tower) continue;
  const seed = hash(h.id), base = h.sections.filter((s) => s.windows === "separate" && !s.detail && (s.base ?? 0) < 3 && !(s.top <= 3.4 && s.outline.length === 4 && h.sections.length > 3)), all = h.sections.filter((s) => s.windows !== "none" && s.windows !== "auto"), own = all.map((s) => ({ s, ring: s.outline.map(meters), eave: s.top - (s.roofHeight ?? 0) })), more = [];
  const others = parts.filter((p) => p.id !== h.id && abs(p.ring[0][0] - own[0].ring[0][0]) < 120 && abs(p.ring[0][1] - own[0].ring[0][1]) < 120);
  const wall = own[0].s.wall, trim = o.trim ?? mix(wall, "#e4dccb", 0.6);
  /** A block against a wall: from t0 to t1 along it, and from o0 to o1 meters out. */
  const strip = (p, d, n, t0, t1, o0, o1, z0, z1, color, lid = color) => { if (z1 - z0 < 0.05) return; const at = (t, q) => latLon([p[0] + d[0] * t + n[0] * q, p[1] + d[1] * t + n[1] * q]); more.push({ outline: [at(t0, o0), at(t0, o1), at(t1, o1), at(t1, o0)], ...(z0 > 0 && { base: cm(z0) }), top: cm(z1), wall: color, roofColor: lid, windows: "none" }); };
  let door = null;
  for (const b of own) {
    if (b.eave < 5 || b.s.base > 3) continue;
    b.ring.forEach((p, i) => {
      const q = b.ring[(i + 1) % b.ring.length], l = hypot(q[0] - p[0], q[1] - p[1]); if (l < 2.4) return;
      const d = [(q[0] - p[0]) / l, (q[1] - p[1]) / l], m = [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2]; let n = [d[1], -d[0]]; if (inside(b.ring, [m[0] + n[0] * 0.4, m[1] + n[1] * 0.4])) n = [-n[0], -n[1]];
      // Only walls with open air in front, all along.
      const free = [0.12, 0.5, 0.88].every((t) => [0.6, 2].every((r) => { const w = [p[0] + (q[0] - p[0]) * t + n[0] * r, p[1] + (q[1] - p[1]) * t + n[1] * r]; return !others.some((x) => x.top > 4 && inside(x.ring, w)) && !own.some((x) => x !== b && inside(x.ring, w)); })); if (!free) return;
      // Cornices turn the corner, but stop where the next house begins, so two never lie in the same place.
      const shared = (t) => others.some((x) => [-0.3, 0.2].some((v) => inside(x.ring, [p[0] + d[0] * t + n[0] * v, p[1] + d[1] * t + n[1] * v]))), s0 = shared(-0.4), s1 = shared(l + 0.4), ends = (o) => [s0 ? 0.02 : -o, s1 ? l - 0.02 : l + o];
      if (l > 4) strip(p, d, n, ...ends(0.34), -0.05, 0.34, b.eave - 0.55, b.eave - 0.02, trim, own[0].s.roofColor);
      if (o.corners && b.eave > 9) { for (const t of [0.02, l - 0.82]) strip(p, d, n, t, t + 0.8, -0.05, 0.12, 0.7, b.eave - 0.75, trim); strip(p, d, n, ...ends(0.16), -0.05, 0.16, b.eave * 0.5, b.eave * 0.5 + 0.3, trim); }
      if (l > 5 && b.eave > 7 && (!door || l > door.l)) door = { p, d, n, l };
      // Dormers stand on long roofs that slope toward this wall.
      const deep = b.s.roofHeight >= 2.4 && b.s.roof !== "slope" && b.s.roof !== "dome", xs = b.ring.map((r) => (r[0] - p[0]) * n[0] + (r[1] - p[1]) * n[1]), back = -min(...xs), along = b.ring.map((r) => (r[0] - p[0]) * d[0] + (r[1] - p[1]) * d[1]), whole = max(...along) - min(...along);
      if (deep && l > 7 && l > whole * 0.6 && back < whole * 1.05 && back > 6 && b.ring.length < 12) { const slope = b.s.roofHeight / (back / 2), k = Math.floor((l - 2) / (3.6 + (seed % 3) * 0.7)), z = b.eave + 0.9 * slope; if (slope < 1.6) for (let j = 0; j < min(k, 7); j++) { const t = 1 + ((l - 2) * (j + 0.5)) / k, h1 = min(1.5, b.s.roofHeight * 0.7); strip(p, d, n, t - 0.65, t + 0.65, -0.9 - h1 / slope, -0.9, z - 0.3, z + h1, mix(b.s.roofColor, "#5b6a72", 0.6), b.s.roofColor); } }
    });
    // Chimneys near the ridge.
    if (b.s.roofHeight > 1.5 && b.s.roof !== "dome") {
      const long = b.ring.map((p, i) => { const q = b.ring[(i + 1) % b.ring.length]; return [hypot(q[0] - p[0], q[1] - p[1]), p, q]; }).sort((a, c) => c[0] - a[0])[0], d = [(long[2][0] - long[1][0]) / long[0], (long[2][1] - long[1][1]) / long[0]], c = b.ring.reduce((a, p) => [a[0] + p[0] / b.ring.length, a[1] + p[1] / b.ring.length], [0, 0]), n = [d[1], -d[0]], k = long[0] > 22 ? 3 : long[0] > 10 ? 2 : 1, paint = o.trim ?? ["#4a4644", "#b7ab98", "#8e6a58"][seed % 3];
      for (let j = 0; j < k; j++) { const t = k === 1 ? long[0] * 0.18 : ((j + 0.5) / k - 0.5) * long[0] * 0.8, side = ((seed >> j) % 2 ? 1 : -1) * 0.9, at = [c[0] + d[0] * t + n[0] * side, c[1] + d[1] * t + n[1] * side]; if (![[-1, -1], [1, 1], [-1, 1], [1, -1]].every(([a, e]) => inside(b.ring, [at[0] + d[0] * a + n[0] * e, at[1] + d[1] * a + n[1] * e]))) continue; strip(at, d, n, -0.75, 0.75, -0.42, 0.42, b.eave + b.s.roofHeight * 0.4, b.s.top + 1.1, paint, "#2f3133"); }
    }
  }
  if (door) { const { p, d, n, l } = door, t = l * (seed % 2 ? 0.5 : 0.32), wood = ["#4b3526", "#2f4a3f", "#5a2f28", "#39424a"][seed % 4]; strip(p, d, n, t - 0.75, t + 0.75, -0.05, 0.2, 0, 2.8, wood); }
  h.sections = [...all, ...more]; h.notes = h.notes.replace(` ${OLD}`, "").replace(` ${ADDED}`, "") + (more.length ? ` ${ADDED}` : ""); save(h); files++; extra += more.length; void base;
}
console.log(`${files} houses got ${extra} details.`);
