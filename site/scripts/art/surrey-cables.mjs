// Hangs the cables of the Port Mann Bridge and the Riverview Bridge in Surrey from the road beside them.
// Usage, from the main folder, after every `npm run new` for Surrey: node site/scripts/art/surrey-cables.mjs
// The builder gives a cable of a bridge with one tower the height of the nearest corner of any raised road. A straight road has few corners, so under Riverview that was often the low railway bridge beside it.
import { readdirSync, readFileSync, writeFileSync } from "node:fs";
import { project } from "../../../packages/opencities/src/builder/geo.mjs";

const { abs, hypot, max, min, round } = Math;
const folder = "places/ca/surrey/", read = (f) => JSON.parse(readFileSync(folder + f, "utf8"));
const place = read("place.json"), scene = read("scene.json"), { to } = project(place.center);
const bridges = readdirSync(`${folder}bridges`).map((f) => read(`bridges/${f}`)).filter((b) => b.type === "stayed" && b.towers.length === 1).map((b) => ({ name: b.name, deck: b.deck, reach: b.width + 40, tower: to({ lat: b.towers[0].at[0], lon: b.towers[0].at[1] }), ends: b.ends.map(([lat, lon]) => to({ lat, lon })) }));
/** How far a spot is from a line, and how far along it the nearest point is. All spots here are in half meters. */
const beside = (x, y, [ax, ay], [bx, by]) => { const dx = bx - ax, dy = by - ay, t = max(0, min(1, ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy || 1))); return [hypot(ax + dx * t - x, ay + dy * t - y), t]; };
/** The height, in half meters, of the high road beside a spot. A road far below the bridge's own is another one. */
function road(x, y, deck) {
  let best = [60, null];
  for (const [, ...f] of scene.decks) for (let i = 0; i + 5 < f.length; i += 3) { const [off, t] = beside(x, y, f.slice(i, i + 2), f.slice(i + 3, i + 5)), up = f[i + 2] + (f[i + 5] - f[i + 2]) * t; if (off < best[0] && up > deck * 2 - 40) best = [off, up]; }
  return best[1];
}
for (const b of bridges) {
  let n = 0, most = 0;
  for (const beam of scene.beams) {
    const [, thick, x, y, z] = beam;
    // Only cables are this thin. Those of the bridge's other tower belong to its other file.
    if (thick !== 0.16 || !b.ends.some((e) => beside(x, y, b.tower, e)[0] < b.reach)) continue;
    const up = road(x, y, b.deck);
    if (up === null) throw new Error(`${b.name} has a cable with no road beside it`);
    beam[4] = round(up * 10) / 10; n++; most = max(most, abs(beam[4] - z) / 2);
  }
  console.log(`${b.name}: ${n} cables, moved by up to ${most.toFixed(1)} m.`);
}
writeFileSync(`${folder}scene.json`, JSON.stringify(scene));
