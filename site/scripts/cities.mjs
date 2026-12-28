import { mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

/** Letters only, so "Buri Ram" is Buriram and "Qui Nhơn" is Quy Nhon. */
const plain = (s) => s.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase().replace(/[^\p{L}\p{N}]+/gu, "").replaceAll("y", "i");
const apart = ([a, b], [c, d]) => Math.hypot(a - c, (b - d) * Math.cos((a * Math.PI) / 180)) * 111.32;
/** Which of the world's cities are on the map: by their number at Wikidata, by the same name within 25 km, or by a name that begins with the other within 10 km, as in "Washington, DC". */
export function hereOf(world, places) {
  const here = {}, names = places.map((p) => ({ p, name: plain(p.name) })), numbers = new Map(places.filter((p) => p.wikidata).map((p) => [p.wikidata, p]));
  for (const [id, name, , , lat, lon] of world) { const n = plain(name), near = (km) => ({ p }) => apart([lat, lon], p.center) < km, p = numbers.get(id) ?? names.find((x) => x.name === n && near(25)(x))?.p ?? names.find((x) => (x.name.startsWith(n) || n.startsWith(x.name)) && near(10)(x))?.p; if (p) here[id] = { id: p.id, name: p.name, at: p.walk?.at ?? p.center }; }
  return here;
}
/** For each name that several cities share in a language: the nearest larger city with another name, which tells them apart. The largest cities come first in the list. */
export function nearestOf(world, own = new Map()) {
  const called = world.map(([id, name]) => own.get(id) ?? name), names = called.map(plain), count = new Map(), nearest = {};
  for (const n of called) count.set(n, (count.get(n) ?? 0) + 1);
  world.forEach(([id, , , , lat, lon], i) => {
    if (count.get(called[i]) < 2) return;
    let least = Infinity;
    for (let k = 0; k < i; k++) { if (names[k] === names[i]) continue; const [, , , , a, b] = world[k], far = Math.hypot(a - lat, (((b - lon + 540) % 360) - 180) * Math.cos((lat * Math.PI) / 180)); if (far < least) { least = far; nearest[id] = called[k]; } }
  });
  return nearest;
}
/** Sends the list of cities that people can ask for: one file for each language, without those that are here. `here.json` says where those are, for the emails. */
export function sendCities(from, to, places) {
  const read = (f) => JSON.parse(readFileSync(join(from, f), "utf8")), world = read("en.json"), here = hereOf(world, places), english = nearestOf(world), out = (rows) => rows.filter(([id]) => !here[id]);
  mkdirSync(to, { recursive: true });
  for (const f of readdirSync(from)) {
    let rows = read(f);
    if (f !== "also.json") {
      // The other languages only send a nearby city when it is called something else there than in English.
      const own = new Map(f === "en.json" ? [] : rows), nearest = f === "en.json" ? english : Object.fromEntries(Object.entries(nearestOf(world, own)).filter(([id, name]) => name !== english[id]));
      // A city without a name of its own in this language needs a line too, for the city near it.
      rows = f === "en.json" ? rows.map((c) => c.slice(0, 4)) : [...rows, ...world.filter(([id]) => nearest[id] && !own.has(id)).map((c) => c.slice(0, 2))];
      rows = rows.map((c) => (nearest[c[0]] ? [...c, nearest[c[0]]] : c));
    }
    writeFileSync(join(to, f), JSON.stringify(out(rows)));
  }
  writeFileSync(join(to, "here.json"), JSON.stringify(here));
}
