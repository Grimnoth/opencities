// Colors and roofs for the ordinary houses in Stockholm's old town, written to places/se/stockholm/buildings. Then stockholm-details.mjs adds their cornices, doors, dormers and chimneys.
// Outlines and recorded heights are OpenStreetMap's. The color of each roof and each sunlit wall is read from one aerial photo: Arild Vågen's "Gamla stan February 2013 01.jpg" on Wikimedia Commons (CC BY-SA 3.0).
// CAMERA is where that photo was taken from. It was fitted to 19 points, such as corners of the palace and of houses along the quay, and lands within about 12 pixels, or 2 m, of them.
// Run with: node site/scripts/art/stockholm-houses.mjs, then npm run new for Stockholm. Files that exist are left alone, so delete the ones you want drawn again and run npm run new before this.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { groundFrom } from "../../../packages/opencities/src/builder/bridges.mjs";
import { project } from "../../../packages/opencities/src/builder/geo.mjs";
import { getJson } from "../../../packages/opencities/src/builder/net.mjs";

const sharp = createRequire(import.meta.url)("sharp"), { abs, cos, hypot, max, min, round, sin } = Math;
const PLACE = "places/se/stockholm", BY = "jgerell", PHOTO = "https://commons.wikimedia.org/wiki/File:Gamla_stan_February_2013_01.jpg", FILE = ".cache/stockholm-old-town.jpg", WHO = { "user-agent": "OpenCities-builder/1.0" };
/** East, north and up in meters from the middle of the map, then the turn, the tilt and the roll, how far it zooms, the middle of the lens, and how much it bends lines. */
const CAMERA = [278.86, -645.64, 295.81, -0.47937, 0.35306, 0.02997, 4143.07, 2673.85, 1038.29, 0.0219];
/** What a white wall in the sun looks like in the photo. */
const WHITE = [242, 222, 183], TRUE = [243, 243, 238];
const ROOF = { black: ["#3a3c3e", "#424547", "#35373a", "#4a4c4e"], red: "#a2453b", green: "#7fa08c" };
/** The towers and the big landmarks aren't drawn here, but they hide what stands behind them: [east, north, half the width, height]. */
const HIDE = [[-7, -236, 8, 62], [6, -230, 14, 24], [-95, -54, 7, 55], [-68, -47, 22, 24], [-53, -98, 21, 18]];

const json = (f) => JSON.parse(readFileSync(`${PLACE}/${f}`, "utf8")), place = json("place.json"), scene = json("scene.json"), facts = json("facts.json"), ground = groundFrom(scene.hills), map = project(place.center);
const own = new Set(["models"].flatMap((d) => scene.models.map((m) => json(`${d}/${m.name}.json`)).flatMap((m) => [m.building, ...(m.replaces ?? [])]))), skip = new Set([...own, ...(place.private ?? [])]);
const points = (f) => Array.from({ length: f.length / 2 }, (_, i) => [f[i * 2] / 2, f[i * 2 + 1] / 2]), middle = (r) => r.reduce((a, b) => [a[0] + b[0] / r.length, a[1] + b[1] / r.length], [0, 0]);
const inside = (r, [x, y]) => r.reduce((is, a, i) => { const b = r[(i + 1) % r.length]; return a[1] > y !== b[1] > y && x < ((b[0] - a[0]) * (y - a[1])) / (b[1] - a[1]) + a[0] ? !is : is; }, false);
const size = (r) => abs(r.reduce((n, p, i) => { const q = r[(i + 1) % r.length]; return n + p[0] * q[1] - q[0] * p[1]; }, 0) / 2), median = (l) => [...l].sort((a, b) => a - b)[l.length >> 1];

const all = [...scene.buildings.map(([id, h, ...r]) => ({ id, top: h / 2, base: 0, roof: 0, rise: 0, turn: 0, plain: true, ring: points(r) })), ...scene.parts.map((p) => ({ id: p[9], top: p[0] / 2, base: p[1] / 2, roof: p[2], rise: p[3] / 2, turn: p[4], look: p[5], wall: p[6], cover: p[7], ring: points(p.slice(10)) }))].map((b) => { const at = middle(b.ring); return { ...b, at, z: ground(at.map((v) => v * 2)) }; });
// The island of the old town.
const near = all.filter(({ at: [x, y] }) => x > -290 && x < 330 && y > -475 && y < 25), hiders = [...near, ...HIDE.map(([x, y, w, top]) => ({ top, z: ground([x * 2, y * 2]), at: [x, y], ring: [[x - w, y - w], [x + w, y - w], [x + w, y + w], [x - w, y + w]] }))];

const seen = ([x, y, z]) => {
  const [a, b, c, yaw, pitch, roll, f, u0, v0, k] = CAMERA, dx = x - a, dy = y - b, dz = z - c, r = dx * cos(yaw) - dy * sin(yaw), h = dx * sin(yaw) + dy * cos(yaw), d = h * cos(pitch) - dz * sin(pitch), u = h * sin(pitch) + dz * cos(pitch), p = (r * cos(roll) + u * sin(roll)) / d, q = (u * cos(roll) - r * sin(roll)) / d, m = 1 + k * (p * p + q * q);
  return [u0 + f * p * m, v0 - f * q * m];
};
if (!existsSync(FILE)) { const r = await fetch("https://commons.wikimedia.org/wiki/Special:FilePath/Gamla_stan_February_2013_01.jpg", { headers: WHO }); if (!r.ok) throw new Error(`Wikimedia Commons answered ${r.status}`); mkdirSync(".cache", { recursive: true }); writeFileSync(FILE, Buffer.from(await r.arrayBuffer())); }
const { data, info } = await sharp(FILE).raw().toBuffer({ resolveWithObject: true });
const pixel = (p) => { const [x, y] = seen(p).map(round); if (x < 0 || y < 0 || x >= info.width || y >= info.height) return null; const i = (y * info.width + x) * 3; return [data[i], data[i + 1], data[i + 2]]; };
/** Whether another building stands between a spot and the camera. */
const hidden = (p, self) => { const d = [0, 1, 2].map((j) => CAMERA[j] - p[j]), l = hypot(d[0], d[1]); for (let t = 1; t < 70; t += 1.5) { const q = [p[0] + (d[0] / l) * t, p[1] + (d[1] / l) * t], z = p[2] + (d[2] / l) * t; if (hiders.some((b) => b !== self && b.z + b.top > z + 0.5 && abs(b.at[0] - q[0]) < 60 && abs(b.at[1] - q[1]) < 60 && inside(b.ring, q))) return true; } return false; };
/** Which way a wall faces, or null if another house stands against it. */
const outward = (b, p, q, room = 1.5) => { const l = hypot(q[0] - p[0], q[1] - p[1]), m = [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2]; let n = [(q[1] - p[1]) / l, -(q[0] - p[0]) / l]; if (inside(b.ring, [m[0] + n[0] * 0.5, m[1] + n[1] * 0.5])) n = n.map((v) => -v); return near.some((o) => o !== b && o.id !== b.id && inside(o.ring, [m[0] + n[0] * room, m[1] + n[1] * room])) ? null : n; };
const walls = (b) => b.ring.map((p, i) => [p, b.ring[(i + 1) % b.ring.length]]).filter(([p, q]) => hypot(q[0] - p[0], q[1] - p[1]) > 3);

for (const b of near) {
  const xs = b.ring.map((p) => p[0]), ys = b.ring.map((p) => p[1]), roof = [];
  for (let x = min(...xs); x <= max(...xs); x += 1.1) for (let y = min(...ys); y <= max(...ys); y += 1.1) if (inside(b.ring, [x, y]) && !hidden([x, y, b.z + b.top], b)) { const v = pixel([x, y, b.z + b.top]); if (v) roof.push(v); }
  const share = (test) => roof.filter(test).length / roof.length;
  if (roof.length > 14) b.seen = share(([r, g, u]) => r > 70 && r > 1.55 * g && r > 1.5 * u) > 0.33 ? "red" : share(([r, g, u]) => g > 75 && g >= r * 0.98 && g > u * 1.12) > 0.38 ? "green" : "black";
  // The brightest half of the pixels leaves out the windows.
  let best = null;
  for (const [p, q] of walls(b)) {
    const n = outward(b, p, q), l = hypot(q[0] - p[0], q[1] - p[1]), list = []; if (!n || n[0] * (CAMERA[0] - p[0]) + n[1] * (CAMERA[1] - p[1]) < 0) continue;
    for (let t = 0.1; t <= 0.9; t += 0.6 / l) for (let z = b.top - 4.5; z >= max(3, b.top - 10); z -= 0.6) { const w = [p[0] + (q[0] - p[0]) * t + n[0] * 0.3, p[1] + (q[1] - p[1]) * t + n[1] * 0.3, b.z + z], v = hidden(w, b) ? null : pixel(w); if (v) list.push(v); }
    if (list.length < 25) continue;
    const half = list.sort((c, d) => d[0] + d[1] + d[2] - c[0] - c[1] - c[2]).slice(0, list.length >> 1), c = [0, 1, 2].map((j) => median(half.map((v) => v[j])));
    if (c[0] > 165 && c[0] + c[1] + c[2] > 330 && (!best || list.length > best.count)) best = { count: list.length, c };
  }
  // Haze turns far walls purple, so only colors that plaster or brick can have count: warm ones, and near whites.
  if (best) { const [r, g, u] = best.c.map((v, j) => min(232, max(60, round((v / WHITE[j]) * TRUE[j])))); if ((r - u > 26 && u <= g - 8) || (min(r, g, u) > 205 && u <= r && g <= r)) b.lit = `#${[r, g, u].map((v) => v.toString(16).padStart(2, "0")).join("")}`; }
}

// Names: the address on the map, or the nearest street.
const south = map.from([-430, -950]), north = map.from([660, 50]), osm = await getJson(`https://api.openstreetmap.org/api/0.6/map.json?bbox=${[south.lon, south.lat, north.lon, north.lat].map((v) => v.toFixed(5)).join()}`), nodes = new Map(osm.elements.filter((e) => e.type === "node").map((e) => [e.id, map.to(e).map((v) => v / 2)]));
const homes = osm.elements.filter((e) => e.type === "node" && e.tags?.["addr:street"] && e.tags["addr:housenumber"]).map((e) => ({ at: nodes.get(e.id), text: `${e.tags["addr:street"]} ${e.tags["addr:housenumber"]}` })), streets = osm.elements.filter((e) => e.type === "way" && e.tags?.highway && e.tags.name).flatMap((e) => e.nodes.slice(1).map((n, i) => ({ name: e.tags.name, a: nodes.get(e.nodes[i]), b: nodes.get(n) }))).filter((s) => s.a && s.b);
const apart = ([x, y], { a, b }) => { const l = (b[0] - a[0]) ** 2 + (b[1] - a[1]) ** 2, t = l ? max(0, min(1, ((x - a[0]) * (b[0] - a[0]) + (y - a[1]) * (b[1] - a[1])) / l)) : 0; return hypot(x - a[0] - t * (b[0] - a[0]), y - a[1] - t * (b[1] - a[1])); };
const nameOf = (b) => { const found = homes.filter((h) => inside(b.ring, h.at)).map((h) => h.text).sort((p, q) => p.localeCompare(q, "sv", { numeric: true }))[0]; if (facts[b.id]?.name || found) return facts[b.id]?.name ?? found; const s = streets.map((q) => [apart(b.at, q), q.name]).sort((p, q) => p[0] - q[0])[0]; return `House by ${s[1]}`; };

/** Heights that the builder guessed, because nobody recorded one. A house on a street gets the usual height of its recorded neighbors, and a low one in a yard stays low. */
const guessed = (b) => b.plain && (b.top < 9 || b.top === 11 || b.top === 14), far = (a, b) => hypot(a.at[0] - b.at[0], a.at[1] - b.at[1]), lit = near.filter((b) => b.lit), known = near.filter((b) => !guessed(b) && !b.base && b.top >= 10);
const onStreet = (b) => walls(b).some(([p, q]) => outward(b, p, q, 1.5) && streets.some((s) => apart([(p[0] + q[0]) / 2, (p[1] + q[1]) / 2], s) < 7));
const cm = (v) => round(v * 10) / 10, hash = (id) => [...id].reduce((n, c) => (n * 31 + c.charCodeAt(0)) >>> 0, 7), KINDS = ["flat", "pointed", "dome", "gable", "slope"], groups = Map.groupBy(near, (b) => b.id), count = { files: 0, roofs: 0, walls: 0, heights: 0 };
mkdirSync(`${PLACE}/buildings`, { recursive: true });
for (const [id, parts] of groups) {
  const file = `${PLACE}/buildings/${id}.json`, whole = parts.reduce((a, b) => (size(b.ring) > size(a.ring) ? b : a));
  // Sections can't have a mansard roof, so houses that have one on the map keep it. Sheds and stalls stay as they are too.
  if (skip.has(id) || existsSync(file) || parts.some((b) => b.roof > 4) || size(whole.ring) < 25 || facts[id]?.use === "roof") continue;
  const seed = hash(id), wall = parts.find((b) => b.wall)?.wall || parts.find((b) => b.lit)?.lit, sure = Boolean(wall), usual = lit.filter((b) => b.id !== id).sort((a, b) => far(a, whole) - far(b, whole)).slice(0, 9)[seed % 9].lit, cover = parts.find((b) => b.seen)?.seen, raised = guessed(whole) && onStreet(whole);
  const eave = raised ? median(known.filter((b) => b.id !== id).sort((a, b) => far(a, whole) - far(b, whole)).slice(0, 7).map((b) => b.top - b.rise)) : null;
  const sections = parts.map((b) => {
    const long = max(...walls(b).map(([p, q]) => hypot(q[0] - p[0], q[1] - p[1])), 1), deep = size(b.ring) / long, top = b === whole && eave ? eave : b.top, simple = b.roof === 0 && !b.base && b.ring.length <= 9 && deep > 3.5 && deep < 19 && top > 5, rise = simple ? cm(max(1.8, min(4.6, deep * 0.36))) : b.rise;
    const color = b.cover || (cover === "red" || cover === "green" ? ROOF[cover] : ROOF.black[seed % 4]);
    return { outline: b.ring.map((p) => { const q = map.from(p.map((v) => v * 2)); return [q.lat, q.lon].map((v) => round(v * 1e7) / 1e7); }), ...(b.base && { base: b.base }), top: cm(simple ? top + rise : top), ...(simple ? { roof: "gable", roofHeight: rise } : b.roof ? { roof: KINDS[b.roof], roofHeight: rise, ...(b.roof === 4 && { slopeToward: b.turn }), ...(b.roof === 3 && b.turn && { ridge: "short" }) } : {}), wall: b.wall || wall || usual, roofColor: color, windows: "separate" };
  });
  const notes = [
    "The outline is OpenStreetMap's.", raised ? "Nobody recorded a height, so it has the usual height of the houses around it." : guessed(whole) ? "Nobody recorded a height, so it is estimated." : "The height is from OpenStreetMap.", "The shape of the roof is typical for the old town.",
    parts.some((b) => b.wall) ? "The color of the walls is from OpenStreetMap." : sure ? "The color of the walls is read from an aerial photo." : "The walls can't be seen in the sun in the aerial photo, so their color is taken from a house nearby.", parts.some((b) => b.cover) ? "The color of the roof is from OpenStreetMap." : cover ? "The color of the roof is read from the aerial photo." : "The roof is hidden in the photo, so it is black, as most are.",
  ].join(" ");
  writeFileSync(file, `${JSON.stringify({ id, name: nameOf(whole), by: BY, shapeSources: [`https://www.openstreetmap.org/${id[0] === "r" ? "relation" : "way"}/${id.slice(1)}`, PHOTO], notes, sections }, null, 1)}\n`);
  count.files++; if (cover) count.roofs++; if (sure) count.walls++; if (raised) count.heights++;
}
console.log(`${count.files} houses drawn. Roofs read from the photo or the map: ${count.roofs}. Walls: ${count.walls}. Heights taken from neighbors: ${count.heights}.`);
