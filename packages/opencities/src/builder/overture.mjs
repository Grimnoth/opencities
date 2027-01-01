// Building outlines from the Overture Maps Foundation, for cities where the map lacks most houses. Overture joins OpenStreetMap with outlines that Microsoft and Google found in aerial and satellite photos, all under the ODbL.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { parquetMetadataAsync, parquetReadObjects } from "hyparquet";
import { compressors } from "hyparquet-compressors";
import { cacheDir, getBytes, getJson, RECENT } from "./net.mjs";

const STAC = "https://stac.overturemaps.org";

/** Who to credit, by Overture's name for each source. OpenStreetMap is left out, because the map already has those. */
export const FOUND = { "Microsoft ML Buildings": "Microsoft", "Google Open Buildings": "Google" };

/** The newest release, such as 2026-12-16.0. Overture keeps only the last few, so an older one can't be asked for. */
async function newest() {
  const { links } = await getJson(`${STAC}/catalog.json`, { maxAge: RECENT });
  const all = links.filter((l) => l.rel === "child").map((l) => l.href.match(/(\d{4}-\d\d-\d\d\.\d+)\/catalog\.json$/)?.[1]).filter(Boolean).sort();
  if (!all.length) throw new Error("Overture lists no release");
  return all.at(-1);
}

/** A file on the web, read in pieces as they are needed, each kept on disk like any other download. */
async function remote(url) {
  const ask = () => fetch(url, { method: "HEAD", signal: AbortSignal.timeout(60_000) });
  // One lost connection among hundreds of files shouldn't end the whole run.
  const head = await ask().catch(ask).catch(ask);
  const byteLength = Number(head.headers.get("content-length"));
  if (!head.ok || !byteLength) throw new Error(`${new URL(url).host} answered ${head.status}`);
  return { byteLength, slice: async (start, end = byteLength) => { const b = await getBytes(url, { range: [start, end - start], timeout: 120_000 }); return b.buffer.slice(b.byteOffset, b.byteOffset + b.length); } };
}

const size = (r) => Math.abs(r.reduce((t, [x, y], i) => { const [a, b] = r[(i + 1) % r.length]; return t + x * b - a * y; }, 0));

/** One building as a piece: its outer ring as [longitude, latitude] corners without the repeated last one, its height in meters where Overture has one, and who found it. */
export function pieceOf(r) {
  const source = r.sources?.find((s) => FOUND[s.dataset]);
  if (!source || r.sources.some((s) => s.dataset === "OpenStreetMap") || r.is_underground) return null;
  const g = r.geometry, ring = g?.type === "Polygon" ? g.coordinates[0] : g?.type === "MultiPolygon" ? g.coordinates.map((p) => p[0]).sort((a, b) => size(b) - size(a))[0] : null;
  if (!ring || ring.length < 4) return null;
  const m = Number(r.height);
  return { ring: ring.slice(0, -1), ...(m >= 2 && m <= 250 && { m: Math.round(m * 10) / 10 }), main: true, found: FOUND[source.dataset], confidence: source.confidence };
}

const BUCKET = "https://overturemaps-us-west-2.s3.us-west-2.amazonaws.com";
/** What a page of the bucket's own list holds, and where the next page starts. */
export const listed = (xml) => ({ folders: [...xml.matchAll(/<Prefix>release\/(\d{4}-\d\d-\d\d\.\d+)\/<\/Prefix>/g)].map((m) => m[1]), files: [...xml.matchAll(/<Key>([^<]*\.parquet)<\/Key>/g)].map((m) => m[1]), next: xml.match(/<NextContinuationToken>([^<]*)/)?.[1] });

/** The addresses of the files that hold a kind of thing, such as `buildings/building`. Overture's catalog says which of them reach into the box. Where it can't be read, its storage lists them all, and each file's own index says the rest. */
async function filesOf(kind, over, say) {
  try {
    const release = await newest(), { extent } = await getJson(`${STAC}/${release}/${kind}/collection.json`, { maxAge: RECENT }), boxes = extent.spatial.bbox.slice(1), out = [];
    for (const [i, b] of boxes.entries()) {
      if (!over(...b)) continue;
      const n = String(i).padStart(5, "0"), item = await getJson(`${STAC}/${release}/${kind}/${n}/${n}.json`, { maxAge: RECENT });
      const url = Object.values(item.assets).map((a) => a.href).find((h) => h.startsWith("https://") && h.includes(".s3.") && h.endsWith(".parquet"));
      if (!url) throw new Error(`Overture's file ${i} has no address to read`);
      out.push(url);
    }
    return { release, urls: out, all: boxes.length };
  } catch (e) {
    const list = async (query) => { const out = { folders: [], files: [] }; for (let next = ""; next !== undefined; ) { const page = listed((await getBytes(`${BUCKET}/?list-type=2&${query}${next && `&continuation-token=${encodeURIComponent(next)}`}`, { maxAge: RECENT })).toString("utf8")); out.folders.push(...page.folders); out.files.push(...page.files); next = page.next; } return out; };
    const release = (await list("prefix=release/&delimiter=/")).folders.sort().at(-1), [theme, type] = kind.split("/");
    if (!release) throw e;
    const keys = (await list(`prefix=${encodeURIComponent(`release/${release}/theme=${theme}/type=${type}/`)}`)).files;
    if (!keys.length) throw e;
    say("Overture's catalog can't be read, so every file is asked what it holds.");
    return { release, urls: keys.map((k) => `${BUCKET}/${k.replaceAll("=", "%3D")}`), all: keys.length };
  }
}

/** Every row of a kind of thing whose own box overlaps [south, west, north, east]. Only the parts of Overture's files that overlap it are downloaded. `about` is a word for what is read. */
export async function overtureRows(kind, about, [s, w, n, e], columns, visit, say = () => {}) {
  const over = (x0, y0, x1, y1) => x0 <= e && x1 >= w && y0 <= n && y1 >= s, { release, urls, all } = await filesOf(kind, over, say);
  say(`Reading ${about} from ${urls.length} of Overture's ${all} files (release ${release})...`);
  // The bucket doesn't say where its files are, and opening all of them takes most of a minute. So the first run writes it down.
  const kept = join(cacheDir, `overture-${release}-${kind.replace("/", "-")}-boxes.json`), whole = new Map(existsSync(kept) ? JSON.parse(readFileSync(kept, "utf8")) : []), before = whole.size;
  const read = async (url) => {
    if (whole.has(url) && !over(...whole.get(url))) return [];
    let reach = [Infinity, Infinity, -Infinity, -Infinity];
    const file = await remote(url), metadata = await parquetMetadataAsync(file), rows_ = [];
    const stat = (g, name) => g.columns.find((c) => c.meta_data.path_in_schema.join(".") === name)?.meta_data.statistics;
    let start = 0;
    for (const g of metadata.row_groups) {
      const rows = Number(g.num_rows), [x0, y0, x1, y1] = ["xmin", "ymin", "xmax", "ymax"].map((k) => stat(g, `bbox.${k}`)), lo = (t) => Number(t?.min_value ?? t?.min), hi = (t) => Number(t?.max_value ?? t?.max);
      // A part that says nothing about its box is always read, and so is its file.
      const at = [lo(x0), lo(y0), hi(x1), hi(y1)].map((v, k) => (Number.isFinite(v) ? v : k < 2 ? -Infinity : Infinity));
      reach = reach.map((v, k) => (k < 2 ? Math.min : Math.max)(v, at[k]));
      if (over(...at)) for (const r of await parquetReadObjects({ file, metadata, compressors, rowStart: start, rowEnd: start + rows, columns: ["bbox", ...columns] })) if (over(r.bbox.xmin, r.bbox.ymin, r.bbox.xmax, r.bbox.ymax)) rows_.push(r);
      start += rows;
    }
    if (reach.every(Number.isFinite)) whole.set(url, reach);
    return rows_;
  };
  // Eight files at a time, and always handed on in the same order.
  for (let i = 0; i < urls.length; i += 8) for (const rows of await Promise.all(urls.slice(i, i + 8).map(read))) rows.forEach(visit);
  if (whole.size > before) { mkdirSync(cacheDir, { recursive: true }); writeFileSync(kept, JSON.stringify([...whole])); }
}

/** What `take` makes of every building inside a box of [south, west, north, east]. */
async function buildingsIn(box, take, say, more = []) {
  const out = [];
  await overtureRows("buildings/building", "buildings", box, ["sources", "height", "is_underground", "geometry", ...more], (r) => out.push(...take(r)), say);
  return out;
}

/** Every building inside a box of [south, west, north, east] that OpenStreetMap doesn't supply. */
export async function overturePieces(box, say = () => {}) {
  const out = await buildingsIn(box, (r) => [pieceOf(r)].filter(Boolean), say);
  const by = Object.entries(Object.groupBy(out, (q) => q.found)).map(([k, v]) => `${v.length} from ${k}`).join(", ");
  say(`Overture has ${out.length} buildings here that OpenStreetMap doesn't supply${by ? `: ${by}` : ""}.`);
  return out;
}

/** The rings of one building that comes from OpenStreetMap, each with its map id, its kind, and what the map says about its height. */
export function mappedOf(r) {
  const source = r.sources?.find((s) => s.dataset === "OpenStreetMap"), id = source?.record_id?.split("@")[0];
  if (!/^[wr]\d+$/.test(id ?? "") || r.is_underground) return [];
  // Overture sometimes takes a height from someone else, and says so.
  const theirs = r.sources.some((s) => s.dataset !== "OpenStreetMap" && /height|floors/.test(s.property ?? ""));
  const g = r.geometry, rings = g?.type === "Polygon" ? [g.coordinates[0]] : g?.type === "MultiPolygon" ? g.coordinates.map((p) => p[0]) : [], m = Number(r.height), floors = Number(r.num_floors);
  return rings.filter((ring) => ring.length > 3).map((ring) => ({ id, kind: r.class ?? "yes", ring: ring.slice(0, -1), ...(!theirs && m >= 2 && m <= 830 && { m }), ...(!theirs && floors >= 1 && floors <= 200 && { floors }) }));
}

/** Every building inside a box that comes from OpenStreetMap, for a network or a map that can't ask OpenStreetMap itself. In order of map id, because the files arrive in any order. */
export async function mappedBuildings(box, say = () => {}) {
  const out = await buildingsIn(box, mappedOf, say, ["num_floors", "class"]);
  return out.sort((a, b) => (a.id < b.id ? -1 : a.id > b.id ? 1 : a.ring[0][0] - b.ring[0][0] || a.ring[0][1] - b.ring[0][1]));
}
