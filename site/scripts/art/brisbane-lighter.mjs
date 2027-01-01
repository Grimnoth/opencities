// Run last, after the bridges, buildings and trees. See places/au/brisbane/LESSONS.md.
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import sharp from "sharp";
import { area, boxOf, insideOf, sites } from "../../../packages/opencities/src/builder/geo.mjs";

const folder = process.argv[2] ?? "places/au/brisbane", read = (name) => JSON.parse(readFileSync(join(folder, name), "utf8"));
if (read("place.json").id !== "au/brisbane") throw new Error("Expected the Brisbane map.");

const side = ([x, y], [a, b], [u, v]) => (a - x) * (v - y) - (b - y) * (u - x);
const overlap = (a, b, c, d) => Math.max(a, b) >= Math.min(c, d) && Math.max(c, d) >= Math.min(a, b);
// Include endpoints and collinear edges. Leave any doubtful outline alone.
const meet = (a, b, c, d) => overlap(a[0], b[0], c[0], d[0]) && overlap(a[1], b[1], c[1], d[1]) && side(a, b, c) * side(a, b, d) <= 0 && side(c, d, a) * side(c, d, b) <= 0;
const simple = (r) => !r.some((a, i) => r.some((b, j) => j > i + 1 && (i || j < r.length - 1) && meet(a, r[(i + 1) % r.length], b, r[(j + 1) % r.length])));

/** A satellite lawn inside a mapped park paints the same green twice. No point or edge may leave the park, even at an inlet. */
function uncovered(rings) {
  const plots = rings.map((r) => [...boxOf(r), r, Math.abs(area(r))]), index = sites(plots);
  for (const [west, south, east, north, park, size] of plots) {
    const inside = insideOf(park);
    let safe;
    index.mark(west, south, east, north, ([x, y, u, v, lawn, small]) => {
      if (x < west || y < south || u > east || v > north || small >= size || !lawn.every(inside)) return false;
      safe ??= simple(park);
      return safe && !park.some((p, i) => lawn.some((q, j) => meet(p, park.at(i - 1), q, lawn.at(j - 1))));
    });
  }
  return plots.filter((plot) => !index.blocked.has(plot)).map((plot) => plot[4]);
}

/** The satellite comes in squares. Remove their seams only where two lawns share a whole edge and the result is one simple outline, without holes. */
function joined(rings) {
  const edges = new Map(), key = (a, b) => `${a}:${b}`;
  // Walk from this corner to the one before it, omitting the shared side.
  const around = (r, i) => [...r.slice(i), ...r.slice(0, i)].slice(0, -1);
  for (const [i, original] of rings.entries()) {
    let r = original;
    for (let k = 0; k < r.length; k++) {
      const edge = key(r[k], r.at(k - 1)), j = edges.get(edge), q = rings[j];
      if (!q || r.length + q.length > 160) continue; // Keep triangulation cheap.
      const at = q.findIndex((p, n) => key(q.at(n - 1), p) === edge);
      if (at < 0) continue;
      const whole = [...around(r, k), ...around(q, at)];
      if (area(q) * area(r) <= 0 || !simple(whole) || area(whole) !== area(r) + area(q)) continue;
      rings[j] = null;
      rings[i] = r = whole;
      k = -1;
    }
    r.forEach((p, k) => edges.set(key(r.at(k - 1), p), i));
  }
  return rings.filter(Boolean);
}

const step = process.argv[3] ?? "both";
if (!["both", "lawns", "photos"].includes(step)) throw new Error("Choose lawns, photos or both.");
if (step !== "photos") {
  const scene = read("scene.json"), before = scene.green.length;
  let rings = scene.green.map((r) => Array.from({ length: r.length / 2 }, (_, i) => r.slice(i * 2, i * 2 + 2))), count;
  do {
    count = rings.length;
    rings = joined(uncovered(rings));
  } while (rings.length < count);
  scene.green = rings.map((r) => r.flat());
  if (before !== rings.length) writeFileSync(join(folder, "scene.json"), JSON.stringify(scene));
  console.log(`Brisbane lawns: ${before} outlines became ${rings.length}.`);
}

// Always start from the originals. The site makes its 512 px opening pictures from these phone versions.
if (step !== "lawns") for (const [name, width] of Object.entries({ near: 768, mid: 768, far: 1280 })) {
  await sharp(join(folder, `${name}.webp`)).resize(width).webp({ quality: 50, effort: 5 }).toFile(join(folder, `${name}-small.webp`));
}
