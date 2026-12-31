// Gives Lyon's best-known churches their roofs and towers, which no list records: the map draws each as one flat block.
//   node site/scripts/art/lyon-churches.mjs
// Heights are measured from IGN's LiDAR HD surface and ground models (Licence Ouverte 2.0). Outlines come from OpenStreetMap, through the map's own scene. Walls, colors and the shape of the spires are estimated.
import { readFileSync, writeFileSync } from "node:fs";
import { area, inside, project } from "../../../packages/opencities/src/builder/geo.mjs";
import { lambert93 } from "../../../packages/opencities/src/builder/france.mjs";
import { getBytes } from "../../../packages/opencities/src/builder/net.mjs";

const PLACE = new URL("../../../places/fr/lyon", import.meta.url).pathname, SCAN = "https://www.data.gouv.fr/datasets/mns-lidar-hd", GROUND = "https://www.data.gouv.fr/datasets/mnt-lidar-hd";
const TILE = "#a5654c", SLATE = "#5f676e", STONE = "#cdc2ab";
const CHURCHES = { w60801683: "Église Saint-Nizier", w82254733: "Basilique Saint-Martin d'Ainay", w60798750: "Église Saint-Paul", w122356299: "Église Saint-Georges", w82260098: "Église Saint-François-de-Sales", w85639095: "Église du Bon-Pasteur", w84629829: "Église Notre-Dame-Saint-Vincent", w84631832: "Église Saint-Polycarpe", w45173893: "Église Sainte-Blandine", w40553093: "Église Saint-Irénée", w52067460: "Église Saint-André", w86972629: "Église Saint-Augustin", w62291050: "Église Saint-Joseph des Brotteaux", w40550808: "Église Saint-Just", w83999142: "Église Saint-Pierre-des-Terreaux", r1275295: "Église Saint-Bruno-les-Chartreux", r969500: "Église Rédemption" };
/** What stands over the roof on so few half meters of the scan that no shape is drawn for it. */
const LEFT_OUT = { w40550808: "The front ends in a narrow point 24.6 m up, about 1 m wide, which is left out.", r969500: "The ends of the transept have narrow points 39.2 m up, about 1 m wide, which are left out." };
const json = (f) => JSON.parse(readFileSync(`${PLACE}/${f}`, "utf8")), scene = json("scene.json"), p = project(json("place.json").center), only = process.argv[2];

/** Heights of one scan model on a grid of half meters around a spot, as a function of meters east and north. */
async function heights(kind, { lat, lon }, r) {
  const [E, N] = lambert93(lat, lon), n = Math.ceil(r * 4), e0 = Math.round(E - r), n0 = Math.round(N - r), [a, b] = lambert93(lat + 1e-3, lon), north = Math.atan2(a - E, b - N), size = n * n * 4;
  const bytes = await getBytes(`https://data.geopf.fr/wms-r?${new URLSearchParams({ SERVICE: "WMS", VERSION: "1.3.0", REQUEST: "GetMap", LAYERS: `IGNF_LIDAR-HD_${kind}_ELEVATION.ELEVATIONGRIDCOVERAGE.LAMB93`, STYLES: "", CRS: "EPSG:2154", BBOX: [e0, n0, e0 + n / 2, n0 + n / 2].join(","), WIDTH: n, HEIGHT: n, FORMAT: "image/x-bil;bits=32" })}`, { whole: (q) => q.length === size });
  const z = new Float32Array(bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + size)), c = Math.cos(north), d = Math.sin(north);
  return (x, y) => z[(n - 1 - Math.floor((N - n0 - x * d + y * c) * 2)) * n + Math.floor((E - e0 + x * c + y * d) * 2)];
}
const part = (list, f) => list[Math.floor((list.length - 1) * f)], sorted = (list) => [...list].sort((a, b) => a - b), round = (v) => Math.round(v * 2) / 2;

for (const [id, name] of Object.entries(CHURCHES)) {
  if (only && only !== id) continue;
  // The largest outline is the church. The first rows are for an ordinary building, the second for one with a roof.
  const rings = [...scene.buildings.filter((b) => b[0] === id).map((b) => b.slice(b.length % 2 ? 3 : 2)), ...scene.parts.filter((b) => b[9] === id).map((b) => b.slice(10))].map((f) => Array.from({ length: f.length / 2 }, (_, i) => [f[i * 2], f[i * 2 + 1]])).sort((a, b) => Math.abs(area(b)) - Math.abs(area(a)));
  if (!rings.length) throw new Error(`${name} (${id}) isn't on the map`);
  const xs = rings[0].map((q) => q[0]), ys = rings[0].map((q) => q[1]), mid = [(Math.min(...xs) + Math.max(...xs)) / 2, (Math.min(...ys) + Math.max(...ys)) / 2], ring = rings[0].map(([x, y]) => [(x - mid[0]) / 2, (y - mid[1]) / 2]), r = Math.max(...ring.flat().map(Math.abs)) + 6, at = p.from(mid);
  const [roof, ground] = await Promise.all([heights("MNS", at, r), heights("MNT", at, r)]);
  // The way the church runs: the turn whose rectangle around the outline is smallest.
  const turn = Array.from({ length: 180 }, (_, a) => (a * Math.PI) / 360).map((a) => { const u = ring.map(([x, y]) => x * Math.cos(a) + y * Math.sin(a)), v = ring.map(([x, y]) => y * Math.cos(a) - x * Math.sin(a)); return [(Math.max(...u) - Math.min(...u)) * (Math.max(...v) - Math.min(...v)), a]; }).sort((a, b) => a[0] - b[0])[0][1];
  const [c, s] = [Math.cos(turn), Math.sin(turn)], out = (u, v) => [u * c - v * s, u * s + v * c], cells = [], street = [];
  for (let u = -r * 1.4; u < r * 1.4; u += 0.5) for (let v = -r * 1.4; v < r * 1.4; v += 0.5) { const [x, y] = out(u, v); if (Math.abs(x) < r - 1 && Math.abs(y) < r - 1) { if (inside([x, y], ring)) cells.push({ u, v, z: roof(x, y) }); street.push(ground(x, y)); } }
  const foot = part(sorted(street), 0.5), all = sorted(cells.map((q) => q.z - foot)), low = part(all, 0.2);
  for (const q of cells) q.z -= foot;
  const seen = new Map(cells.map((q) => [`${q.u},${q.v}`, q]));
  /** Groups of cells side by side that pass a test. */
  const groups = (test) => { const left = new Map([...seen].filter(([, q]) => test(q.z))), found = []; for (const [k, q] of left) { left.delete(k); const list = [q]; for (const t of list) for (const [i, j] of [[0.5, 0], [-0.5, 0], [0, 0.5], [0, -0.5]]) { const n = `${t.u + i},${t.v + j}`, o = left.get(n); if (o) { left.delete(n); list.push(o); } } found.push(list); } return found; };
  const frame = (list, trim = 0.03) => { const u = sorted(list.map((q) => q.u)), v = sorted(list.map((q) => q.v)); return [part(u, trim) - 0.25, part(u, 1 - trim) + 0.25, part(v, trim) - 0.25, part(v, 1 - trim) + 0.25]; };
  const corners = ([u0, u1, v0, v1]) => [[u0, v0], [u1, v0], [u1, v1], [u0, v1]].map(([u, v]) => { const [x, y] = out(u, v), { lat, lon } = p.from([x * 2 + mid[0], y * 2 + mid[1]]); return [Math.round(lat * 1e6) / 1e6, Math.round(lon * 1e6) / 1e6]; });
  // The nave is the band along the church where most of its length is clearly higher than the aisles, and a transept is the same across it.
  const high = cells.filter((q) => q.z > Math.max(low + 2, part(all, 0.6) * 0.75)), spans = (key) => { const n = new Map(); for (const q of high) n.set(q[key], (n.get(q[key]) ?? 0) + 1); return n; };
  /** The longest run of rows that are at least `share` as full as the fullest one. */
  const band = (key, share) => { const n = spans(key), most = part(sorted([...n.values()]), 0.95), keys = sorted([...n.keys()].filter((k) => n.get(k) >= most * share)); let best = [0, 0], from = keys[0]; keys.forEach((k, i) => { if (i + 1 === keys.length || keys[i + 1] - k > 1.6) { if (k - from >= best[1] - best[0]) best = [from, k]; from = keys[i + 1]; } }); return [best[0] - 0.25, best[1] + 0.25, most]; };
  const full = frame(high, 0.03), alongU = full[1] - full[0] >= full[3] - full[2], [along, across] = alongU ? ["u", "v"] : ["v", "u"], [n0, n1] = band(across, 0.55), [l0, l1] = alongU ? full : full.slice(2), box = (a, b, c0, c1) => (alongU ? [a, b, c0, c1] : [c0, c1, a, b]);
  const rows = new Map(); for (const q of cells) if (q[across] >= n0 && q[across] <= n1 && q[along] >= l0 && q[along] <= l1) { const k = q[along]; if (!rows.has(k)) rows.set(k, []); rows.get(k).push(q); }
  const ridge = part(sorted([...rows.values()].map((g) => Math.max(...g.map((q) => q.z)))), 0.5), eave = Math.min(ridge - 1, part(sorted([...rows.values()].flat().filter((q) => q[across] < n0 + 1.5 || q[across] > n1 - 1.5).map((q) => q.z)), 0.6)), naveAt = box(l0, l1, n0, n1);
  // Columns where the high roof reaches well past the nave on both sides.
  const past = new Map(); for (const q of high) if (q[across] < n0 - 1 || q[across] > n1 + 1) past.set(q[along], (past.get(q[along]) ?? 0) + 1);
  const wings = sorted([...past].filter(([, n]) => n >= Math.max(6, (n1 - n0) * 0.6)).map(([k]) => k)), arm = wings.length >= 8 && wings.at(-1) - wings[0] < (l1 - l0) * 0.45 ? box(wings[0] - 0.25, wings.at(-1) + 0.25, ...(alongU ? full.slice(2) : full)) : null;
  const towersOver = (z0) => groups((z) => z > z0).filter((g) => g.length >= 24).sort((a, b) => b.length - a.length).slice(0, 4).map((g) => { const h = sorted(g.map((q) => q.z)), f = frame(g, 0.02), sides = [f[1] - f[0], f[3] - f[2]]; return { f, top: h.at(-1), shaft: Math.max(ridge + 1, part(h, 0.35)), wide: Math.min(...sides), long: Math.max(...sides) }; }).filter((t) => t.wide >= 3.5 && t.long < 16);
  // A dome or a high crossing may join the towers to the roof, so the cut goes up until they stand apart.
  const towers = [3.5, 6, 9, 12, 15].map((over) => towersOver(ridge + over)).find((found) => found.length) ?? [];
  const shape = rings[0].map((q) => { const { lat, lon } = p.from(q); return [Math.round(lat * 1e6) / 1e6, Math.round(lon * 1e6) / 1e6]; }), aisle = Math.min(low, eave - 0.5);
  const sections = [{ outline: shape, top: round(aisle), wall: STONE, roofColor: TILE, windows: "none" }, { outline: corners(naveAt), top: round(ridge), roof: "gable", roofHeight: round(Math.max(1, ridge - eave)), wall: STONE, roofColor: TILE, windows: "none" }, ...(arm ? [{ outline: corners(arm), top: round(ridge - 0.5), roof: "gable", ...((arm[1] - arm[0] > arm[3] - arm[2]) === alongU && { ridge: "short" }), roofHeight: round(Math.max(1, ridge - eave)), wall: STONE, roofColor: TILE, windows: "none" }] : []),
    ...towers.flatMap(({ f, top, shaft }) => { const spire = top - shaft; return [{ outline: corners(f), top: round(spire > 1.5 ? top : shaft), ...(spire > 1.5 && { roof: "pointed", roofHeight: round(spire) }), wall: STONE, roofColor: SLATE, windows: "none" }]; })];
  console.log(name.padEnd(34), `aisles ${round(aisle)} m, eaves ${round(eave)} m, ridge ${round(ridge)} m, nave ${(naveAt[1] - naveAt[0]).toFixed(0)} by ${(naveAt[3] - naveAt[2]).toFixed(0)} m${arm ? `, transept ${(arm[1] - arm[0]).toFixed(0)} by ${(arm[3] - arm[2]).toFixed(0)} m` : ""}, towers ${towers.map((t) => `${t.wide.toFixed(0)} by ${t.long.toFixed(0)} m, ${round(t.shaft)} to ${round(t.top)} m`).join("; ") || "none"}`);
  if (!process.env.DRAW_ONLY) writeFileSync(`${PLACE}/buildings/${id}.json`, `${JSON.stringify({ id, name, by: "trxphxle", shapeSources: [SCAN, GROUND], notes: `A plain shape. The aisles, the nave's roof and the towers are measured from IGN's laser scan by site/scripts/art/lyon-churches.mjs. Colors and the shape of the spires are estimated.${LEFT_OUT[id] ? ` ${LEFT_OUT[id]}` : ""}`, sections }, null, 2)}\n`);
}
