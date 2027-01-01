// Copies the places into the site, gathers contributors' files, and bundles the viewer other sites can load.
import { cpSync, existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { dirname, join, relative } from "node:path";
import { fileURLToPath } from "node:url";
import { createHash } from "node:crypto";
import { build } from "esbuild";
import sharp from "sharp";
import { area, project } from "../../packages/opencities/src/builder/geo.mjs";
import { LANGUAGES as OTHERS } from "../../packages/opencities/src/builder/languages.mjs";
import { isImported } from "../../packages/opencities/src/changed.mjs";
import { withLook } from "../../packages/opencities/src/look.mjs";
import { PHOTO_BANDS } from "../../packages/opencities/src/engine/scenery-format.mjs";
import { prepareScenery } from "./scenery.mjs";
import { bring, slimOf } from "./bring.mjs";
import { isLarge, sendMaps } from "./maps.mjs";
import { codeOf, fingerprintOf, keeperOf, keptOrMade } from "./kept.mjs";
import { makersOf, roomFor } from "./makers.mjs";
import { joined } from "./joined.mjs";
import { factsText, merryOf, wholeSquare, withOther } from "./parts.mjs";
import { sendCities } from "./cities.mjs";

const site = join(dirname(fileURLToPath(import.meta.url)), ".."), root = join(site, ".."), from = join(root, "places");
const preview = process.argv.includes("--bay"), example = join(root, "examples/bay");
const output = preview ? join(root, ".cache/bay-preview") : join(site, "public"), to = join(output, "places");
const json = (f) => JSON.parse(readFileSync(f, "utf8"));

function validOutline(points, center) {
  if (!Array.isArray(points) || points.length < 3 || !points.every((p) =>
    Array.isArray(p) && p.length === 2 && p.every(Number.isFinite) && Math.abs(p[0]) < 90 && Math.abs(p[1] - center[1]) < 180 && Math.abs(p[1]) <= 180)) return false;
  const projection = project(center), ring = points.map(([lat, lon]) => projection.to({ lat, lon }));
  if (!area(ring) || new Set(ring.map(String)).size !== ring.length) return false;
  const side = ([ax, ay], [bx, by], [x, y]) => Math.sign((bx - ax) * (y - ay) - (by - ay) * (x - ax));
  const apart = (a, b, c, d) => Math.max(a, b) < Math.min(c, d) || Math.max(c, d) < Math.min(a, b);
  return ring.every((a, i) => {
    const b = ring[(i + 1) % ring.length];
    return ring.every((c, j) => {
      if (j <= i + 1 || (i === 0 && j === ring.length - 1)) return true;
      const d = ring[(j + 1) % ring.length];
      return apart(a[0], b[0], c[0], d[0]) || apart(a[1], b[1], c[1], d[1])
        || side(a, b, c) * side(a, b, d) > 0 || side(c, d, a) * side(c, d, b) > 0;
    });
  });
}

const bay = [
  ["us/san-francisco", join(from, "us/san-francisco")],
  ["connector/bay-bridge", join(example, "bridge")],
  ["us/oakland", join(from, "us/oakland")],
];
const dirs = (path) => readdirSync(path, { withFileTypes: true }).filter((d) => d.isDirectory()).map((d) => d.name);
/** Areas that join two places, so people can roam from one to the other. They load like a place, but nobody can open or search for them. */
const LINKS = Object.entries(json(join(root, "examples/links.json"))).map(([id, folder]) => [id, join(root, folder)]), isLink = (id) => LINKS.some(([link]) => link === id);
const source = preview ? bay : [...dirs(from).flatMap((country) => dirs(join(from, country)).map((name) => [`${country}/${name}`, join(from, country, name)])), ...LINKS];
const route = preview ? json(join(example, "route.json")) : null, areas = [];
if (preview) for (const file of [join(example, "index.html"), join(example, "trip.mjs"), join(example, "drive.html"), join(example, "drive.mjs"), ...bay.map(([, folder]) => join(folder, "place.json"))]) {
  if (!existsSync(file)) throw new Error(`Missing Bay preview input: ${file}`);
}
rmSync(preview ? output : to, { recursive: true, force: true });
mkdirSync(to, { recursive: true });
cpSync(join(root, "packages/opencities/src/engine/surfaces.webp"), join(to, "surfaces.webp"));
// What makes one place, in one piece with the viewer's own code that it uses, so the site and the viewer always agree. Its text is also part of what a saved place is known by.
const { outputFiles: [maker] } = await build({ entryPoints: [join(site, "scripts/place.mjs")], bundle: true, minify: true, format: "esm", platform: "node", write: false });
// The preview hands in work of its own, which can't go to another thread, so it makes its few places right here.
const makers = preview ? null : makersOf(maker.contents), { makePlace } = preview ? await import(`data:text/javascript;base64,${Buffer.from(maker.contents).toString("base64")}`) : {};
const list = [], credits = {}, works = {}, slim = slimOf(root), came = slim ? slim.joined : joined(root), known = [];
// GitHub usernames ignore capitals, so the same person always lands on one line.
const credit = (user, place, kind) => { const u = (credits[user.toLowerCase()] ??= { user, places: {} }), p = (u.places[place] ??= {}); p[kind] = (p[kind] ?? 0) + 1; return p; };
/** Every contributed building and where its map is. A building on two maps, such as a bridge tower, looks the same on both. */
const shaped = source.filter(([, folder]) => existsSync(join(folder, "place.json"))).map(([id, folder]) => {
  const { center, reach, part } = json(join(folder, "place.json")), dir = join(folder, "buildings");
  return { id, center, reach, part, buildings: existsSync(dir) ? readdirSync(dir).filter((f) => f.endsWith(".json")).map((f) => json(join(dir, f))) : [] };
});
const spans = json(join(root, "examples/shared-decks.json"));
for (const { places } of spans) {
  if (!Array.isArray(places) || places.length !== 2 || places[0] === places[1] || (!preview && places.some((id) => !shaped.some((s) => s.id === id)))) throw new Error(`Invalid shared deck pair: ${places}`);
}
const touch = (a, b) => { const both = (a.reach + b.reach) / 111320; return Math.abs(a.center[0] - b.center[0]) < both && Math.abs(a.center[1] - b.center[1]) * Math.cos(a.center[0] * Math.PI / 180) < both; };
const here = [];
for (const [id, folder] of source) {
  // For measurements, `PREPARE_ONLY="fr/paris gb/london"` makes only these places. What they need from others is still read.
  if (process.env.PREPARE_ONLY && !process.env.PREPARE_ONLY.split(" ").includes(id)) continue;
  // A place that is still being built has no place.json yet.
  if (existsSync(join(folder, "place.json"))) here.push([id, folder]);
}
const folderOf = new Map(source), sceneFile = (id) => join(folderOf.get(id), "scene.json");
/** Where a map is and which part of it is drawn, as the viewer hears it. */
const areaOf = (id, place) => ({ id, center: place.center, reach: place.reach, ...(isLink(id) ? { link: true, preferred: place.preferred ?? (place.part && wholeSquare(place)) } : existsSync(join(folderOf.get(id), "border.json")) && { border: json(join(folderOf.get(id), "border.json")).rings }) });
/** What the ground of a map beside another is made from: git's code for its `scene.json`, so a place is made again when the one beside it gets other ground, and what its own files say about its water. */
const besideOf = ({ id }) => {
  const folder = folderOf.get(id), place = json(join(folder, "place.json")), models = join(folder, "models"), file = sceneFile(id);
  const scene = slim?.files[relative(root, file).replaceAll("\\", "/")] ?? (existsSync(file) ? codeOf(readFileSync(file)) : undefined);
  return { area: areaOf(id, place), scene, center: place.center, hillsInWater: place.hillsInWater, elevation: place.elevation, ships: existsSync(models) ? readdirSync(models).filter((f) => f.endsWith(".json")).map((f) => json(join(models, f))).filter((m) => m.afloat).map((m) => m.id) : [] };
};
const besides = new Map(), besideFor = (s) => { if (!besides.has(s.id)) besides.set(s.id, besideOf(s)); return besides.get(s.id); };
/** Everything that a place is made from besides its own folder. */
const given = (id) => {
  const own = shaped.find((s) => s.id === id), beside = shaped.filter((s) => s.id !== id && touch(s, own));
  return { id, preview, ...(shaped.some((s) => s.part && [s.id, s.part].includes(id)) && { shared: true }), touches: beside.length > 0, ...(beside.length && !preview && { area: besideFor(own).area, beside: beside.map(besideFor) }), near: beside.flatMap((s) => s.buildings), spans: spans.filter((s) => s.places.includes(id)) };
};
const folders = new Map(here), facts = {};
const make = (id) => {
  const folder = folders.get(id), about = given(id);
  // Where the ground of the maps beside it is, as plain text, because another thread can't be handed a function. It isn't in `given`, so a place is known by what those files hold and not by where they are.
  const job = { ...about, folder, scenes: Object.fromEntries((about.beside ?? []).filter((o) => o.scene).map((o) => [o.area.id, sceneFile(o.area.id)])) };
  if (makers) return makers.make(job);
  const forest = join(folder, "trees.bin");
  return makePlace({ ...job, sharp, makeScenery: (trees) => prepareScenery(join(to, id), trees ?? (existsSync(forest) ? readFileSync(forest) : null), json(join(folder, "place.json")).photos ? PHOTO_BANDS.map((n) => join(folder, `${n}.webp`)) : null) });
};
// Small releases of Node keep the same engine, so GitHub's checks can use what Vercel made.
const machine = [createHash("sha256").update(maker.contents).digest("hex"), process.versions.v8.split(".").slice(0, 2).join("."), process.platform, process.arch, sharp.versions], keeper = preview ? null : keeperOf();
/** A place's large files that the slim copy of the project leaves out, as { path: code }. */
const left = (id) => { const at = `${relative(root, folders.get(id)).replaceAll("\\", "/")}/`; return Object.entries(slim?.files ?? {}).filter(([path]) => path.startsWith(at)).map(([path, code]) => [path.slice(at.length), code, path]); };
/** Gets the large files of these places, and the ground of the maps beside them. */
const fetchFor = async (ids) => { if (slim) await bring(root, slim.commit, [...new Set(ids.flatMap((id) => [...left(id).map(([, , path]) => path), ...(given(id).beside ?? []).filter((o) => o.scene).map((o) => relative(root, sceneFile(o.area.id)).replaceAll("\\", "/"))]))]); };
const places = here.map(([id, folder]) => ({ id, fingerprint: keeper && fingerprintOf(folder, Object.fromEntries(left(id)), machine, given(id)) }));
// In the slim copy, a place that didn't change needs only the address of its large files on R2. The others get their files from GitHub first, all at once.
const sent = new Map();
if (slim && keeper && process.env.MAPS_ONLY === "1") {
  const rest = [...places];
  await Promise.all(Array.from({ length: 16 }, async () => { while (rest.length) { const { id, fingerprint } = rest.shift(), at = await keeper.sentTo(id, fingerprint).catch(() => null); if (at) sent.set(id, at); } }));
}
await fetchFor(places.map((p) => p.id).filter((id) => !sent.has(id)));
await keptOrMade(places, make, async (id, made) => {
  const target = join(to, id);
  // `data` is there only for a saved result. A place that was made again shows its address anew.
  if (!made.data) sent.delete(id);
  const small = (name) => !sent.has(id) || !isLarge(name);
  cpSync(folders.get(id), target, { recursive: true, filter: (f) => small(relative(folders.get(id), f).replaceAll("\\", "/")) && !/\/(buildings|businesses|bridges|models|about\.json|years\.json|border\.json|sites\.json|airports\.json|style\.json|layers\.json|SOURCES\.md|LESSONS\.md)$/.test(f) });
  for (const [name, data] of made.files) if (small(name)) { mkdirSync(dirname(join(target, name)), { recursive: true }); writeFileSync(join(target, name), data); }
  facts[id] = made.facts;
}, { keeper, before: fetchFor, many: makers?.many });
await makers?.close();
for (const [id, folder] of here) {
  const place = withLook(folder, json(join(folder, "place.json")));
  if (place.preferred !== undefined && (!isLink(id) || !validOutline(place.preferred, place.center))) throw new Error(`${id} can only use preferred on a link with a simple outline of [latitude, longitude] points`);
  if (place.part !== undefined && (!isLink(id) || !shaped.some((s) => s.id === place.part && !isLink(s.id)))) throw new Error(`${id} can only be part of a place that is here`);
  /** The place that its buildings belong to. */
  const city = place.part ?? place.id;
  if (preview && place.id !== id) throw new Error(`Expected Bay preview place ${id}, found ${place.id}`);
  const read = (kind) => (existsSync(join(folder, kind)) ? readdirSync(join(folder, kind)).filter((f) => f.endsWith(".json")).map((f) => json(join(folder, kind, f))) : []);
  // What each contributed file is called, so a pull request's certificate can name what it changed.
  for (const kind of ["buildings", "bridges", "businesses", "models"]) if (existsSync(join(folder, kind))) for (const f of readdirSync(join(folder, kind)).filter((f) => f.endsWith(".json"))) { const x = json(join(folder, kind, f)); works[`${city}/${kind}/${f.slice(0, -5)}`] = { name: x.name, id: kind === "models" ? x.building : x.id ?? f, size: x.faces?.reduce((n, q) => n + q.length, 0) ?? x.sections?.length ?? 0, by: x.by, ...(isImported(x) && { imported: true }) }; }
  const areaInfo = { id, name: place.name, center: place.center, reach: place.reach, ...(isLink(id) && { link: true, preferred: place.preferred ?? (place.part && wholeSquare(place)), part: place.part }) };
  if (preview) { areas.push({ ...areaInfo, spots: facts[id].spots }); continue; }
  // A border is sent only where another map is close enough to matter.
  const border = join(folder, "border.json"), met = shaped.some((s) => s.id !== id && !isLink(s.id) && touch(s, place));
  areas.push({ ...areaInfo, names: place.names, ...(place.walk && { start: place.walk.at }), ...(met && existsSync(border) && { border: json(border).rings }) });
  if (isLink(id) && !place.part) continue;
  if (!place.part) for (const who of place.maintainers ?? []) credit(who, place.id, "added");
  for (const kind of ["buildings", "bridges", "businesses"]) for (const x of read(kind)) {
    const p = credit(x.by, city, kind), sections = x.sections?.length ?? 0;
    // The building they shaped in the most detail is named on their certificate.
    if (kind === "buildings" && sections > (p.best?.sections ?? 0)) p.best = { id: x.id, name: x.name, sections };
  }
  for (const x of read("interiors")) credit(x.by, city, "buildings");
  // A landmark's 3D model counts as a building someone shaped. The most detailed one is named on their certificate.
  for (const m of read("models")) { const p = credit(m.by, city, "buildings"), sections = m.faces.reduce((n, f) => n + f.length, 0); if (sections > (p.best?.sections ?? 0)) p.best = { id: m.building, name: m.name, sections }; }
  if (isLink(id)) continue;
  known.push({ id: place.id, name: place.name, center: place.center, wikidata: place.wikidata, walk: place.walk });
  const merry = merryOf(folder);
  list.push({ id: place.id, name: place.name, population: place.population, region: place.region, country: place.country, names: place.names, within: place.within ?? undefined, kind: place.kind, picture: existsSync(join(folder, "preview-small.webp")), center: place.center, added: place.added, joined: came[place.id], blossoms: place.blossoms, merry: merry && { from: merry.from, to: merry.to }, buildings: place.counts?.drawn ?? null, edits: new Set(read("buildings").map((b) => b.id)).size + read("businesses").length, ...(existsSync(join(folder, "interiors")) && { insides: read("interiors").map((x) => x.id) }) });
}
// A part of a city finds it by its Wikidata item, so a city that comes later adopts the parts that are here already.
const cityOf = new Map(known.filter((p) => p.wikidata).map((p) => [p.wikidata, p.id])), listed = new Map(list.map((p) => [p.id, p]));
for (const p of list) if (p.within) { const city = listed.get(cityOf.get(p.within.wikidata)); p.within = { city: city?.name ?? p.within.city, ...(city && city !== p && { id: city.id, names: Object.fromEntries(Object.entries(city.names ?? {}).map(([l, n]) => [l, n.name])) }) }; }
const first = ["us/new-york", "us/chicago", "us/san-francisco", "us/washington", "us/scottsdale"], rank = (p) => { const i = first.indexOf(p.id); return i < 0 ? 99 : i; };
if (!preview) {
  list.sort((a, b) => rank(a) - rank(b) || a.name.localeCompare(b.name));
  writeFileSync(join(to, "index.json"), JSON.stringify(list));
  sendCities(join(site, "assets/cities"), join(to, "cities"), known);
  // Where every map is and how far it reaches, so roaming can go on into the next one.
  writeFileSync(join(to, "regions.json"), JSON.stringify(areas));
  // Each map also knows the ones right next to it, so the view goes on into them.
  for (const own of areas) {
    const beside = areas.filter((a) => a !== own && touch(a, own));
    if (!beside.length) continue;
    const file = join(to, own.id, "place.json"), small = ({ id, name, center, reach, border, link, preferred, part }) => ({ id, name, center, reach, border, link, preferred, part, shapes: facts[id].size });
    writeFileSync(file, JSON.stringify({ ...json(file), beside: beside.map(small), shapes: facts[own.id].size, border: own.border, link: own.link, preferred: own.preferred }));
  }
  // A city on two maps is one place, so each map knows the buildings of the other, and a building's page finds what it needs under the city.
  for (const { id, part } of areas) if (part && folders.has(part)) {
    const [a, b] = [part, id].map((one) => { return { file: join(to, one, "facts.json"), facts: json(join(folders.get(one), "facts.json")), spots: facts[one].where }; });
    writeFileSync(a.file, factsText(withOther(a.facts, b.facts, b.spots)));
    writeFileSync(b.file, factsText(withOther(b.facts, a.facts, a.spots)));
    for (const piece of readdirSync(join(to, id, "about"))) { const file = join(to, part, "about", piece); writeFileSync(file, JSON.stringify({ ...json(join(to, id, "about", piece)), ...(existsSync(file) && json(file)) })); }
  }
  // Every landmark, so a search finds it from any other place. One small file for each language, with the English name where there is another.
  mkdirSync(join(to, "landmarks"), { recursive: true });
  for (const l of ["en", ...OTHERS]) writeFileSync(join(to, "landmarks", `${l}.json`), JSON.stringify(Object.fromEntries(list.filter((p) => facts[p.id].landmarks).map((p) => [p.id, facts[p.id].landmarks.map(({ id, name, names }) => (names?.[l] && names[l] !== name ? [id, name, names[l]] : [id, name]))]))));
  writeFileSync(join(to, "credits.json"), JSON.stringify(Object.values(credits)));
  writeFileSync(join(to, "works.json"), JSON.stringify(works));
  await sendMaps(to, source.map(([id]) => id).filter((id) => existsSync(join(to, id, "place.json"))), process.env, console.log, { known: sent, tell: async (id, at) => { if (slim && keeper) await keeper.noteSent(id, places.find((p) => p.id === id).fingerprint, at).catch((error) => console.log(`! ${id}: its address wasn't saved: ${error.message}`)); } });
}
// Walking is in files of its own, so a site that only shows a map never downloads it.
if (!preview) rmSync(join(output, "viewer"), { recursive: true, force: true });
// Every built file carries the license notice, so it stays with copies.
const banner = { js: `/*! OpenCities, https://opencities.dev | MIT License, (c) 2026 William Zhu and OpenCities contributors: https://github.com/william-wei-zhu/opencities/blob/main/LICENSE | City data: ODbL, visible credit required: https://github.com/william-wei-zhu/opencities/blob/main/ATTRIBUTION.md */` };
const entryPoints = { opencities: join(root, "packages/opencities/src/engine/index.ts"), ...(preview && { trip: join(example, "trip.mjs") }) };
await build({ entryPoints, bundle: true, splitting: true, minify: true, format: "esm", target: "es2022", outdir: output, chunkNames: "viewer/[name]-[hash]", banner, logLevel: "warning" });
// The same public folder serves the viewer and its fonts to other sites.
const fonts = join(root, "packages/opencities/src/engine/explore/signs/fonts");
for (const file of readdirSync(fonts)) if (file.endsWith(".woff2")) cpSync(join(fonts, file), join(output, "viewer", file));
if (preview) {
  // A 502 on a static dependency otherwise strands the car before Retry exists.
  // Bundle the driving example independently. Its map squares still stream.
  await build({ entryPoints: { drive: join(example, "drive.mjs") }, bundle: true, minify: true,
    format: "esm", target: "es2022", outdir: output, banner, logLevel: "warning" });
  for (const file of ["index.html", "drive.html"]) cpSync(join(example, file), join(output, file));
  cpSync(join(site, "public/drive/car.bin"), join(output, "car.bin"));
  for (const name of ["leaves", "leaves-n", "bark"]) for (const size of ["", "-small"]) {
    const file = `drive/${name}${size}.webp`;
    cpSync(join(site, "public", file), join(output, file));
  }
  const { writeProfile } = await import("../../examples/bay/profile.mjs");
  await writeProfile(output);
  writeFileSync(join(output, "region.json"), JSON.stringify({ areas, route }));
  console.log(`${areas.length} Bay preview areas ready in ${output}`);
} else console.log(`${list.length} places ready in ${Math.round(performance.now() / 1000)} seconds, up to ${roomFor()} at once`);
