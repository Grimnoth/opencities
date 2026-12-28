// Brownsea Castle, the Russell-Cotes museum and Poole's Custom House as sections. All three are old enough to be free of copyright.
// The entrance to Bournemouth Pier and the International Centre behind it are recent, so they stay plain blocks and only get their colors.
// Their outlines follow OpenStreetMap and their heights the Environment Agency's laser scan. Battlements, bays, chimneys and colors follow photos, and are estimates.
// Run with: node site/scripts/art/bournemouth-landmarks.mjs places/gb/bournemouth-and-poole
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { METERS } from "../../../packages/opencities/src/builder/geo.mjs";

const { PI, cos, floor, hypot, round, sin } = Math;
const folder = process.argv[2], { center } = JSON.parse(readFileSync(join(folder, "place.json"), "utf8")), kx = METERS * cos((center[0] * PI) / 180), day = "2026-12-27", SCAN = "https://environment.data.gov.uk/survey";
/** Corners in half meters from the map's center, as the map itself counts, to meters. */
const half = (...l) => Array.from({ length: l.length / 2 }, (_, i) => [l[2 * i] / 2, l[2 * i + 1] / 2]);
const spot = ([x, y]) => [round((center[0] + y / METERS) * 1e7) / 1e7, round((center[1] + x / kx) * 1e7) / 1e7];
const box = (O, u, v, u0, u1, v0, v1) => [[u0, v0], [u1, v0], [u1, v1], [u0, v1]].map(([a, b]) => [O[0] + a * u[0] + b * v[0], O[1] + a * u[1] + b * v[1]]);
const ringOf = ([x, y], r, n = 16, turn = 0) => Array.from({ length: n }, (_, i) => [x + r * cos((i / n) * 2 * PI + turn), y + r * sin((i / n) * 2 * PI + turn)]);
const at = (O, u, v, a, b) => [O[0] + a * u[0] + b * v[0], O[1] + a * u[1] + b * v[1]], frame = (a, b) => { const l = hypot(b[0] - a[0], b[1] - a[1]), u = [(b[0] - a[0]) / l, (b[1] - a[1]) / l]; return { long: l, u, v: [u[1], -u[0]] }; };

function save(id, name, height, photos, notes, draw) {
  const sections = [], add = (ring, top, wall, o = {}) => sections.push({ outline: ring.map(spot), ...(o.base && { base: o.base }), top, ...(o.roof && { roof: o.roof, roofHeight: o.high }), wall, ...(o.cover && { roofColor: o.cover }), windows: o.windows ?? "none" });
  /** The raised teeth of a battlement along a wall's edge. */
  const teeth = (ring, y, wall, high = 0.8) => ring.forEach((a, i) => { const b = ring[(i + 1) % ring.length], { long, u, v } = frame(a, b), n = Math.max(1, floor(long / 2)); for (let k = 0; k < n; k++) { const s = ((k + 0.5) * long) / n; add(box(a, u, v, s - 0.5, s + 0.5, -0.4, 0), y + high, wall, { base: y }); } });
  draw({ add, teeth });
  mkdirSync(join(folder, "buildings"), { recursive: true });
  writeFileSync(join(folder, "buildings", `${id}.json`), `${JSON.stringify({ id, name, by: "MrBigleg", ...(height && { facts: { height: { value: height, source: SCAN, checked: day } } }), shapeSources: [SCAN, `https://www.openstreetmap.org/way/${id.slice(1)}`, ...photos.map((p) => `https://commons.wikimedia.org/wiki/File:${encodeURIComponent(p.replaceAll(" ", "_"))}`)], notes, sections })}\n`);
  console.log(name, sections.length, "sections");
}
const SAME = "The outline follows OpenStreetMap, and the heights the laser scan. The smaller parts and the colors are estimated from photos.";

save("w122219687", "Brownsea Castle", 20.3, ["Brownsea Castle seen from sea.jpg", "Branksea Castle, Brownsea Island, Dorset - geograph.org.uk - 1879130.jpg"], SAME, ({ add, teeth }) => {
  const BRICK = "#8d5a45", OLD = "#8b6f58", STONE = "#a7a294", LEAD = "#7c7d7a", SLATE = "#77766f", [A, B, C, D] = half(-5388, -5288, -5368, -5275, -5383, -5251, -5403, -5264), { u, v, long } = frame(A, B), W = { windows: "separate" };
  // The lower wings, the old square keep, and the grey front that was added toward the sea.
  add(half(-5373, -5208, -5379, -5211, -5389, -5219, -5400, -5232, -5416, -5244, -5426, -5253, -5435, -5263, -5431, -5273, -5412, -5291, -5399, -5300, -5386, -5297, -5383, -5301, -5352, -5275, -5359, -5268, -5371, -5254, -5380, -5240, -5363, -5230, -5312, -5193, -5322, -5182, -5369, -5210), 11.5, BRICK, { ...W, cover: SLATE, roof: "flat", high: 0 });
  add([A, B, C, D], 19.4, OLD, { ...W, cover: LEAD }); teeth([A, B, C, D], 19.4, OLD, 0.9);
  const front = box(A, u, v, -1.6, long - 0.4, 0, 7.1); add(front, 12.2, STONE, { ...W, cover: LEAD }); teeth(front, 12.2, STONE);
  const wing = box(A, u, v, long - 0.4, long + 5.6, -6, 4.7); add(wing, 14.8, STONE, { ...W, cover: LEAD }); teeth(wing, 14.8, STONE);
  // The stair tower with eight sides, and the round tower at the far end.
  const T = at(A, u, v, long + 6.6, 2.6), tower = ringOf(T, 2.6, 8, PI / 8); add(tower, 16, STONE, { ...W, cover: LEAD }); teeth(tower, 16, STONE, 0.7); add(ringOf(T, 1.4, 8, PI / 8), 18, STONE, { base: 16, roof: "pointed", high: 0.8, cover: LEAD });
  const far = ringOf(half(-5319, -5191)[0], 3, 16); add(far, 12.4, BRICK, { ...W, cover: LEAD }); teeth(far, 12.4, BRICK, 0.8);
});

save("w119347194", "Russell-Cotes Art Gallery & Museum", undefined, ["Frontage of the Russell-Cotes Art Gallery and Museum.jpg", "Casa Vittoriana Bornemouth.jpg"], SAME, ({ add }) => {
  const CREAM = "#e6dfc9", TILE = "#9a6048", GREEN = "#3c5347", LEAD = "#8c9490", [SW, SE, NE, NW] = half(6921, 1242, 6963, 1220, 6976, 1244, 6934, 1267), { u, long } = frame(SW, SE), v = [u[1], -u[0]], mid = long / 2, W = { windows: "separate" };
  add(half(6899, 1290, 6879, 1265, 6919, 1243, 6920, 1238, 6924, 1233, 6970, 1215, 6974, 1218, 7010, 1212, 7049, 1228, 7047, 1233, 7025, 1240, 7023, 1238, 6973, 1253, 6973, 1259, 6960, 1263, 6957, 1259), 7, CREAM, { ...W, cover: LEAD });
  add([SW, SE, NE, NW], 13.2, CREAM, { ...W, roof: "pointed", high: 2.8, cover: TILE });
  // The veranda below, then two round bays with tall pointed roofs and a flat-topped one between them.
  add(box(SW, u, v, 0.4, long - 0.4, 0, 2.7), 6.6, GREEN, { windows: "glass", cover: LEAD });
  for (const s of [-1, 1]) { const p = at(SW, u, v, mid + s * 6.3, 0.3); add(ringOf(p, 2.7), 10.6, CREAM, { ...W, cover: LEAD }); add(ringOf(p, 3.1), 9.3, GREEN, { base: 9.1, cover: GREEN }); add(ringOf(p, 2.6), 15.2, TILE, { base: 10.6, roof: "pointed", high: 4.5, cover: TILE }); }
  add(box(SW, u, v, mid - 2.8, mid + 2.8, -2.6, 1.6), 10.4, CREAM, { ...W, cover: LEAD });
  for (let i = 0; i < 6; i++) add(box(SW, u, v, mid - 2.7 + i * 0.25, mid + 2.7 - i * 0.25, -2.5 + i * 0.12, 1.5 - i * 0.25), 11 + i * 0.6, TILE, { base: 10.4 + i * 0.6, cover: TILE });
  for (const [a, b] of [[1, -4], [long - 1, -4], [mid + 3.6, -7]]) add(box(at(SW, u, v, a, b), u, v, -0.5, 0.5, -0.9, 0.9), 14.4, CREAM, { base: 9, cover: TILE });
});

save("w354954267", "Custom House", undefined, ["Custom House, The Quay, Poole (NHLE Code 1275358) (September 2025).jpg"], SAME, ({ add }) => {
  const BRICK = "#8c4a3c", SLATE = "#6f706b", WHITE = "#e4e2da", ring = half(-9722, 82, -9744, 72, -9736, 50, -9711, 49), { u, v } = frame(ring[2], ring[3]);
  add(ring, 9, BRICK, { windows: "separate", cover: SLATE });
  const m = ring.reduce((s, p) => [s[0] + p[0] / 4, s[1] + p[1] / 4], [0, 0]), wide = ring.map(([x, y]) => [m[0] + (x - m[0]) * 1.05, m[1] + (y - m[1]) * 1.05]);
  add(wide, 9.3, WHITE, { base: 9, cover: SLATE }); add(wide, 11.6, SLATE, { base: 9.3, roof: "pointed", high: 2.2, cover: SLATE });
  for (const [a, b] of [[1.2, -5], [11, -5], [2.6, -11]]) add(box(at(ring[2], u, v, a, b), u, v, -0.5, 0.5, -0.8, 0.8), 13, BRICK, { base: 8, cover: "#9a5a45" });
});

// These two take their blocks from the map itself.
const { parts, buildings } = JSON.parse(readFileSync(join(folder, "scene.json"), "utf8")), PLAIN = "Plain blocks. The outline follows OpenStreetMap, and the heights the laser scan. The colors are estimated from photos.";
save("w93127302", "Bournemouth Pier entrance", undefined, ["Bournemouth Pier Oct 2026.jpg"], PLAIN, ({ add }) => {
  const [, ...ring] = parts.find((p) => p[9] === "w93127302").slice(9);
  add(half(...ring), 5.4, "#ebe7dd", { windows: "separate", cover: "#a5694f" }); add(half(...ring), 11.6, "#a5694f", { base: 5.4, roof: "pointed", high: 6.1, cover: "#a5694f" });
});
save("w117685374", "Bournemouth International Centre", undefined, ["Bournemouth Pier Oct 2026.jpg"], PLAIN, ({ add }) => {
  const whole = buildings.find(([id]) => id === "w117685374"), BRICK = "#9a5b47", ROOF = "#8a6a5e";
  add(half(...whole.slice(2)), whole[1] / 2, BRICK, { windows: "bands", cover: ROOF });
  for (const p of parts) if (p[9] === "w117685374") add(half(...p.slice(10)), p[0] / 2, BRICK, { cover: ROOF });
});
