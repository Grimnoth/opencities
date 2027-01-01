// Which trees grow wild on a mountain. A map says where woods are and hardly ever which trees they are, so `woods` in place.json names them, from a source.
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { unpack } from "../engine/garden-kinds.mjs";
import { shapeIn, SHAPES, tallOf, USUAL, withShape } from "../engine/tree-shapes.mjs";
import { inside, project } from "./geo.mjs";
import { plantOf, shapeOf } from "./plants.mjs";

/** The usual trees of each region, for places whose own lists and the map don't name their trees. One shared list, so a new place gets them by itself. */
export const REGIONS = JSON.parse(readFileSync(new URL("../regional-trees.json", import.meta.url), "utf8")).regions;
/** Whether a spot, [latitude, longitude], lies inside a ring of them. */
const holds = (ring, [lat, lon]) => inside([lon, lat], ring.map(([a, b]) => [b, a]));
/** The region whose usual trees a place gets: the first in the list for its country and kind that holds its center. */
export const regionOf = (place, regions = REGIONS) => (Array.isArray(place?.center) ? regions.find((r) => r.country === place.country && (!r.kind || r.kind === place.kind) && holds(r.area, place.center)) ?? null : null);
/** The woods that a place plants: its own `woods` in place.json, or else its region's. */
export const woodsOf = (place, regions = REGIONS) => place?.woods ?? regionOf(place, regions)?.woods ?? null;
/** How many of a place's trees have no species, from trees.bin. */
export function unnamedIn(bytes) {
  let none = 0;
  for (let i = 4; i < bytes.length; i += 6) if (shapeIn(bytes.readInt16LE(i)) === USUAL) none++;
  return { none, all: bytes.length / 6 };
}

/** The same number between 0 and 1 for the same spot, every time. */
const lot = (x, y, n = 0) => { let h = Math.imul(x | 0, 374761393) ^ Math.imul(y | 0, 668265263) ^ Math.imul(n + 1, 2246822519); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
/** The same, but close spots get close numbers, so one kind of tree stands together. */
const patchy = (x, y, wide, n) => { const a = x / wide, b = y / wide, i = Math.floor(a), j = Math.floor(b), u = a - i, v = b - j, s = u * u * (3 - 2 * u), t = v * v * (3 - 2 * v); return (lot(i, j, n) * (1 - s) + lot(i + 1, j, n) * s) * (1 - t) + (lot(i, j + 1, n) * (1 - s) + lot(i + 1, j + 1, n) * s) * t; };

/** Reads a map's hills: height above the sea, slope as rise over run, and how far a spot stands above the ground around it, in meters. It takes half meters. */
export function lieOf({ half, across, low = 0, steps }) {
  let sum = 0;
  const up = Float32Array.from(steps, (s) => low + (sum += s) / 10), cell = (2 * half) / (across - 1), hold = (v) => Math.min(across - 1, Math.max(0, v));
  const at = (x, y) => { const c = Math.min(across - 1.001, Math.max(0, (x + half) / cell)), r = Math.min(across - 1.001, Math.max(0, (half - y) / cell)), i = Math.floor(c), j = Math.floor(r), u = c - i, v = r - j, k = hold(j) * across + hold(i); return (up[k] * (1 - u) + up[k + 1] * u) * (1 - v) + (up[k + across] * (1 - u) + up[k + across + 1] * u) * v; };
  return (hx, hy) => { const x = hx / 2, y = hy / 2, d = 15, w = 90, high = at(x, y); return { high, slope: Math.hypot(at(x + d, y) - at(x - d, y), at(x, y + d) - at(x, y - d)) / (2 * d), ridge: high - (at(x + w, y) + at(x - w, y) + at(x, y + w) + at(x, y - w)) / 4 }; };
}

/** Half chance and half patch, for a spot and the plant's place in its mix. */
const mixed = (x, y, i) => 0.55 * lot(x, y, i) + 0.45 * Math.min(1, Math.max(0, (patchy(x, y, 260, i) - 0.5) * 1.6 + 0.5));
/** How often that number is lower than a given one. It is seldom near 0 or 1, so without this a common plant would get twice its share and a rare one almost nothing. */
const SPREAD = Float64Array.from({ length: 20000 }, (_, i) => mixed(i * 131, i * 977, 0)).sort();
const rank = (v) => { let a = 0, b = SPREAD.length; while (a < b) { const m = (a + b) >> 1; if (SPREAD[m] < v) a = m + 1; else b = m; } return (a + 0.5) / (SPREAD.length + 1); };

/** Picks a plant for a spot, so each gets its share over the whole mountain, in patches. The one that `ridges` names is likelier on a ridge than in a hollow. */
export function pick(mix, x, y, ridge = 0, ridges) {
  const all = Object.entries(mix).map(([name, share]) => [name, share * (name === ridges ? Math.min(3, Math.max(0.3, 1 + ridge / 9)) : 1)]), sum = all.reduce((s, [, n]) => s + n, 0);
  let best = null, most = -Infinity;
  // The largest of these numbers falls on each name as often as its share says.
  all.forEach(([name, n], i) => { const k = Math.log(rank(mixed(x, y, i))) / (n / sum); if (k > most) [best, most] = [name, k]; });
  return best;
}

/** Whether a spot in half meters is on land, by the outlines of a map's shore. Everything is where the map has no sea. */
export function dryOf({ land = [], islands = [], inland }) {
  if (inland || !land.length) return () => true;
  const boxed = [...land, ...islands].map((r) => { const box = [Infinity, Infinity, -Infinity, -Infinity]; r.forEach((v, i) => { box[i % 2] = Math.min(box[i % 2], v); box[2 + (i % 2)] = Math.max(box[2 + (i % 2)], v); }); return [r, box]; });
  return (x, y) => boxed.some(([r, [w, s, e, n]]) => {
    if (x < w || x > e || y < s || y > n) return false;
    let within = false;
    for (let i = 0, j = r.length - 2; i < r.length; j = i, i += 2) if (r[i + 1] > y !== r[j + 1] > y && x < ((r[j] - r[i]) * (y - r[i + 1])) / (r[j + 1] - r[i + 1]) + r[i]) within = !within;
    return within;
  });
}

/** What is wrong with a place's `woods`, if anything. */
export function checkWoods(woods) {
  const wrong = [];
  if (!Array.isArray(woods)) return ["`woods` is a list."];
  woods.forEach((w, i) => {
    const say = (m) => wrong.push(`woods ${i + 1}: ${m}`), names = Object.entries(w.mix ?? {});
    if (!names.length) say("`mix` names each plant and its share, such as { \"Pinus densiflora\": 0.3 }.");
    for (const [name, share] of names) { if (!(share > 0 && share <= 1)) say(`the share of ${name} must be between 0 and 1.`); if (!plantOf(name)) say(`${name} isn't in the catalog of plants. Add it to packages/opencities/src/plants.`); }
    if (w.ridges && !w.mix?.[w.ridges]) say("`ridges` must be a plant in `mix`.");
    if (w.area && !(Array.isArray(w.area) && w.area.length > 2 && w.area.every((p) => p.length === 2 && p.every(Number.isFinite)))) say("`area` is a list of [latitude, longitude] corners.");
    if (w.scrub && !(w.area && w.scrub.apart >= 5 && w.scrub.tall?.length === 2)) say("`scrub` needs an `area`, `apart` of 5 meters or more, and `tall` with the lowest and the highest plant.");
    for (const [k, most] of [["light", 255], ["green", 2], ["share", 1]]) if (w.scrub?.[k] !== undefined && !(w.scrub[k] > 0 && w.scrub[k] <= most)) say(`\`${k}\` of \`scrub\` is a number from 0 to ${most}.`);
    const pages = [w.source ?? []].flat();
    if (!pages.length || !pages.every((u) => /^https:\/\//.test(u))) say("`source` is the page that names these plants, or a list of pages that name some of them each.");
    if (!/^\d{4}-\d{2}-\d{2}$/.test(w.checked ?? "")) say("`checked` is the date you looked.");
  });
  return wrong;
}

/** What is wrong with the shared list of regions, if anything. A region's woods take its trees by share, everywhere on the map. */
export function checkRegions(regions = REGIONS) {
  const wrong = [], seen = new Set();
  if (!Array.isArray(regions)) return ["regional-trees.json: `regions` is a list."];
  regions.forEach((r, i) => {
    const say = (m) => wrong.push(`regional-trees.json, region ${r?.id ?? i + 1}: ${m}`);
    if (!/^[a-z0-9-]+$/.test(r?.id ?? "") || seen.has(r.id)) say("needs an `id` of its own, such as th-north.");
    seen.add(r?.id);
    for (const k of ["name", "country", "about"]) if (typeof r?.[k] !== "string" || !r[k].trim()) say(`needs \`${k}\`.${k === "about" ? " Say there what is estimated, such as the shares." : ""}`);
    if (r?.kind !== undefined && !["city", "park"].includes(r.kind)) say("`kind` is city or park.");
    if (!(Array.isArray(r?.area) && r.area.length > 2 && r.area.every((p) => Array.isArray(p) && p.length === 2 && p.every(Number.isFinite)))) say("`area` is a list of [latitude, longitude] corners.");
    if (!Array.isArray(r?.woods) || !r.woods.length) return say("`woods` lists its plants, as `woods` in place.json does.");
    for (const m of checkWoods(r.woods)) say(m);
    // Bare rock and scrub need a place's own photos, so only its own place.json can ask for them.
    if (r.woods.some((w) => w.scrub || w.bare)) say("`scrub` and `bare` belong in a place's own `woods`.");
  });
  return wrong;
}

/** Whether a square picture, `half` meters to each side, shows leaves at a spot in half meters. */
async function greenAt(file, half) {
  const { default: sharp } = await import("sharp"), { data, info } = await sharp(file).removeAlpha().raw().toBuffer({ resolveWithObject: true }), n = info.width;
  return (x, y) => { const i = Math.floor(((x / 2 + half) / (2 * half)) * n), j = Math.floor(((half - y / 2) / (2 * half)) * n); if (i < 0 || j < 0 || i >= n || j >= n) return null; const k = (j * n + i) * 3, [r, g, b] = [data[k], data[k + 1], data[k + 2]]; return { green: g / Math.max(1, r, b), light: (r + g + b) / 3 }; };
}

/** Whether a spot, in half meters, is on outdoor stairs or within a meter of them. Without `stairs.json` none is. */
export function onStairs(file, to) {
  const cells = new Map(), cell = 40;
  for (const [, , line, wide = 2.2] of file?.flights ?? []) {
    const l = unpack(line).map(([lat, lon]) => to({ lat, lon })), far = Math.max(...[wide].flat()) + 2;
    for (let i = 1; i < l.length; i++) {
      const [a, b] = [l[i - 1], l[i]], low = [0, 1].map((k) => Math.floor((Math.min(a[k], b[k]) - far) / cell)), high = [0, 1].map((k) => Math.floor((Math.max(a[k], b[k]) + far) / cell));
      for (let x = low[0]; x <= high[0]; x++) for (let y = low[1]; y <= high[1]; y++) cells.set(`${x},${y}`, [...(cells.get(`${x},${y}`) ?? []), [a, b, far]]);
    }
  }
  return (x, y) => (cells.get(`${Math.floor(x / cell)},${Math.floor(y / cell)}`) ?? []).some(([[ax, ay], [bx, by], far]) => {
    const dx = bx - ax, dy = by - ay, t = Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy || 1)));
    return Math.hypot(x - ax - dx * t, y - ay - dy * t) < far;
  });
}

/** Gives the woods of a place their own plants: those that `woods` in its place.json names, or else those of its region in regional-trees.json. Trees that already have a shape, from a survey, a list or the map, stay as they are.
 * `npm run new` does this, after the trees that a place is known for. With `needed` false, a place without either is left alone. */
export async function plantWoods(folder, say = () => {}, { needed = true } = {}) {
  const read = (n) => JSON.parse(readFileSync(join(folder, n), "utf8")), place = read("place.json"), woods = woodsOf(place);
  if (!woods) { if (needed) throw new Error(`${folder}/place.json has no \`woods\`, and no region in packages/opencities/src/regional-trees.json holds it.`); return null; }
  const scene = read("scene.json"), bytes = readFileSync(join(folder, "trees.bin"));
  if (!place.woods) say(`Its trees are those of ${regionOf(place).name}, from regional-trees.json.`);
  const wrong = checkWoods(woods);
  if (wrong.length) throw new Error(wrong.join("\n"));
  const p = project(place.center), lie = scene.hills ? lieOf(scene.hills) : () => ({ high: 0, slope: 0, ridge: 0 }), counts = {};
  let rows = Array.from({ length: bytes.length / 6 }, (_, i) => [0, 2, 4].map((k) => bytes.readInt16LE(i * 6 + k)));
  const far = existsSync(join(folder, "beyond.webp")) && scene.beyond ? await greenAt(join(folder, "beyond.webp"), scene.beyond.half) : null;
  // Bushes keep off the stairs. A real tree may lean over them.
  const steps = onStairs(existsSync(join(folder, "stairs.json")) ? read("stairs.json") : null, p.exact), all = rows.length;
  rows = rows.filter(([x, y, n]) => tallOf(n) >= 30 || !steps(x, y));
  if (all > rows.length) say(`Took ${all - rows.length} bushes off the stairs.`);
  const minimum = place.woods ? 0 : -Infinity;
  for (const { mix, ridges, area, above = minimum, slope = 0, scrub, bare } of woods) {
    const ring = area?.map(([lat, lon]) => p.exact({ lat, lon })), here = (x, y) => (!ring || inside([x, y], ring)), before = rows.length;
    // Bare rock in the satellite's picture has no trees, or almost none.
    if (bare && far) rows = rows.filter(([x, y, n]) => shapeIn(n) !== USUAL || !here(x, y) || !(far(x, y)?.green < 1.03) || lie(x, y).slope < 0.2 || lie(x, y).high < above || lot(x, y, 77) < 0.12);
    if (before !== rows.length) say(`Took ${before - rows.length} trees off bare rock.`);
    if (scrub) {
      const photo = await greenAt(join(folder, "far.webp"), place.photos[2]), taken = new Set(rows.map(([x, y]) => `${Math.round(x / 2 / scrub.apart)},${Math.round(y / 2 / scrub.apart)}`)), [xs, ys] = [0, 1].map((k) => ring.map((c) => c[k])), step = scrub.apart * 2;
      // No bush grows inside a house, or in the sea at the foot of a cliff.
      const house = new Set(), dry = dryOf(scene), cell = 8, mark = (o) => { const xs = o.filter((_, i) => i % 2 === 0), ys = o.filter((_, i) => i % 2); for (let i = Math.floor(Math.min(...xs) / cell); i <= Math.max(...xs) / cell; i++) for (let j = Math.floor(Math.min(...ys) / cell); j <= Math.max(...ys) / cell; j++) house.add(`${i},${j}`); };
      for (const [, , ...o] of scene.buildings ?? []) mark(o);
      // On a square grid with every plant moved a little, wherever the photo shows dark leaves. Lawns are brighter.
      for (let y = Math.min(...ys); y < Math.max(...ys); y += step) for (let x = Math.min(...xs); x < Math.max(...xs); x += step) {
        const a = Math.round(x + (lot(x, y, 1) - 0.5) * step * 0.9), b = Math.round(y + (lot(x, y, 2) - 0.5) * step * 0.9), seen = photo(a, b);
        if (!here(a, b) || lie(a, b).high < above || lie(a, b).slope < slope || !seen || seen.green < (scrub.green ?? 1.01) || seen.light > (scrub.light ?? 105) || patchy(a, b, 90, 9) > (scrub.share ?? 1) || !dry(a, b) || steps(a, b) || house.has(`${Math.floor(a / cell)},${Math.floor(b / cell)}`) || taken.has(`${Math.round(a / 2 / scrub.apart)},${Math.round(b / 2 / scrub.apart)}`)) continue;
        rows.push([a, b, withShape(Math.round((scrub.tall[0] + (scrub.tall[1] - scrub.tall[0]) * lot(a, b, 3) ** 1.6) * 10), USUAL)]);
      }
      say(`Planted ${rows.length - before} plants of scrub where the photo shows leaves.`);
    }
    for (const row of rows) {
      const [x, y, n] = row;
      if (shapeIn(n) !== USUAL || !here(x, y)) continue;
      const l = lie(x, y);
      if (l.high < above || l.slope < slope) continue;
      const name = pick(mix, x, y, l.ridge, ridges);
      row[2] = withShape(tallOf(n), shapeOf(name));
      counts[name] = (counts[name] ?? 0) + 1;
    }
  }
  const out = Buffer.alloc(rows.length * 6);
  rows.forEach((r, i) => r.forEach((v, k) => out.writeInt16LE(v, i * 6 + k * 2)));
  writeFileSync(join(folder, "trees.bin"), out);
  say(`Named ${Object.values(counts).reduce((a, b) => a + b, 0)} of ${rows.length} trees. ${Object.entries(counts).map(([k, n]) => `${n} ${k} (${SHAPES[shapeOf(k)]})`).join(", ")}.`);
  return counts;
}
