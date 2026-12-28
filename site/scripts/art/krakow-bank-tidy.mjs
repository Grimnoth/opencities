// Takes folds out of the ground below Wawel Castle. A piece that lies upside down between its neighbors runs the same way as each of them along all three sides, and its edge shows through the lawn as a thin pale line. Where only three pieces meet at one of its corners, one flat piece takes their place.
//   node site/scripts/art/krakow-bank-tidy.mjs      after krakow-bank-ground.mjs
import { readFileSync, writeFileSync } from "node:fs";

const url = new URL("../../../places/pl/krakow/place.json", import.meta.url), text = readFileSync(url, "utf8"), pits = JSON.parse(text).pits, pit = pits.find((p) => p.name === "Czerwieński Boulevard"), key = (c) => c.join(), at = new Map(), sides = new Map(), add = (m, k, t) => m.set(k, [...(m.get(k) ?? []), t]), side = (t, i) => `${key(t[i])}>${key(t[(i + 1) % 3])}`;
for (const t of pit.floor) t.forEach((c, i) => { add(at, key(c), t); add(sides, side(t, i), t); });
const turn = (a, b, c) => (b[1] - a[1]) * (c[0] - a[0]) - (c[1] - a[1]) * (b[0] - a[0]), rim = new Set(pit.edge.map(key)), gone = new Set(), whole = [];
for (const t of pit.floor) {
  if (gone.has(t) || t.some((_, i) => sides.get(side(t, i)).length < 2)) continue;
  const v = t.find((c) => at.get(key(c)).length === 3 && !rim.has(key(c.slice(0, 2)))); if (!v || at.get(key(v)).some((q) => gone.has(q))) continue;
  const fan = at.get(key(v)), ring = [...new Map(fan.flat().filter((c) => key(c) !== key(v)).map((c) => [key(c), c])).values()]; if (ring.length !== 3) continue;
  for (const q of fan) gone.add(q); whole.push(turn(...ring) > 0 ? ring : ring.reverse()); console.log(`folded corner at ${key(v)}`);
}
pit.floor = [...pit.floor.filter((t) => !gone.has(t)), ...whole]; writeFileSync(url, text.replace(/ {2}"pits": .*\n/, `  "pits": ${JSON.stringify(pits)},\n`)); console.log(`${whole.length} folds taken out, ${pit.floor.length} pieces left`);
