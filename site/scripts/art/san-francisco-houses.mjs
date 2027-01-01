// Adds the houses that San Francisco's map leaves out. The map was built when it could hold 13,000 buildings, and OpenStreetMap has 89,000 here.
//
//   node site/scripts/art/san-francisco-houses.mjs places/us/san-francisco
//
// The outlines are OpenStreetMap's, read from Overture's files, which also hold a few hundred that Microsoft found in photos. Their heights come from the 2023 laser scan.
// Nothing that is on the map already changes. Trees that would stand inside a new house go. Houses around Dolores Park and the middle of the map keep their own outlines, and those farther out are joined into blocks.
// It can run again on a map that already has them: it takes out what it added before it starts, by `joinedFrom` and `filled` in scene.json.
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { parquetMetadataAsync, parquetReadObjects } from "hyparquet";
import { compressors } from "hyparquet-compressors";
import { offDecks } from "../../../packages/opencities/src/builder/blocked.mjs";
import { mergeHouses } from "../../../packages/opencities/src/builder/blocks.mjs";
import { groundFrom } from "../../../packages/opencities/src/builder/bridges.mjs";
import { area, inside, middle, project, simplify, tidy } from "../../../packages/opencities/src/builder/geo.mjs";
import { clearTrees, offStreets, within } from "../../../packages/opencities/src/builder/houses.mjs";
import { cells } from "../../../packages/opencities/src/builder/measure.mjs";
import { cacheDir } from "../../../packages/opencities/src/builder/net.mjs";
import { EMPTY, readScan, scansFor } from "../../../packages/opencities/src/builder/scan.mjs";
import { withCredit } from "./facades.mjs";

const folder = process.argv[2] ?? "places/us/san-francisco", RELEASE = "2026-12-16.0", STORE = "https://overturemaps-us-west-2.s3.us-west-2.amazonaws.com/";
/** The most rows the map draws, as `--most 44200` allows, and how many of the new houses keep their own outline. */
const MOST = 44200, OWN = 13500;
/** Where people look from: [latitude, longitude, how much closer everything counts as being]. Houses nearest these keep their own shape. */
const EYES = [[37.7605, -122.4265, 1], [37.7762, -122.4335, 1.6], [37.7955, -122.41, 1.6]];
const read = (f) => JSON.parse(readFileSync(join(folder, f), "utf8")), place = read("place.json"), scene = read("scene.json"), facts = read("facts.json"), { center } = place, p = project(center), half = Math.round(place.reach * 1.05), say = console.log;
const pairs = (f) => Array.from({ length: f.length / 2 }, (_, i) => [f[i * 2], f[i * 2 + 1]]);

/** Every building of Overture that touches the map. Only the parts of its 512 files whose own box overlaps the map are downloaded, which takes about a minute. */
async function outlines() {
  const kept = join(cacheDir, `overture-${RELEASE}-${place.id.replace("/", "-")}.json`);
  if (existsSync(kept)) return JSON.parse(readFileSync(kept, "utf8"));
  const a = p.from([-half * 2, -half * 2]), b = p.from([half * 2, half * 2]), over = (x0, y0, x1, y1) => x0 <= b.lon && x1 >= a.lon && y0 <= b.lat && y1 >= a.lat, files = [], out = [];
  for (let token = ""; ;) {
    const text = await (await fetch(`${STORE}?list-type=2&prefix=${encodeURIComponent(`release/${RELEASE}/theme=buildings/type=building/`)}${token && `&continuation-token=${encodeURIComponent(token)}`}`)).text();
    files.push(...[...text.matchAll(/<Key>([^<]*)<\/Key>.*?<Size>(\d+)/gs)].map((m) => [m[1], Number(m[2])]));
    token = text.match(/<NextContinuationToken>([^<]*)/)?.[1] ?? "";
    if (!token) break;
  }
  if (!files.length) throw new Error(`Overture no longer has its release ${RELEASE}. Put the newest one in RELEASE.`);
  const piece = async (url, from, to, tries = 5) => { try { const r = await fetch(url, { headers: { range: `bytes=${from}-${to - 1}` } }); if (r.status !== 206) throw new Error(`answered ${r.status}`); return await r.arrayBuffer(); } catch (e) { if (tries < 2) throw e; return piece(url, from, to, tries - 1); } };
  await Promise.all(Array.from({ length: 24 }, async () => {
    for (let next; (next = files.pop()); ) {
      const [key, byteLength] = next, file = { byteLength, slice: (from, to = byteLength) => piece(STORE + key, from, to) }, metadata = await parquetMetadataAsync(file);
      let start = 0;
      for (const g of metadata.row_groups) {
        const rows = Number(g.num_rows), stat = (n) => g.columns.find((c) => c.meta_data.path_in_schema.join(".") === `bbox.${n}`)?.meta_data.statistics, lo = (t) => Number(t?.min_value ?? t?.min), hi = (t) => Number(t?.max_value ?? t?.max);
        if (over(lo(stat("xmin")), lo(stat("ymin")), hi(stat("xmax")), hi(stat("ymax")))) for (const r of await parquetReadObjects({ file, metadata, compressors, rowStart: start, rowEnd: start + rows, columns: ["bbox", "sources", "names", "class", "height", "num_floors", "is_underground", "geometry"] })) {
          if (!over(r.bbox.xmin, r.bbox.ymin, r.bbox.xmax, r.bbox.ymax) || r.is_underground) continue;
          const source = r.sources[0], id = source.dataset === "OpenStreetMap" ? source.record_id.split("@")[0] : 0, rings = r.geometry.type === "Polygon" ? [r.geometry.coordinates[0]] : r.geometry.coordinates.map((q) => q[0]);
          for (const ring of rings) out.push({ id, name: r.names?.primary, use: r.class ?? undefined, height: Number(r.height) || undefined, floors: Number(r.num_floors) || undefined, ring });
        }
        start += rows;
      }
    }
  }));
  mkdirSync(cacheDir, { recursive: true });
  // Sorted, because the files arrive in any order and the result must not depend on it.
  out.sort((u, v) => (String(u.id) < String(v.id) ? -1 : String(u.id) > String(v.id) ? 1 : u.ring[0][0] - v.ring[0][0]));
  writeFileSync(kept, JSON.stringify(out));
  return out;
}

/** The shapes on the ground of every landmark's model that stand higher than 4 m, so that no house comes back under one. */
const models = () => scene.models.flatMap((m) => { const at = [0, 0, 0], c = []; for (let i = 0; i < m.corners.length; i += 3) c.push([0, 1, 2].map((j) => (at[j] += m.corners[i + j]))); return m.faces.flatMap(([, , ...f]) => Array.from({ length: f.length / 3 }, (_, i) => [0, 1, 2].map((j) => c[f[i * 3 + j]]))).filter((t) => Math.max(...t.map((q) => q[1])) > m.foot + 40).map((t) => t.map(([x, , y]) => [x / 5, y / 5])); });

// Take out what an earlier run added.
const before = scene.filled ?? scene.buildings.length;
scene.buildings.length = before;
const drawn = [...scene.buildings.map((b) => ({ id: b[0], ring: pairs(b.slice(2)) })), ...(scene.parts ?? []).map((q) => ({ id: q[9], ring: pairs(q.slice(10)) }))], ids = new Set([...drawn.map((b) => b.id), ...scene.models.map((m) => m.id), ...(place.unfinished ?? []).map((b) => b.id)].filter(Boolean));
for (const file of readdirSync(join(folder, "models"))) if (file.endsWith(".json")) {
  const model = read(join("models", file));
  for (const id of model.replaces ?? []) ids.add(id);
}
const taken = within(drawn.map((b) => b.ring)), covered = within(models()), all = await outlines(), fresh = [];
for (const b of all) {
  if (b.id && ids.has(b.id)) continue;
  // Steps of half a meter in a wall are left out, because the shop windows can't follow them.
  const ring = tidy(simplify(b.ring.slice(0, -1).map(([lon, lat]) => p.to({ lat, lon })), 1));
  // Sheds of less than 20 square meters stay out.
  if (!ring || Math.abs(area(ring)) < 80) continue;
  const c = middle(ring);
  if (Math.max(...c.map(Math.abs)) > half * 2 * 0.985 || [c, ...ring.map((q) => q.map((v, j) => v + (c[j] - v) * 0.3))].some((q) => taken(q) || covered(q))) continue;
  fresh.push({ ...b, ring, c, size: Math.abs(area(ring)) });
}
// Some houses are drawn twice, one inside the other. The larger one stays.
fresh.sort((a, b) => b.size - a.size);
const kept = [], cell = new Map();
for (const b of fresh) { const k = (dx, dy) => (Math.floor(b.c[0] / 60) + dx) * 1e5 + Math.floor(b.c[1] / 60) + dy, near = [-1, 0, 1].flatMap((x) => [-1, 0, 1].flatMap((y) => cell.get(k(x, y)) ?? [])); if (near.some((o) => inside(b.c, o.ring))) continue; kept.push(b); (cell.get(k(0, 0)) ?? cell.set(k(0, 0), []).get(k(0, 0))).push(b); }
say(`OpenStreetMap and Microsoft have ${all.length} buildings here. ${before} are on the map, and ${kept.length} more will be.`);

// Heights from the scan: how high most of each roof is above the street, as `npm run measure` does it.
const [found] = await scansFor(center, half, say), scan = await readScan(found, center, half, { depth: Number(process.env.DEPTH ?? 8), say }), up = groundFrom(scene.hills), n = scan.n;
let measured = 0, guessed = 0, gone = 0;
const houses = kept.filter((b) => {
  const seen = [];
  const inner = b.ring.map((q) => q.map((v, j) => v + (b.c[j] - v) * Math.min(0.3, 1.6 / Math.max(1, Math.hypot(q[0] - b.c[0], q[1] - b.c[1])))));
  cells(inner, half, n, (k) => { if (scan.other[k] !== EMPTY) seen.push(scan.other[k] / 10); });
  seen.sort((x, y) => x - y);
  const ground = b.ring.reduce((t, q) => t + up(q), 0) / b.ring.length, tall = b.height ?? (b.floors ? b.floors * 3.3 : 0);
  let high = seen.length >= Math.max(4, b.size * 0.2) ? seen[Math.floor(seen.length * 0.6)] - ground : null;
  // A tree over a small house can hide it. The lower part of what the scan saw is then the roof.
  if (high > 16 && b.size < 300 && tall < high * 0.7) high = Math.max(6, seen[Math.floor(seen.length * 0.2)] - ground);
  if (high !== null && high >= 2) { b.high = high; measured++; return true; }
  // Nothing stood here in 2023. It was built since if the map says how tall it is. Otherwise it is a shed, or gone.
  if (tall && b.id) { b.high = tall; guessed++; return true; }
  gone++;
  return false;
});
say(`${measured} are measured, ${guessed} have the map's own height, and ${gone} are left out because the scan saw nothing there.`);

const eyes = EYES.map(([lat, lon, far]) => [...p.to({ lat, lon }), far]), away = (b) => Math.min(...eyes.map(([x, y, far]) => Math.hypot(b.c[0] - x, b.c[1] - y) * far));
houses.sort((a, b) => away(a) - away(b));
// Everything with a name keeps its own shape, and so does anything large, wherever it is.
const alone = (b) => b.id && (b.name || b.size > 700), own = houses.filter(alone), rest = houses.filter((b) => !alone(b)), room = Math.max(0, OWN - own.length);
own.push(...rest.filter((b) => b.id).slice(0, room));
const single = new Set(own), far = houses.filter((b) => !single.has(b)), streets = scene.roads.filter(([w]) => w > 3).map(([, ...l]) => pairs(l)), left = MOST - before - own.length, joined = far.map(({ ring, high, size }) => ({ ring, size, height: high }));
// `mergeHouses` often makes more blocks than it is asked for, because none may cross a street or climb a hill.
let blocks;
for (let wanted = left * 0.45; !blocks || blocks.length > left; wanted *= 0.7) { if (wanted < left / 6) throw new Error(`Even large blocks are more than the ${left} that still fit. Lower OWN.`); blocks = mergeHouses(joined, streets, half * 2, wanted, up); say(`Joined into ${blocks.length} blocks, and ${left} fit.`); }
const row = (id, high, ring) => [id, Math.max(4, Math.round(high * 2)), ...ring.flat()];
scene.filled = before;
// As in the shared house builder, keep both streets and bridge decks clear.
const open = (rows) => offDecks(offStreets(rows, scene.roads), scene);
const keptOwn = open(own.map((b) => row(b.id, b.high, b.ring))), keptBlocks = open(blocks.map((b) => row(0, b.height, b.ring)));
scene.buildings.push(...keptOwn);
// `joinedFrom` counts every number that was ever given out, also those of buildings that a landmark took the place of.
scene.joinedFrom = scene.buildings.length + (scene.gone?.length ?? 0);
scene.buildings.push(...keptBlocks);
say(`Houses keep their own outline up to ${Math.round(Math.max(...own.filter((b) => !alone(b)).map((b) => Math.hypot(b.c[0] - eyes[0][0], b.c[1] - eyes[0][1]) * (Math.hypot(b.c[0] - eyes[0][0], b.c[1] - eyes[0][1]) <= away(b) + 1 ? 1 : 0))) / 2)} m from Dolores Park.`);
say(`${keptOwn.length} keep their own outline, and ${far.length} are joined into ${keptBlocks.length} blocks. The map now draws ${scene.buildings.length}.`);
const heights = new Map(keptOwn.map(([id, height]) => [id, height / 2]));
for (const b of own) if (b.name && heights.has(b.id) && !facts[b.id] && !place.private?.includes(b.id)) facts[b.id] = { name: b.name, ...(b.use && { use: b.use }), height: heights.get(b.id) };

const trees = readFileSync(join(folder, "trees.bin")), clear = clearTrees(trees, scene.buildings.slice(before).map((b) => pairs(b.slice(2))));
say(`${(trees.length - clear.length) / 6} trees stood inside a new house, and ${clear.length / 6} stay.`);
writeFileSync(join(folder, "trees.bin"), clear);
writeFileSync(join(folder, "scene.json"), JSON.stringify(scene));
writeFileSync(join(folder, "facts.json"), `{\n${Object.entries(facts).map(([k, v]) => `${JSON.stringify(k)}:${JSON.stringify(v)}`).join(",\n")}\n}\n`);
const credit = { name: "Overture Maps Foundation, from Microsoft Global ML Building Footprints", license: "ODbL-1.0", url: "https://docs.overturemaps.org/attribution/", used: "Outlines of a few hundred houses that OpenStreetMap doesn't have" };
const counts = { ...place.counts, drawn: place.counts.drawn + keptOwn.length - (place.counts.ownHouses ?? 0), named: Object.values(facts).filter((f) => f.name).length, joined: far.length, blocks: keptBlocks.length, ownHouses: keptOwn.length, trees: clear.length / 6 };
const text = readFileSync(join(folder, "place.json"), "utf8").replace(/"counts": \{[^}]*\}/, () => `"counts": ${JSON.stringify(counts, null, 2).replace(/\n/g, "\n  ")}`);
writeFileSync(join(folder, "place.json"), withCredit(text, credit));
