// Gives the homes and other small buildings of Draper their real roofs. The viewer puts a pitched roof only on small, plain, low outlines, so more than half of the homes here, with their wings and garages, came out flat like offices.
// It fits gables, hips and single slopes to the points of the public domain USGS 3DEP laser scans of 2023 and 2013, wing by wing, with the project's own `roofParts`. A home that is newer than the scans gets a hip at a usual pitch, which is an estimate.
// It moves those homes from `buildings` to `parts` in scene.json. Run it once, right after `npm run measure` and draper-level.mjs, and before any landmark goes on the map.
//   node site/scripts/art/draper-roofs.mjs
import { readFileSync, writeFileSync } from "node:fs";
import { availableParallelism } from "node:os";
import { isMainThread, parentPort, Worker, workerData } from "node:worker_threads";
import { roofParts } from "../../../packages/opencities/src/builder/gables.mjs";
import { EMPTY, readScan } from "../../../packages/opencities/src/builder/scan.mjs";

const { abs, ceil, floor, hypot, max, min, round, sin } = Math, folder = new URL("../../../places/us/draper/", import.meta.url), J = (f) => JSON.parse(readFileSync(new URL(f, folder), "utf8")), scene = J("scene.json"), facts = J("facts.json"), place = J("place.json"), { tiles } = JSON.parse(readFileSync(new URL("style.json", folder), "utf8"));
if (scene.parts.length > 5000) throw new Error("The homes have their roofs already. Start from the measured map.");
const half = round(place.reach * 1.05), n = half * 2, shared = (v) => { const o = new Int16Array(new SharedArrayBuffer(v.length * 2)); o.set(v); return o; }, open = async (name, more) => { const { roof, other, ground } = await readScan({ name }, place.center, half, more); return { roof: shared(roof), other: shared(other), ground: shared(ground) }; };
const [first, second] = isMainThread ? [await open("NV_USFSR4_2_D23"), await open("USGS_LPC_UT_Wasatch_L4_2013_LAS_2016", { fills: true })] : workerData.scans;
const roll = (id, k) => { let h = k * 7919; for (const c of id) h = (h * 31 + c.charCodeAt(0)) >>> 0; const v = sin(h % 100000) * 43758.5453; return v - floor(v); };
const NOT = /^(retail|commercial|industrial|warehouse|office|school|church|chapel|temple|place_of_worship|hospital|hotel|parking|garages|roof|carport|supermarket|stadium|greenhouse|hangar|college|university|fire_station|police|library|museum|aquarium|recreation|kindergarten|government|public|civic|transportation|train_station)$/;
/** The new roof of some buildings, one after another: their parts, or null for one that stays as it is. */
function fit(list) { const out = []; for (const b of list) out.push(one(b)); return out; }
function one(b) {
  const [id, up, ...f] = b, ring = []; for (let i = 0; i < f.length; i += 2) ring.push([f[i] / 2, f[i + 1] / 2]); let area = 0, long = 0, d = [1, 0]; ring.forEach((p, i) => { const q = ring[(i + 1) % ring.length], l = hypot(q[0] - p[0], q[1] - p[1]); area += p[0] * q[1] - q[0] * p[1]; if (l > long) [long, d] = [l, [(q[0] - p[0]) / l, (q[1] - p[1]) / l]]; }); area = abs(area) / 2;
  const use = facts[id]?.use ?? "", tall = up / 2; if (typeof id !== "string" || area < 45 || area > 900 || tall > 13 || tall < 3 || NOT.test(use) || (facts[id]?.name && !/house|residential|apartments|detached/.test(use))) return null;
  const xs = ring.map((p) => p[0]), ys = ring.map((p) => p[1]), box = [floor(min(...xs)), ceil(max(...xs)), floor(min(...ys)), ceil(max(...ys))], inside = (x, y) => { let t = false; for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) { const [ax, ay] = ring[i], [bx, by] = ring[j]; if (ay > y !== by > y && x < ax + ((bx - ax) * (y - ay)) / (by - ay)) t = !t; } return t; };
  const read = (s) => { const spots = []; let all = 0, bare = 0; for (let y = box[2]; y < box[3]; y++) for (let x = box[0]; x < box[1]; x++) { if (!inside(x + 0.5, y + 0.5)) continue; const k = (half - 1 - y) * n + x + half; if (k < 0 || k >= n * n) continue; all++; const v = s.roof[k] !== EMPTY ? s.roof[k] : s.other[k]; if (v !== EMPTY) spots.push([x + 0.5, y + 0.5, v / 10]); else if (s.ground[k] !== EMPTY) bare++; } return spots.length > all * 0.6 && bare < all * 0.25 ? spots : null; };
  const reach = (u) => { const v = ring.map((p) => p[0] * u[0] + p[1] * u[1]); return max(...v) - min(...v); }, l = reach(d), w = reach([-d[1], d[0]]), color = tiles[floor(roll(id, 3) * tiles.length)], narrow = min(l, w);
  let spots = read(first) ?? read(second);
  if (spots) {
    const h = spots.map((q) => q[2]).sort((p, q) => p - q), mid = h[h.length >> 1]; spots = spots.filter((q) => abs(q[2] - mid) < 6).map(([x, y, z]) => [x, y, z - mid + tall]);
    const parts = spots.length > 24 && roofParts(ring, spots, { most: area > 450 ? 6 : 5, typical: true });
    if (!parts || !parts.some((p) => p.kind)) return null;
    return parts.flatMap((p) => { const rise = p.kind ? min(p.rise, 5) : 0, top = max(2.6 + rise, p.eaves + p.rise), out = p.ring.map((q) => q.map((v) => round(v * 2))); return out.length < 3 ? [] : [[round(top * 2), 0, p.kind, round(rise * 2), round(p.turn), 0, "", color, 0, id, ...out.flat()]]; });
  }
  if (area < l * w * 0.62) return null;
  const rise = min(3.4, max(1.4, narrow * 0.2)); return [[round((tall + rise * 0.5) * 2), 0, 1, round(rise * 2), 0, 0, "", color, 0, id, ...f]];
}
if (!isMainThread) parentPort.postMessage(fit(workerData.list));
else {
  const crew = max(1, min(10, availableParallelism() - 4)), lists = Array.from({ length: crew }, (_, i) => scene.buildings.filter((_, k) => k % crew === i)), done = await Promise.all(lists.map((list) => new Promise((ok, no) => { const w = new Worker(new URL(import.meta.url), { workerData: { list, scans: [first, second] } }); w.once("message", ok); w.once("error", no); })));
  const keep = [], rows = []; let group = max(0, ...scene.parts.map((p) => p[8])) + 1, homes = 0; scene.buildings.forEach((b, k) => { const parts = done[k % crew][floor(k / crew)]; if (!parts?.length) return void keep.push(b); homes++; const g = group++; for (const p of parts) { p[8] = g; rows.push(p); } });
  // OpenStreetMap draws the aquarium in parts and says which are glass. The others are plain metal, so they get no typical windows.
  for (const p of scene.parts) if (p[9] === "w332357986" && !p[5]) p[5] = 3;
  scene.buildings = keep; scene.parts = [...scene.parts, ...rows]; writeFileSync(new URL("scene.json", folder), JSON.stringify(scene)); place.counts.sections = scene.parts.length; writeFileSync(new URL("place.json", folder), JSON.stringify(place, null, 2) + "\n"); console.log(`${homes} homes have ${rows.length} parts of roof now, and ${keep.length} other buildings stay as they are.`);
}
