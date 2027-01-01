// The lit top of the Empire State Building: lights.json in places/us/new-york.
//   BY=your-github-username node site/scripts/art/new-york-lights.mjs
// Floodlight on the walls from the 72nd floor up, the mast and the antenna, and the sparkle at the start of each hour. Where the walls stand comes from the map's own 3D model.
import { readFileSync, writeFileSync } from "node:fs";
import { project } from "../../../packages/opencities/src/builder/geo.mjs";

const by = process.env.BY, n = (v, k) => Math.round(v * k) / k;
if (!by) throw new Error("Say whose work this is: BY=your-github-username node site/scripts/art/new-york-lights.mjs");
const folder = new URL("../../../places/us/new-york/", import.meta.url), read = (f) => JSON.parse(readFileSync(new URL(f, folder), "utf8"));
const model = read("models/empire-state-building.json"), { from } = project(model.at);
const spot = ([x, y]) => { const { lat, lon } = from([x * 2, y * 2]); return [n(lat, 1e7), n(lon, 1e7)]; };

// The model's corners in meters: east, up and north of its spot.
const corners = [];
for (let i = 0, p = [0, 0, 0]; i < model.corners.length; i += 3) corners.push(p = p.map((v, k) => v + model.corners[i + k] / 10));
/** Where the model's walls stand at a height, as short lines. */
const cut = (up, color) => model.faces.filter((f) => !color || f[0] === color).flatMap(([, , ...t]) => Array.from({ length: t.length / 3 }, (_, i) => {
  const three = t.slice(i * 3, i * 3 + 3).map((k) => corners[k]), ends = [];
  three.forEach((a, k) => { const b = three[(k + 1) % 3]; if ((a[1] - up) * (b[1] - up) < 0) { const s = (up - a[1]) / (b[1] - a[1]); ends.push([a[0] + (b[0] - a[0]) * s, a[2] + (b[2] - a[2]) * s]); } });
  return ends;
}).filter((e) => e.length === 2));

/** How far east of the model's spot the mast stands, in meters. How far Manhattan's streets are turned from north, and so the building's walls. */
const MIDDLE = 8.2, TURN = (29 * Math.PI) / 180, turned = ([x, y], a) => [x * Math.cos(a) - y * Math.sin(a), x * Math.sin(a) + y * Math.cos(a)];
/** The outline of the wings and the middle between them, which stands a little farther in: straight along the streets, with a corner at each step. */
function stepped(up) {
  const lines = cut(up).map((l) => l.map((p) => turned(p, TURN))), xs = lines.flat().map((p) => p[0]), [x0, x1] = [Math.min(...xs), Math.max(...xs)], runs = [], EVERY = 0.25;
  for (let x = x0 + EVERY / 2; x < x1; x += EVERY) {
    const ys = lines.flatMap(([a, b]) => ((a[0] - x) * (b[0] - x) < 0 ? [a[1] + ((b[1] - a[1]) * (x - a[0])) / (b[0] - a[0])] : [])), low = Math.min(...ys), high = Math.max(...ys), last = runs.at(-1);
    if (!ys.length) continue;
    if (last && Math.abs(last.low - low) < 0.6 && Math.abs(last.high - high) < 0.6) last.to = x + EVERY / 2; else runs.push({ from: last ? x - EVERY / 2 : x0, to: x + EVERY / 2, low, high });
  }
  runs.at(-1).to = x1;
  return [...runs.flatMap((r) => [[r.from, r.low], [r.to, r.low]]), ...runs.toReversed().flatMap((r) => [[r.to, r.high], [r.from, r.high]])].map((p) => turned(p, -TURN));
}
/** The outline around some lines, without corners that go inward. */
function round(lines) {
  const p = lines.flat().sort((a, b) => a[0] - b[0] || a[1] - b[1]), half = (list) => list.reduce((h, q) => { while (h.length > 1 && (h.at(-1)[0] - h.at(-2)[0]) * (q[1] - h.at(-2)[1]) - (h.at(-1)[1] - h.at(-2)[1]) * (q[0] - h.at(-2)[0]) <= 0) h.pop(); return [...h, q]; }, []);
  return [...half(p).slice(0, -1), ...half(p.toReversed()).slice(0, -1)];
}

// Each lit part: from and to which height, where to measure its outline, and how strongly it is lit. The steps are the model's own.
const WHITE = "#eef3ff", GLASS = "#436178", METAL = "#ced2d0", wide = (ring) => Math.max(...ring.map((p) => p[0])) - Math.min(...ring.map((p) => p[0]));
// The steps between the top floor and the mast.
const steps = [];
for (let up = 322; up < 334; up += 0.25) { const ring = round(cut(up + 0.125)), last = steps.at(-1); if (last && Math.abs(wide(last[2]) - wide(ring)) < 0.3) last[1] = up + 0.25; else steps.push([up, up + 0.25, ring, 0.7]); }
// The four wings that lean on the mast. Each is a few posts side by side.
const wings = [[335, 349, 340], [349, 353, 351], [353, 357, 355]].flatMap(([base, top, up]) => [0, 1, 2, 3].flatMap((side) => {
  const own = cut(up, METAL).filter(([a, b]) => { const [x, y] = turned([(a[0] + b[0]) / 2 - MIDDLE, (a[1] + b[1]) / 2], TURN); return Math.floor(((Math.atan2(y, x) / Math.PI) * 2 + 4.5) % 4) === side; });
  return own.length ? [[base, top, round(own), 0.8]] : [];
}));
const parts = [
  [264.2, 297.9, stepped(275), 0.42], [298.2, 313.4, stepped(306), 0.5], [313.7, 320, stepped(318), 0.6], ...steps,
  [335, 357, round(cut(345, GLASS)), 0.7], ...wings, [357, 381, round(cut(365, GLASS)), 0.8], [381, 388, round(cut(386)), 0.9],
  [388, 401, round(cut(395)), 0.9], [401, 415, round(cut(408)), 0.9], [415, 432.5, round(cut(424)), 0.9],
];
const washes = parts.map(([base, top, ring, strength]) => ({ outline: ring.map(spot), base, top, color: WHITE, strength, look: "light" }));

// The sparkle: a lamp every 3 meters on the same walls.
const at = [];
for (const [base, top, ring] of parts) for (let up = base + 1.5, row = 0; up < top; up += 3, row++) {
  let left = (row % 2) * 1.5;
  ring.forEach((a, i) => { const b = ring[(i + 1) % ring.length], d = Math.hypot(b[0] - a[0], b[1] - a[1]); for (; left < d; left += 3) { const x = a[0] + ((b[0] - a[0]) * left) / d, y = a[1] + ((b[1] - a[1]) * left) / d, out = [x - MIDDLE, y].map((v) => v / Math.hypot(x - MIDDLE, y)); at.push([...spot([x + out[0] * 0.8, y + out[1] * 0.8]), n(up, 10)]); } left -= d; });
}
writeFileSync(new URL("lights.json", folder), JSON.stringify({
  by,
  sources: ["https://www.esbnyc.com/about/tower-lights", "https://prnewswire.com/news-releases/empire-state-building-to-sparkle-at-the-top-of-every-hour-300611741.html"],
  notes: "The top of the Empire State Building is lit from sunset, and sparkles for the first five minutes of every hour until 2 a.m. The building changes its colors from night to night. Here it is always white. How strongly each part is lit and where the lamps of the sparkle sit are estimates.",
  washes, bulbs: [{ at, colors: ["#ffffff"], size: 1.7, flash: 5 }],
}));
console.log(`${washes.length} lit walls and ${at.length} lamps that sparkle`, parts.map((p) => p[2].length).join(" "));
