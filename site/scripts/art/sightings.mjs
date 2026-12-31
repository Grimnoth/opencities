// Which birds and squirrels people have seen in each place, from GBIF's open sightings (CC0 and CC BY only).
// node site/scripts/art/sightings.mjs OUT_FILE [us/boston ...]
// It only reads. Give no place to ask for all of them. It keeps what it has, so run it again if it stops.
import { existsSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

const [out, ...only] = process.argv.slice(2);
if (!out) throw new Error("Say which file to write.");
const root = fileURLToPath(new URL("../../../places/", import.meta.url));
const API = "https://api.gbif.org/v1", FROM = 2016, TO = 2026;
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

async function ask(path) {
  for (let i = 0; ; i++) {
    const answer = await fetch(API + path, { headers: { "User-Agent": "opencities-sightings" }, signal: AbortSignal.timeout(60_000) }).catch((e) => ({ ok: false, status: String(e.cause ?? e) }));
    if (answer.ok) { await wait(150); return answer.json(); }
    if (i === 5) throw new Error(`${answer.status} for ${path}`);
    await wait(2000 * 2 ** i);
  }
}
const key = async (name, rank) => {
  const m = await ask(`/species/match?name=${encodeURIComponent(name)}&rank=${rank}&strict=true`), k = m.usageKey ?? m.usage?.key;
  if (!k) throw new Error(`GBIF doesn't know ${name}: ${JSON.stringify(m).slice(0, 300)}`);
  return k;
};

const done = existsSync(out) ? JSON.parse(readFileSync(out, "utf8")) : { source: "https://www.gbif.org/occurrence/search", licenses: ["CC0_1_0", "CC_BY_4_0"], years: [FROM, TO], checked: new Date().toISOString().slice(0, 10), names: {}, places: {} };
const save = () => writeFileSync(out, `${JSON.stringify(done)}\n`);
const birds = await key("Aves", "CLASS"), squirrels = await key("Sciuridae", "FAMILY");
const ids = only.length ? only : readdirSync(root).flatMap((c) => (existsSync(`${root}${c}`) && !c.includes(".") ? readdirSync(`${root}${c}`).map((p) => `${c}/${p}`) : [])).filter((id) => existsSync(`${root}${id}/place.json`));

for (const [i, id] of ids.entries()) {
  if (done.places[id]) continue;
  const { center } = JSON.parse(readFileSync(`${root}${id}/place.json`, "utf8")), [lat, lon] = Array.isArray(center) ? center : [center.lat, center.lon];
  // A square of about 6 km each way around its middle.
  const up = 0.054, side = up / Math.cos((lat * Math.PI) / 180), box = `decimalLatitude=${(lat - up).toFixed(4)},${(lat + up).toFixed(4)}&decimalLongitude=${(lon - side).toFixed(4)},${(lon + side).toFixed(4)}`;
  const seen = async (taxon, most) => {
    const a = await ask(`/occurrence/search?taxonKey=${taxon}&${box}&year=${FROM},${TO}&occurrenceStatus=PRESENT&hasGeospatialIssue=false&license=CC0_1_0&license=CC_BY_4_0&limit=0&facet=speciesKey&facetLimit=${most}`);
    return { all: a.count, species: (a.facets?.[0]?.counts ?? []).map((c) => [c.name, c.count]) };
  };
  done.places[id] = { birds: await seen(birds, 80), squirrels: await seen(squirrels, 6) };
  if (i % 10 === 0) { save(); console.log(`${i + 1} of ${ids.length}: ${id}`); }
}
save();
const keys = [...new Set(Object.values(done.places).flatMap((p) => [...p.birds.species, ...p.squirrels.species].map(([k]) => k)))].filter((k) => !done.names[k]);
console.log(`${keys.length} names to look up`);
for (const [i, k] of keys.entries()) {
  const s = await ask(`/species/${k}`);
  done.names[k] = s.canonicalName ?? s.scientificName;
  if (i % 100 === 0) save();
}
save();
const [first] = ids, top = done.places[first].birds.species.slice(0, 5).map(([k, n]) => `${done.names[k]} ${n}`);
console.log(`Done: ${Object.keys(done.places).length} places, ${Object.keys(done.names).length} species. ${first}: ${top.join(", ")}`);
