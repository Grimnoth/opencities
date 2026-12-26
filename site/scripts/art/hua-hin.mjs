// Landmarks of Hua Hin, in Thailand, as sections: the old railway station and its royal pavilion, the seven kings of Rajabhakti Park, the old Railway Hotel and the Hilton's stepped tower.
// The outlines are from OpenStreetMap. Everything without a source is estimated from openly licensed photos on Wikimedia Commons.
// Run with: node site/scripts/art/hua-hin.mjs GITHUB_USERNAME
import { mkdirSync, writeFileSync } from "node:fs";

const by = process.argv[2], out = new URL("../../../places/th/hua-hin/buildings/", import.meta.url), TODAY = "2026-12-26";
if (!by) throw new Error("Give your GitHub username.");
const { cos, sin, PI } = Math, KY = 111320, osm = (id) => `https://www.openstreetmap.org/way/${id}`, photo = (name) => `https://commons.wikimedia.org/wiki/File:${encodeURIComponent(name.replaceAll(" ", "_"))}`;

/** Sections around a spot. `turn` is how far the building's long side is turned from east, counterclockwise in degrees. */
function draw([lat, lon], turn = 0) {
  const list = [], c = cos((turn * PI) / 180), s = sin((turn * PI) / 180), kx = KY * cos((lat * PI) / 180);
  const at = ([u, v]) => [lat + (u * s + v * c) / KY, lon + (u * c - v * s) / kx].map((n) => Math.round(n * 1e7) / 1e7);
  const add = (ring, base, top, wall, more = {}) => list.push({ outline: ring.map(at), ...(base > 0 && { base: r2(base) }), top: r2(top), windows: "none", wall, roofColor: wall, ...more });
  const d = {
    list, add,
    box: (u0, v0, u1, v1, base, top, wall, more) => add([[u0, v0], [u1, v0], [u1, v1], [u0, v1]], base, top, wall, more),
    ring: (r, base, top, wall, { n = 8, u = 0, v = 0, off = 0, long = 1, ...more } = {}) => add(Array.from({ length: n }, (_, i) => { const a = ((i + off) / n) * 2 * PI; return [u + r * long * cos(a), v + r * sin(a)]; }), base, top, wall, more),
    /** A round body from [height, radius] pairs, in thin steps. */
    turned(pairs, wall, { step = 0.4, ...more } = {}) {
      for (let i = 0; i + 1 < pairs.length; i++) { const [a, p] = pairs[i], [b, q] = pairs[i + 1], n = Math.max(1, Math.round((b - a) / step)); for (let k = 0; k < n; k++) d.ring(p + ((q - p) * (k + 0.5)) / n, a + ((b - a) * k) / n, a + ((b - a) * (k + 1)) / n, wall, more); }
    },
  };
  return d;
}
const r2 = (n) => Math.round(n * 100) / 100;
mkdirSync(out, { recursive: true });
const save = (id, name, d, { height, ...more }) => writeFileSync(new URL(`${id}.json`, out), JSON.stringify({ id, ...(name && { name }), by, ...(height && { facts: { height: { ...height, checked: TODAY } } }), ...more, sections: d.list }, null, 1) + "\n");
const RED = "#9e3a3f", TILE = "#a4524a", CREAM = "#ead9ad", WHITE = "#eeebe4", SHADE = "#d6d3cb", BRONZE = "#5b4a3a", DARK = "#4a3d31", GLASS = "#6f8a96";

// The old station: cream boards in red frames, under one long red roof that also covers the platform on the west side.
{
  const d = draw([12.5673224, 99.9547045], 15.3);
  d.box(-8.6, -21.5, 8.6, 21.5, 0, 0.5, "#c9b9a4"); d.box(-1.6, -19.6, 6.8, 6, 0.5, 4.3, CREAM); d.box(-1.6, 12.5, 6.8, 19.6, 0.5, 4.3, CREAM); d.box(-1.4, 6, 1, 12.5, 0.5, 4.3, CREAM);
  for (const x of [-1.7, 6.8]) { for (let v = -19.6; v <= 19.7; v += 2.45) if (x < 0 || v < 6.1 || v > 12.2) d.box(x, v - 0.1, x + 0.15, v + 0.1, 0.5, 4.3, RED); for (const [a, b] of [[-19.6, 6], [12.5, 19.6]]) { d.box(x, a, x + 0.12, b, 1.4, 1.55, RED); d.box(x, a, x + 0.12, b, 3, 3.15, RED); } }
  for (const x of [-7.6, 8]) for (let v = -20; v <= 20.1; v += 5) d.box(x - 0.16, v - 0.16, x + 0.16, v + 0.16, 0.5, 4.3, RED);
  d.box(-8.6, -21.5, 8.6, 21.5, 4.3, 7.9, RED, { roof: "gable", roofHeight: 3.3, roofColor: TILE, ridge: "long" });
  // Two raised gables cross the roof and face the town.
  for (const [v, w, h] of [[9.2, 4.2, 9], [-10, 3.6, 8.4]]) { d.box(-3, v - w, 8.9, v + w, 4.4, h, CREAM, { roof: "gable", roofHeight: 3, roofColor: TILE, ridge: "long" }); d.box(8.9, v - w, 9.05, v + w, 4.4, 4.75, RED); }
  d.box(-0.12, 9.1, 0.12, 9.34, 9, 10.3, RED);
  save("w539369197", "Hua Hin Railway Station", d, { shapeSources: [osm(539369197), photo("Hua Hin Railway Station 20160805.jpg"), photo("Hua Hin Railway Station (12249923185).jpg")], notes: "The height of about 9 m, the roofs, the platform posts and the colors are estimated from photos. Trains now stop at the raised station beside it, which isn't drawn." });
}
// The royal waiting room: a small wooden hall under three steep crossed roofs.
{
  const d = draw([12.5677124, 99.9546117], 15.7), roof = (u, v, base, top, rh, ridge) => d.box(-u, -v, u, v, base, top, RED, { roof: "gable", roofHeight: rh, roofColor: TILE, ridge });
  d.box(-4.5, -6.9, 4.5, 6.9, 0, 0.7, SHADE); d.box(-3.4, -5.6, 3.4, 5.6, 0.7, 4.4, CREAM);
  for (const v of [-5.65, -3.4, -1.15, 1.15, 3.4, 5.65]) for (const u of [-3.45, 3.45]) d.box(u - 0.12, v - 0.12, u + 0.12, v + 0.12, 0.7, 4.4, RED);
  for (const u of [-1.1, 1.1]) for (const v of [-5.65, 5.65]) d.box(u - 0.12, v - 0.12, u + 0.12, v + 0.12, 0.7, 4.4, RED);
  for (const v of [-4.5, -2.3, 0, 2.3, 4.5]) for (const u of [-3.42, 3.42]) d.box(u - 0.03, v - 0.4, u + 0.03, v + 0.4, 2, 3.4, "#5d5648");
  roof(4.5, 6.9, 4.4, 6.2, 1.6, "long"); d.box(-2.9, -5, 2.9, 5, 5.4, 6.6, CREAM); roof(3.2, 5.6, 6.4, 9.2, 2.6, "long"); d.box(-4.4, -2.3, 4.4, 2.3, 4.8, 9, CREAM, { roof: "gable", roofHeight: 3.3, roofColor: TILE, ridge: "long" });
  for (const [u, v] of [[-4.4, 0], [4.4, 0], [0, -5.6], [0, 5.6]]) d.box(u - 0.1, v - 0.1, u + 0.1, v + 0.1, 8.6, 10.2, RED);
  d.ring(0.35, 9.1, 11, RED, { n: 6, roof: "pointed", roofHeight: 1.7 });
  save("w405404432", "Royal Waiting Room", d, { shapeSources: [osm(405404432), photo("Hua Hin railway station 3.jpg")], notes: "The height of about 11 m, the crossed roofs and the colors are estimated from a photo." });
}
// Rajabhakti Park: seven bronze kings, each 13.9 m tall, on a white base 8 m high. The figures are simplified and don't try to be portraits.
{
  const d = draw([12.5030472, 99.9631194], -31), BASE = [[-1.74, 98.29], [-13.86, 57.33], [-19.45, 29.83], [-21.88, 7.57], [-20.97, -4.13], [-20.12, -15.18], [-16.85, -31.92], [-10.49, -60.07], [-0.33, -93.69], [27.94, -84.81], [17.82, -55.53], [11.64, -30.38], [8.28, -13.76], [6.42, 3.21], [6.76, 15.93], [8.89, 30.59], [13.35, 55.03], [24.66, 91.7]], KINGS = [[12.78, -79.58], [5.26, -53.49], [-2.16, -28.7], [-4.97, 0.9], [-0.39, 26.09], [4.3, 53.39], [11.58, 77.49]];
  d.add(BASE, 0, 2.2, SHADE);
  // The wall follows the line of the statues, and runs on past the last one at both ends.
  const [a, b] = [KINGS[0], KINGS[1]], [y, z] = [KINGS.at(-2), KINGS.at(-1)], on = (p, q, t) => [p[0] + (p[0] - q[0]) * t, p[1] + (p[1] - q[1]) * t], line = [on(a, b, 0.4), ...KINGS, on(z, y, 0.4)];
  for (let k = 0; k + 1 < line.length; k++) { const [p, q] = [line[k], line[k + 1]]; for (const [half, low, high, c] of [[9, 2.2, 4, WHITE], [6.5, 4, 5.6, WHITE], [6.8, 5.6, 5.9, SHADE]]) d.add([[p[0] - half, p[1]], [p[0] + half, p[1]], [q[0] + half, q[1]], [q[0] - half, q[1]]], low, high, c); }
  KINGS.forEach(([u, v], k) => {
    const S = 13.9, h = (t) => 8 + S * t, r = (radius, from, to, more = {}) => d.ring(radius, h(from), h(to), BRONZE, { ...more, u: u + (more.u ?? 0), v: v + (more.v ?? 0) });
    d.box(u - 3.4, v - 3.4, u + 3.4, v + 3.4, 5.9, 7.7, WHITE); d.box(u - 3.7, v - 3.7, u + 3.7, v + 3.7, 7.7, 8, SHADE); d.box(u + 3.4, v - 1.6, u + 3.46, v + 1.6, 6.3, 7.3, DARK);
    for (const side of [-1, 1]) { r(0.62, 0, 0.06, { v: side * 1.05, u: 0.35 }); r(0.52, 0.06, 0.26, { v: side * 0.95 }); r(0.72, 0.26, 0.45, { v: side * 0.72 }); r(0.42, 0.62, 0.79, { v: side * 1.75 }); r(0.36, 0.46, 0.63, { v: side * 1.95, u: 0.5 }); }
    r(1.45, 0.34, 0.5, { long: 0.75 }); r(1.15, 0.5, 0.6, { long: 0.75 }); r(1.4, 0.6, 0.74, { long: 0.7 }); r(1.6, 0.74, 0.8, { long: 0.62 }); r(0.4, 0.8, 0.84); r(0.62, 0.84, 0.9); r(0.58, 0.9, k % 3 ? 0.94 : 1);
    // Some wear a brimmed hat, others a tall crown, and most hold a sword or a staff.
    if (k % 3 === 1) { r(1.15, 0.94, 0.955); r(0.5, 0.955, 1); } else if (k % 3 === 2) r(0.5, 0.94, 1, { roof: "pointed", roofHeight: 0.8 });
    if (k !== 6) d.box(u + 0.75, v + 2.15, u + 0.93, v + 2.33, 8, h(k === 1 ? 0.99 : 0.6), DARK);
  });
  save("w398541585", "Rajabhakti Park", d, { height: { value: 21.9, source: "https://en.wikipedia.org/wiki/Rajabhakti_Park" }, shapeSources: [osm(398541585), "https://en.wikipedia.org/wiki/Rajabhakti_Park", photo("Rajabhakti Park Hua Hin - panoramio.jpg"), photo("P1050245 Rajabhakti Park Hua Hin.jpg")], notes: "The height is that of the statues, 13.9 m on average, and their base, 8 m. The statues stand where OpenStreetMap has them. The figures are simplified and all alike in build, and are not portraits. The steps of the base and the colors are estimated from photos." });
}
// The old Railway Hotel, now the Centara Grand: long white wings of two floors with open galleries, under red roofs. `wings` are [u0, v0, u1, v1], each with its own roof.
const hotel = (id, at, turn, wings, name) => {
  const d = draw(at, turn);
  for (const [u0, v0, u1, v1] of wings) {
    const along = u1 - u0 > v1 - v0, posts = (n0, n1) => Array.from({ length: Math.max(2, Math.round((n1 - n0) / 5)) + 1 }, (_, k, n = Math.max(2, Math.round((n1 - n0) / 5))) => n0 + ((n1 - n0) * k) / n);
    d.box(u0, v0, u1, v1, 0, 0.6, SHADE); d.box(u0 + (along ? 0 : 1.9), v0 + (along ? 1.9 : 0), u1 - (along ? 0 : 1.9), v1 - (along ? 1.9 : 0), 0.6, 7.6, WHITE, { windows: "separate" });
    d.box(u0, v0, u1, v1, 3.9, 4.2, WHITE); d.box(u0, v0, u1, v1, 7.3, 7.7, WHITE);
    for (const t of along ? posts(u0 + 0.2, u1 - 0.2) : posts(v0 + 0.2, v1 - 0.2)) for (const e of along ? [v0 + 0.15, v1 - 0.15] : [u0 + 0.15, u1 - 0.15]) { const [u, v] = along ? [t, e] : [e, t]; d.box(u - 0.12, v - 0.12, u + 0.12, v + 0.12, 0.6, 7.3, WHITE); }
    for (const e of along ? [v0, v1 - 0.1] : [u0, u1 - 0.1]) for (const [low, high] of [[4.9, 5], [5.2, 5.3]]) along ? d.box(u0, e, u1, e + 0.1, low, high, WHITE) : d.box(e, v0, e + 0.1, v1, low, high, WHITE);
    d.box(u0 - 0.5, v0 - 0.5, u1 + 0.5, v1 + 0.5, 7.7, 11.6, WHITE, { roof: "gable", roofHeight: 3.8, roofColor: "#a8483c", ridge: "long" });
  }
  save(id, name, d, { shapeSources: [osm(Number(id.slice(1))), photo("Centara Grand - former Sofitel - panoramio.jpg"), photo("Centara Grand - panoramio.jpg")], notes: "Two floors under a steep roof make about 11.6 m. The height, the galleries and the colors are estimated from photos." });
};
hotel("w539435649", [12.5679982, 99.9617324], 7.4, [[-21.5, -36, -7.4, 32], [-15, 31, 6, 44.6], [-9, -48.6, 30.1, -34.4]], "Centara Grand, the former Railway Hotel");
hotel("w539435651", [12.5682535, 99.9607774], 9.2, [[-41.2, -4, -26.9, 70.2], [-31, -14.6, 40, -0.2], [39.7, -23.8, 55.2, -6]], "Centara Grand, the former Railway Hotel");
hotel("w541643014", [12.5685186, 99.9620448], 8.9, [[8.5, -8, 22.8, 75.8], [-30.6, -22, 12, -7.8]], "Centara Grand, the former Railway Hotel");

// The Hilton: a slab whose sea end steps down, with a taller part at the back.
{
  const d = draw([12.5706867, 99.9611625], 31.2), V0 = -11.7, V1 = 7.6, step = 3.25;
  d.box(-52, V0, 31.8, V1, 0, 7, SHADE, { windows: "bands" }); d.add([[31.8, V0], [37.2, -8], [38.6, -2.6], [37.6, 3.6], [31.8, V1]], 0, 7, SHADE, { windows: "bands" });
  const floors = (u0, u1, from, to) => { for (let y = from; y < to - 0.1; y += step) { d.box(u0, V0 + 1.2, u1, V1 - 1.2, y, y + step - 0.35, GLASS); d.box(u0, V0, u1, V1, y + step - 0.35, y + step, WHITE); for (const v of [V0, V1 - 0.12]) d.box(u0, v, u1, v + 0.12, y, y + 0.9, WHITE); for (let u = u0; u <= u1 + 0.1; u += (u1 - u0) / Math.max(1, Math.round((u1 - u0) / 8))) d.box(Math.min(u, u1 - 0.25), V0, Math.min(u, u1 - 0.25) + 0.25, V1, y, y + step - 0.35, WHITE); } };
  floors(-24, 4, 7, 7 + step * 13); floors(-52, -24, 7, 7 + step * 15);
  // Each step toward the sea is one or two floors lower than the last.
  for (let k = 0; k < 6; k++) floors(4 + k * 5.4, 4 + (k + 1) * 5.4, 7, 7 + step * (11 - k * 1.8 | 0));
  d.box(-51, V0 + 1, -29, V1 - 1, 55.75, 59, WHITE); d.box(-50, V0 + 2, -30, V1 - 2, 59, 60, SHADE); d.box(-20, V0 + 3, -6, V1 - 3, 49.25, 52, WHITE);
  save("w339859196", "Hilton Hua Hin", d, { shapeSources: [osm(339859196), photo("Hilton Hua Hin - panoramio.jpg")], notes: "The height of about 60 m is estimated by counting floors in a photo and from the width on the map. The steps, the balconies and the colors are estimated too." });
}
