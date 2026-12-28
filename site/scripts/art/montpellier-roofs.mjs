// Gives each tiled roof of Montpellier its own color, measured in IGN's aerial photo, instead of one of four typical ones. Run it again after `npm run new`:
//   node site/scripts/art/montpellier-roofs.mjs
import { readFileSync, writeFileSync } from "node:fs";
import sharp from "sharp";

const PLACE = new URL("../../../places/fr/montpellier/", import.meta.url).pathname, file = `${PLACE}scene.json`, scene = JSON.parse(readFileSync(file, "utf8")), { photos } = JSON.parse(readFileSync(`${PLACE}place.json`, "utf8"));
const shots = await Promise.all(["near", "mid", "far"].map(async (name, i) => ({ half: photos[i], ...(await sharp(`${PLACE}${name}.webp`).removeAlpha().raw().toBuffer({ resolveWithObject: true })) })));
const inside = ([x, y], r) => { let odd = false; for (let i = 0, j = r.length - 1; i < r.length; j = i++) if (r[i][1] > y !== r[j][1] > y && x < ((r[j][0] - r[i][0]) * (y - r[i][1])) / (r[j][1] - r[i][1]) + r[i][0]) odd = !odd; return odd; };
let done = 0;
for (const p of scene.parts) {
  // Roofs of the builder's own tiled kind, which nobody measured.
  if (p[2] !== 5 || !p[7]) continue;
  const flat = p.slice(10), ring = Array.from({ length: flat.length / 2 }, (_, i) => [flat[i * 2] / 2, flat[i * 2 + 1] / 2]), xs = ring.map((q) => q[0]), ys = ring.map((q) => q[1]), [x0, x1, y0, y1] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
  const { data, info, half } = shots.find((s) => Math.max(-x0, x1, -y0, y1) < s.half * 0.98) ?? shots[2], seen = [];
  for (let i = 0.5; i < 14; i++) for (let j = 0.5; j < 14; j++) {
    const q = [x0 + ((x1 - x0) * i) / 14, y0 + ((y1 - y0) * j) / 14], c = Math.floor((q[0] / half + 1) * 0.5 * info.width), r = Math.floor((1 - q[1] / half) * 0.5 * info.height);
    if (inside(q, ring) && c >= 0 && r >= 0 && c < info.width && r < info.height) { const k = (r * info.width + c) * 3; seen.push([data[k], data[k + 1], data[k + 2]]); }
  }
  if (seen.length < 5) continue;
  // The sunny half, because shade and courtyards aren't the roof's own color.
  seen.sort((a, b) => b[0] + b[1] + b[2] - a[0] - a[1] - a[2]);
  const lit = seen.slice(Math.floor(seen.length * 0.1), Math.ceil(seen.length * 0.6)), mean = [0, 1, 2].map((i) => lit.reduce((s, v) => s + v[i], 0) / lit.length), gray = (mean[0] + mean[1] + mean[2]) / 3;
  // The viewer takes a quarter of a recorded color's strength away, so it is put back first. Steps of 6 keep the file small.
  p[7] = `#${mean.map((v) => Math.max(0, Math.min(255, Math.round((gray + (v - gray) * 1.33) / 6) * 6)).toString(16).padStart(2, "0")).join("")}`;
  done++;
}
writeFileSync(file, JSON.stringify(scene));
console.log(`${done} roofs have the color of the photo.`);
