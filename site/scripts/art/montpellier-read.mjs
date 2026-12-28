// Reads buildings from Montpellier's official 3D model, "Bâtiments 3D", which draws every roof plane, dormer and spire of the 31 communes.
// Put the unpacked batches (Batch*_bati_2020.zip) in .cache/bat3d/b. The city shares them under the ODbL:
// https://data.montpellier3m.fr/dataset/batiments-3d-de-la-ville-et-metropole-de-montpellier
//   node site/scripts/art/montpellier-read.mjs      finds every building in montpellier-list.mjs, and keeps it in .cache/bat3d/all. Takes a few minutes, once.
import { spawn } from "node:child_process";
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { basename, dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { lambert93 } from "../../../packages/opencities/src/builder/france.mjs";
import { ANTIGONE, LEZ, NEW, OLD } from "./montpellier-list.mjs";

/** The buildings of one batch with their first corner within `near` (a test on [east, north]): each one's number, height, ground, and surfaces as [kind, rings], in Lambert 93 and meters above the sea. */
export async function* buildings(zip, near = () => true) {
  const p = spawn("unzip", ["-p", zip]), END = "ityObjectMember>";
  let left = "";
  for await (const piece of p.stdout.setEncoding("latin1")) {
    const from = Math.max(0, left.length - END.length);
    left += piece;
    let start = 0;
    // Some batches write <core:cityObjectMember> and others leave out "core:", so only closing tags after "</" count.
    for (let end = left.indexOf(END, from); end >= 0; end = left.indexOf(END, end + END.length)) {
      const open = left.lastIndexOf("<", end);
      if (left[open + 1] !== "/") continue;
      const text = left.slice(start, end), first = text.match(/<gml:pos(?:List)?\b[^>]*>\s*([\d.]+)\s+([\d.]+)/);
      if (first && near([Number(first[1]), Number(first[2])])) yield read(text);
      start = end + END.length;
    }
    left = left.slice(start);
  }
}

function read(text) {
  const surfaces = [];
  for (const [, kind, body] of text.matchAll(/<bldg:(RoofSurface|WallSurface|GroundSurface|OuterCeilingSurface|OuterFloorSurface|ClosureSurface)\b[^>]*>([\s\S]*?)<\/bldg:\1>/g))
    for (const [, polygon] of body.matchAll(/<gml:Polygon\b[^>]*>([\s\S]*?)<\/gml:Polygon>/g))
      surfaces.push([kind.replace("Surface", ""), [...polygon.matchAll(/<gml:LinearRing\b[^>]*>([\s\S]*?)<\/gml:LinearRing>/g)].map(([, ring]) => {
        const n = [...ring.matchAll(/<gml:pos(?:List)?\b[^>]*>([^<]*)</g)].flatMap((m) => m[1].trim().split(/\s+/).map(Number)), out = [];
        for (let i = 0; i + 2 < n.length; i += 3) out.push([n[i], n[i + 1], n[i + 2]]);
        return out.slice(0, -1);
      })]);
  const all = surfaces.flatMap((s) => s[1].flat());
  return { id: text.match(/<bldg:Building gml:id="([^"]+)"/)?.[1], high: Number(text.match(/measuredHeight[^>]*>([^<]+)/)?.[1]), surfaces, box: [0, 1, 2].flatMap((k) => all.reduce(([a, b], q) => [Math.min(a, q[k]), Math.max(b, q[k])], [Infinity, -Infinity])) };
}

export const batches = (folder) => readdirSync(folder).filter((f) => /^Batch\d+_/.test(f)).map((f) => join(folder, f));

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "../../.."), PLACE = join(ROOT, "places/fr/montpellier"), RAW = join(ROOT, ".cache/bat3d");
const read1 = (f) => JSON.parse(readFileSync(f, "utf8"));
export const inside = ([x, y], g) => { let c = false; for (let i = 0, j = g.length - 1; i < g.length; j = i++) if (g[i][1] > y !== g[j][1] > y && x < ((g[j][0] - g[i][0]) * (y - g[i][1])) / (g[j][1] - g[i][1]) + g[i][0]) c = !c; return c; };

/** The outlines of buildings on the map, by map id, as rings of [lat, lon]. A building that a model has replaced is no longer in the scene, so its outline is kept from before. */
export function outlines() {
  const file = join(RAW, "outlines.json"), kept = existsSync(file) ? read1(file) : {}, scene = read1(join(PLACE, "scene.json")), [lat, lon] = read1(join(PLACE, "place.json")).center, k = 222640, kx = k * Math.cos((lat * Math.PI) / 180), now = {};
  const add = (id, list) => { const ring = []; for (let i = 0; i + 1 < list.length; i += 2) ring.push([lat + list[i + 1] / k, lon + list[i] / kx]); (now[id] ??= []).push(ring); };
  for (const [id, , ...ring] of scene.buildings) add(id, ring.filter((v) => typeof v === "number"));
  for (const part of scene.parts) add(part[9], part.slice(10).filter((v) => typeof v === "number"));
  const all = { ...kept, ...now };
  mkdirSync(RAW, { recursive: true });
  writeFileSync(file, JSON.stringify(all));
  return all;
}
export const onLez = ([lat, lon]) => lat > LEZ.south && lat < LEZ.north && lon > LEZ.west && lon < LEZ.east;
export const inAntigone = ([lat, lon]) => lat > ANTIGONE.south && lat < ANTIGONE.north && lon > ANTIGONE.west && lon < ANTIGONE.east;

/** Keeps the buildings of one batch that stand on a wanted outline. `on` is the share of each one's roofs that lies on it. */
async function keep(zip) {
  const wanted = Object.entries(outlines()).filter(([id, g]) => OLD[id] || NEW[id] || inAntigone(g[0][0]) || onLez(g[0][0])).map(([id, g]) => { const rings = g.map((r) => r.map((q) => lambert93(...q))), p = rings.flat(); return { id, rings, box: [0, 1].flatMap((k) => [Math.min(...p.map((q) => q[k])) - 60, Math.max(...p.map((q) => q[k])) + 60]) }; }), out = [];
  for await (const b of buildings(zip, ([x, y]) => wanted.some(({ box: [w, e, s, n] }) => x > w && x < e && y > s && y < n))) {
    const roofs = b.surfaces.filter(([kind, r]) => kind === "Roof" && r[0]?.length > 2).map(([, r]) => middle(r[0])).filter((m) => m[2] > 0.5), whole = roofs.reduce((t, m) => t + m[2], 0);
    b.on = {};
    for (const w of wanted) { const share = roofs.filter((m) => w.rings.some((r) => inside(m, r))).reduce((t, m) => t + m[2], 0); if (share > 0.15 * whole || share > 30) b.on[w.id] = Math.round((share / whole) * 100) / 100; }
    if (Object.keys(b.on).length) out.push(b);
  }
  mkdirSync(join(RAW, "all"), { recursive: true });
  writeFileSync(join(RAW, "all", `${basename(zip, ".zip")}.json`), JSON.stringify(out));
  console.log(basename(zip), out.length);
}
/** The middle of a ring seen from above, and its area. */
export function middle(r) { const [ox, oy] = r[0]; let a = 0, x = 0, y = 0; r.forEach((p, i) => { const q = r[(i + 1) % r.length], k = (p[0] - ox) * (q[1] - oy) - (q[0] - ox) * (p[1] - oy); a += k; x += (p[0] + q[0] - 2 * ox) * k; y += (p[1] + q[1] - 2 * oy) * k; }); return Math.abs(a) < 1e-6 ? [ox, oy, 0] : [ox + x / 3 / a, oy + y / 3 / a, Math.abs(a) / 2]; }
/** Everything that `keep` found, by map id. */
export function kept() { const by = {}; for (const f of readdirSync(join(RAW, "all"))) for (const b of read1(join(RAW, "all", f))) for (const id of Object.keys(b.on)) (by[id] ??= []).push(b); return by; }

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const one = process.argv[2];
  if (one) await keep(one);
  else {
    outlines();
    // Unpacking takes a whole core for each batch, so four at a time.
    const list = batches(join(RAW, "b"));
    await Promise.all([0, 1, 2, 3].map(async () => { for (let zip; (zip = list.pop()); ) await new Promise((done, stop) => spawn(process.execPath, [process.argv[1], zip], { stdio: "inherit" }).on("exit", (code) => (code ? stop(new Error(`${zip} failed`)) : done()))); }));
  }
}
