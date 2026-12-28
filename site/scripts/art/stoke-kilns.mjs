// The bottle kilns of Stoke-on-Trent: every one that OpenStreetMap marks, each as wide and as tall as the Environment Agency's laser scan has it.
// The scan has a point every meter, so the curve of a kiln comes from it, and the rim at the top, the iron bands and the color of the bricks are typical ones. Kilns that stand within 45 m of each other are one model.
//   node site/scripts/art/stoke-kilns.mjs places/gb/stoke-on-trent          puts them on the map
//   node site/scripts/art/stoke-kilns.mjs places/gb/stoke-on-trent --measure   reads the scan again into stoke-kilns.json
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { above, EMPTY } from "../../../packages/opencities/src/builder/england.mjs";
import { METERS } from "../../../packages/opencities/src/builder/geo.mjs";
import { addLandmark } from "../../../packages/opencities/src/builder/landmark.mjs";
import { overpass } from "../../../packages/opencities/src/builder/net.mjs";
import { glb, round, shape } from "./tools.mjs";

const { PI, cos, hypot, max, min, sqrt } = Math, [folder, again] = process.argv.slice(2);
const place = JSON.parse(readFileSync(join(folder, "place.json"), "utf8")), [lat0, lon0] = place.center, dLat = place.reach / METERS, dLon = dLat / cos((lat0 * PI) / 180), kx = METERS * cos((lat0 * PI) / 180);
// Old kilns are dark with soot, as in https://commons.wikimedia.org/wiki/File:Bottle_kiln_at_Middleport_Pottery,_Stoke-on-Trent_-_geograph.org.uk_-_6930647.jpg
const BRICKS = ["brick #67503f", "brick #6f4e40", "brick #5f4c42"], RIM = "brick #54443b", IRON = "metal #7c7a76", SOOT = "plain #2a2725";

/** Yards that visitors know by another name than the map gives the kiln. */
const NAMES = { w112078516: "Gladstone Pottery Museum" };

/** One kiln: where its axis stands, and its radius at every height, from the scan. */
async function measure(way) {
  const ring = way.geometry.slice(0, -1).map((q) => [(q.lon - lon0) * kx, (q.lat - lat0) * METERS]);
  const size = Math.abs(ring.reduce((s, [x, y], i) => { const [a, b] = ring[(i + 1) % ring.length]; return s + (x - ring[0][0]) * (b - ring[0][1]) - (a - ring[0][0]) * (y - ring[0][1]); }, 0)) / 2, foot = sqrt(size / PI);
  const mid = [0, 1].map((k) => (min(...ring.map((p) => p[k])) + max(...ring.map((p) => p[k]))) / 2), center = [lat0 + mid[1] / METERS, lon0 + mid[0] / kx], half = 14;
  // The last echo can fall down the open top, so the higher of the two counts.
  const [last, first] = [await above("last", center, half), await above("first", center, half)], n = last.n, up = (k) => max(last.up[k], first.up[k]) / 10, all = [];
  for (let k = 0; k < n * n; k++) if (last.up[k] !== EMPTY) all.push([(k % n) + 0.5 - half, half - Math.floor(k / n) - 0.5, up(k)]);
  // Outlines on the map can be 3 m off, so the axis is where the neck stands in the scan.
  let axis = [0, 0], spots, top;
  for (let i = 0; i < 4; i++) {
    spots = all.filter(([x, y]) => hypot(x - axis[0], y - axis[1]) < foot + 1);
    top = max(...spots.map((q) => q[2]));
    const high = spots.filter((q) => q[2] > top * 0.8);
    axis = [0, 1].map((k) => high.reduce((t, q) => t + q[k], 0) / high.length);
  }
  spots = all.filter(([x, y]) => hypot(x - axis[0], y - axis[1]) < foot + 0.8);
  for (const k of [0, 1]) mid[k] += axis[k];
  center[0] += axis[1] / METERS; center[1] += axis[0] / kx;
  const wide = [];
  for (let h = 1; h < top; h++) wide.push([h, sqrt(spots.filter((s) => s[2] >= h).length / PI)]);
  const short = (v) => Math.round(v * 100) / 100;
  return { id: `w${way.id}`, name: way.tags.name, center: center.map((v) => Math.round(v * 1e6) / 1e6), mid: mid.map(short), foot: short(foot), top, wide: wide.map(([h, r]) => [h, short(r)]) };
}

const kept = new URL("./stoke-kilns.json", import.meta.url);
if (again) {
  const box = [lat0 - dLat, lon0 - dLon, lat0 + dLat, lon0 + dLon].map((v) => v.toFixed(5)).join(","), list = [];
  for (const way of await overpass(`[out:json][timeout:120];way["kiln"="bottle_kiln"](${box});out tags geom;`)) list.push(await measure(way));
  writeFileSync(kept, `[\n${list.map((k) => JSON.stringify(k)).join(",\n")}\n]\n`);
}
// Anything under 8 m is a stump or a flue, and keeps the shape that the map gives it.
const kilns = JSON.parse(readFileSync(kept, "utf8")).filter((k) => k.top > 8);
// Twin kilns stand 4 m apart. Two outlines less than that apart are one kiln in the scan, so only the wider one is drawn.
for (const a of kilns) a.same = kilns.some((b) => b !== a && b.foot > a.foot && hypot(a.mid[0] - b.mid[0], a.mid[1] - b.mid[1]) < 3.8);

/** Kilns that stand close together, as they do around one potter's yard. */
const yards = [];
for (const k of kilns) { const near = yards.filter((y) => y.some((q) => hypot(q.mid[0] - k.mid[0], q.mid[1] - k.mid[1]) < 45)); for (const y of near) yards.splice(yards.indexOf(y), 1); yards.push([k, ...near.flat()]); }

/** The curve of a kiln, from the ground up: never wider higher up, and never wider than its outline on the map. Beside a wall the scan sees the neighbor's roof, so below half its height the curve only follows the outline. */
function curve({ foot, top, wide }) {
  const neck = max(0.75, min(foot * 0.42, wide.at(-1)?.[1] ?? 1)), list = [[-1.5, foot], [min(2.2, top * 0.2), foot]];
  let r = foot;
  for (const [h, seen] of wide) { if (h < top * 0.3 || h > top - 1) continue; const most = foot + (neck - foot) * max(0, (h / top - 0.3) / 0.7) ** 1.1 + 0.5; r = max(neck, min(r, seen, h > top * 0.5 ? seen : most)); list.push([h, r]); }
  // The scan's steps of one meter, smoothed.
  const even = list.map(([h, v], i) => (i < 2 || i === list.length - 1 ? [h, v] : [h, (list[i - 1][1] + 2 * v + list[i + 1][1]) / 4]));
  return { neck, list: [...even, [top - 0.7, neck]] };
}

const scratch = mkdtempSync(join(tmpdir(), "kilns-"));
for (const yard of yards) {
  yard.sort((a, b) => a.same - b.same || b.top - a.top);
  const [main] = yard, s = shape(), names = yard.map((k) => k.name).filter(Boolean);
  yard.forEach((k, i) => {
    if (k.same) return;
    const x = k.mid[0] - main.mid[0], z = main.mid[1] - k.mid[1], n = 40, { neck, list } = curve(k), brick = BRICKS[i % BRICKS.length], at = (h) => { for (let j = 1; j < list.length; j++) if (h <= list[j][0]) { const [a, b] = [list[j - 1], list[j]]; return a[1] + ((b[1] - a[1]) * (h - a[0])) / (b[0] - a[0]); } return neck; };
    s.skin(brick, list.map(([h, r]) => round(r, h, n, x, z)), { cap: false });
    // A thicker rim around the open top, with soot inside.
    s.skin(RIM, [[k.top - 0.7, neck], [k.top - 0.6, neck + 0.14], [k.top - 0.05, neck + 0.14], [k.top, neck + 0.06], [k.top, neck - 0.25]].map(([h, r]) => round(r, h, n, x, z)), { cap: false });
    s.skin(SOOT, [round(neck - 0.25, k.top, n, x, z), round(neck - 0.25, k.top - 0.6, n, x, z)]);
    // Iron bands hold the bricks together when the kiln heats up.
    for (let h = 2.4; h < k.top - 1.2; h += k.top / 7) { const r = at(h) + 0.05, q = at(h + 0.12) + 0.05; s.skin(IRON, [round(r - 0.06, h, n, x, z), round(r, h, n, x, z), round(q, h + 0.12, n, x, z), round(q - 0.06, h + 0.12, n, x, z)], { cap: false }); }
  });
  const file = join(scratch, `${main.id}.glb`);
  writeFileSync(file, glb({ sets: s.sets }));
  const name = yard.map((k) => NAMES[k.id]).find(Boolean) ?? names[0] ?? (yard.filter((k) => !k.same).length > 1 ? "Bottle kilns" : "Bottle kiln");
  await addLandmark(folder, file, {
    id: `kiln-${main.id}`, building: main.id, replaces: yard.slice(1).map((k) => k.id), name, by: "MrBigleg", at: main.center, license: "MIT",
    // Workshops stand between the kilns of one yard, and each keeps its own page.
    hollow: yard.filter((k) => !k.same).length > 1,
    source: "https://github.com/william-wei-zhu/opencities/blob/main/site/scripts/art/stoke-kilns.mjs", credit: "MrBigleg",
    notes: "Where each kiln stands is from OpenStreetMap, moved to the middle of its neck in the Environment Agency's laser scan. The scan has a point every meter and also gives the kiln's height and curve. The rim, the iron bands and the colors are estimated for every kiln from two photos of the one at Middleport Pottery: https://commons.wikimedia.org/wiki/File:Bottle_kiln_at_Middleport_Pottery,_Stoke-on-Trent_-_geograph.org.uk_-_6930647.jpg and https://commons.wikimedia.org/wiki/File:Bottle_Kiln_at_Middleport_Pottery_-_geograph.org.uk_-_5469772.jpg (both CC BY-SA 2.0)",
  }, console.log);
}
rmSync(scratch, { recursive: true });
console.log(`${kilns.filter((k) => !k.same).length} kilns in ${yards.length} yards, the tallest ${max(...kilns.map((k) => k.top))} m.`);
