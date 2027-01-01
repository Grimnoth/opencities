// Takes out the benches that would stand on a railway. Run after rebuilding Brisbane, from the repository root:
//   node site/scripts/art/brisbane-benches.mjs
// A visitor's bench may move up to 3 m to find level ground. On a narrow platform beside a bank the nearest
// level ground can be the track. This places every bench near a track as the viewer does, and leaves those out.
import { readFileSync, writeFileSync } from "node:fs";
import { groundOf } from "../../../packages/opencities/src/engine/hills.ts";
import { footingOf } from "../../../packages/opencities/src/engine/footing.ts";
import { lineOf } from "../../../packages/opencities/src/engine/rails.ts";
import { worldOf } from "../../../packages/opencities/src/engine/explore/collide.ts";
import { furniturePlan, placeItem } from "../../../packages/opencities/src/engine/explore/furniture.ts";
import { roadsOf } from "../../../packages/opencities/src/engine/explore/roads.ts";
import { thingsOf } from "../../../packages/opencities/src/engine/explore/things.ts";

const place = process.argv[2] ?? "places/au/brisbane", text = (name) => readFileSync(`${place}/${name}.json`, "utf8"), read = (name) => JSON.parse(text(name));
const { center: [lat0, lon0] } = read("place"), scene = read("scene"), rails = read("rails"), { shops, paths: p } = read("street"), furniture = read("furniture");
const project = ([lat, lon]) => [(lon - lon0) * 111320 * Math.cos((lat0 * Math.PI) / 180), (lat0 - lat) * 111320];
/** The middle of a track, a bench's reach along the platform and half of a train. */
const CLOSE = 2.4, REACH = 3 + CLOSE;

const cells = new Map(), key = (x, z) => `${Math.floor(x / 20)} ${Math.floor(z / 20)}`;
for (const track of rails.tracks) {
  const line = lineOf(track, 1);
  for (let i = 1; i < line.length; i++) {
    const a = line[i - 1], b = line[i], long = Math.hypot(b.x - a.x, b.z - a.z), steps = Math.max(1, Math.ceil(long / 10));
    const own = new Set(); for (let s = 0; s <= steps; s++) own.add(key(a.x + ((b.x - a.x) * s) / steps, a.z + ((b.z - a.z) * s) / steps));
    for (const k of own) { if (!cells.has(k)) cells.set(k, []); cells.get(k).push([a, b]); }
  }
}
/** How far a spot is from the middle of the nearest track. */
function toTrack(x, z) {
  let best = Infinity;
  for (const u of [-20, 0, 20]) for (const v of [-20, 0, 20]) for (const [a, b] of cells.get(key(x + u, z + v)) ?? []) {
    const dx = b.x - a.x, dz = b.z - a.z, t = Math.max(0, Math.min(1, ((x - a.x) * dx + (z - a.z) * dz) / (dx * dx + dz * dz || 1)));
    best = Math.min(best, Math.hypot(x - a.x - dx * t, z - a.z - dz * t));
  }
  return best;
}

const near = furniture.spots.bench.filter(([, lat, lon]) => toTrack(...project([lat, lon])) < REACH);
const last = (work) => { let step; do step = work.next(); while (!step.done); return step.value; };
const roads = roadsOf(scene.roads), paths = { net: roadsOf([...p.walk, ...p.cycles, ...p.blue]), walks: p.walk.length }, footing = footingOf(rails);
const plan = furniturePlan(furniture, roads, project, scene, shops, false), world = worldOf([], groundOf(scene.hills), [], undefined, [], [], undefined, () => footing), things = thingsOf(world.ground, roads);
last(plan.index());
const out = new Set();
for (const [id, lat, lon] of near) {
  const [x, z] = project([lat, lon]);
  last(plan.prepare(x, z, 40));
  const item = plan.near(x, z, 1).find((i) => i.kind === "bench" && Math.hypot(i.x - x, i.z - z) < 0.1);
  const at = item && last(placeItem(item, world, roads, things, plan, paths));
  if (at && toTrack(at.x, at.z) < CLOSE) out.add(id);
}
// Each spot has a line of its own, so only those lines go.
const lines = text("furniture").split("\n").filter((l) => !out.has(/^\["([nwr]\d+)"/.exec(l)?.[1]));
const after = lines.join("\n").replace(/,(\s*\])/g, "$1");
JSON.parse(after);
if (out.size) writeFileSync(`${place}/furniture.json`, after);
console.log(`${near.length} benches near a track, ${out.size} taken out: ${[...out].join(" ")}`);
