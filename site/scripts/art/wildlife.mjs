// Chooses the birds and squirrels of every city from real sightings, and writes explore/wildlife-places.json.
// node --experimental-strip-types site/scripts/art/wildlife.mjs sightings.json
// sightings.json comes from sightings.mjs beside this file, which counts open records in GBIF around each city's middle.
import { existsSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { LOOKS } from "../../../packages/opencities/src/engine/explore/bird-looks.ts";
import { NAMES } from "../../../packages/opencities/src/engine/explore/bird-names.ts";

/** Birds that few people report but that live there all the same, with the page that says so. */
const ALSO = {
  // Barn owls are seen regularly and pueo rarely: https://dlnr.hawaii.gov/ecosystems/files/2013/09/pueo-fact-sheet_kaena.pdf, checked 2026-12-30
  "us/honolulu": ["barn-owl:8", "short-eared-owl:1"],
};
const { names, places, source, checked } = JSON.parse(readFileSync(process.argv[2], "utf8")), ids = new Map(Object.entries(NAMES).flatMap(([id, all]) => all.map((n) => [n.toLowerCase(), id])));
const SQUIRRELS = { "sciurus carolinensis": "gray", "sciurus griseus": "gray", "sciurus vulgaris": "red", "tamiasciurus hudsonicus": "red", "tamiasciurus douglasii": "red", "sciurus niger": "brown", "callosciurus erythraeus": "brown", "callosciurus notatus": "brown", "callosciurus finlaysonii": "brown", "callosciurus caniceps": "brown", "sciurus aberti": "gray" };
/** The most kinds in one city, and the least share of the commonest bird's records that a kind needs. */
const MOST = 40, LEAST = 0.012;
const wayOf = (id) => LOOKS[id]?.way ?? "chicken", out = {}, missing = new Map();
for (const [place, { birds, squirrels }] of Object.entries(places)) {
  const found = new Map();
  for (const [key, n] of birds.species) {
    const name = names[key]?.toLowerCase(), id = (name === "larus argentatus" ? (/^(us|ca|mx)\//.test(place) ? "american-herring-gull" : "herring-gull") : undefined) ?? ids.get(name) ?? ids.get(name?.split(" ").slice(0, 2).join(" "));
    if (id) found.set(id, (found.get(id) ?? 0) + n); else if (n > birds.all * 0.015) missing.set(names[key], [...(missing.get(names[key]) ?? []), place]);
  }
  // Too few records say little about which birds are common.
  if (birds.all < 200 || found.size < 6) continue;
  const list = [...found].sort((a, b) => b[1] - a[1]), top = list[0][1];
  // People write down rare birds more eagerly than pigeons, so counts are drawn together. Owls are seldom seen, but they are there.
  const kept = list.filter(([id, n], i) => (i < MOST && n > top * LEAST) || (wayOf(id) === "owl" && n > 4)).map(([id, n]) => `${id}:${Math.max(1, Math.round(60 * Math.sqrt(n / top)))}`);
  const [key, n] = (squirrels?.species ?? []).find(([k]) => SQUIRRELS[names[k]?.toLowerCase()]) ?? [];
  out[place] = { birds: kept.join(" "), ...(n >= 5 && { squirrel: SQUIRRELS[names[key].toLowerCase()] }) };
}
// A place without enough records, or one that is newer than the count, takes the birds of the nearest place that has them, within 100 km.
const root = new URL("../../../places/", import.meta.url), every = readdirSync(root, { withFileTypes: true }).filter((c) => c.isDirectory()).flatMap((c) => readdirSync(new URL(`${c.name}/`, root)).map((p) => `${c.name}/${p}`)).filter((p) => existsSync(new URL(`${p}/place.json`, root)));
// The maps that carry a city on, such as San Francisco's Ocean Beach, lie elsewhere.
const links = JSON.parse(readFileSync(new URL("../examples/links.json", root), "utf8")), folder = (p) => (links[p] ? new URL(`../${links[p]}/`, root) : new URL(`${p}/`, root));
every.push(...Object.keys(links));
// Owls are heard more than seen, so a city without records of one takes the owls of the nearest place that has some, within 300 km.
const at = Object.fromEntries([...new Set([...every, ...Object.keys(places)])].map((p) => { const { center: c } = JSON.parse(readFileSync(new URL("place.json", folder(p)), "utf8")); return [p, c.map((d) => (d * Math.PI) / 180)]; }));
const away = (a, b) => 6371 * Math.acos(Math.min(1, Math.sin(a[0]) * Math.sin(b[0]) + Math.cos(a[0]) * Math.cos(b[0]) * Math.cos(a[1] - b[1])));
const owls = Object.fromEntries(Object.entries(out).map(([p, { birds }]) => [p, birds.split(" ").filter((b) => wayOf(b.split(":")[0]) === "owl")])), hooting = Object.keys(owls).filter((p) => owls[p].length);
for (const p of Object.keys(out)) if (!owls[p].length) {
  const [near] = hooting.map((q) => [q, away(at[p], at[q])]).sort((a, b) => a[1] - b[1]);
  const more = ALSO[p] ?? (near && near[1] < 300 ? owls[near[0]] : []);
  if (more.length) out[p].birds += ` ${more.join(" ")}`;
}
const counted = Object.keys(out), without = [];
for (const p of every) if (!counted.includes(p)) {
  const [near] = counted.map((q) => [q, away(at[p], at[q])]).sort((a, b) => a[1] - b[1]);
  if (near[1] < 100) { out[p] = out[near[0]]; console.log(`${p} takes the birds of ${near[0]}, ${Math.round(near[1])} km away`); } else without.push(p);
}
const file = new URL("../../../packages/opencities/src/engine/explore/wildlife-places.json", import.meta.url);
writeFileSync(file, `{\n${Object.entries(out).sort(([a], [b]) => (a < b ? -1 : 1)).map(([p, v]) => `  ${JSON.stringify(p)}: ${JSON.stringify(v)}`).join(",\n")}\n}\n`);
console.log(`${Object.keys(out).length} of ${every.length} places, without ${without.join(", ") || "none"}, from ${source}, ${checked}`);
console.log("Common birds without a shape:", [...missing].sort((a, b) => b[1].length - a[1].length).slice(0, 60).map(([n, p]) => `${n} (${p.length}: ${p.slice(0, 2)})`).join("; ") || "none");
