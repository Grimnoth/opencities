// The temples of Krabi, in Thailand, as sections: the white hall of Wat Kaew Korawaram, and the summit and the great chedi of the Tiger Cave Temple.
// The outlines are from OpenStreetMap. Everything else is estimated from openly licensed photos on Wikimedia Commons, apart from the heights named in `facts`.
// Modern landmarks, and those without a known date, are plain shapes in plain colors, and modern statues aren't drawn. Keep them so: LESSONS.md in the place's folder says why.
// Run with: node site/scripts/art/krabi.mjs GITHUB_USERNAME
import { mkdirSync, writeFileSync } from "node:fs";

const by = process.argv[2], out = new URL("../../../places/th/krabi/buildings/", import.meta.url), TODAY = "2026-12-26";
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
const save = (id, name, d, { height, ...more }) => writeFileSync(new URL(`${id}.json`, out), JSON.stringify({ id, name, by, ...(height && { facts: { height: { ...height, checked: TODAY } } }), ...more, sections: d.list }, null, 1) + "\n");

const WHITE = "#eceae4", TILE = "#3d4a72", GOLD = "#d2a63f", GRAY = "#c9c4b8";

// Wat Kaew Korawaram: a plain white hall with a blue roof in two steps. `u` runs along the hall, and `v` across it.
{
  const d = draw([8.0632110, 98.9141030], -17.3), M = 0.35;
  d.box(-16.2, M - 3.4, 14.8, M + 3.4, 0, 2.2, WHITE); d.box(-12.2, M - 8, 11.4, M + 8, 0, 2.2, WHITE); d.box(-9.4, M - 6, 8.6, M + 6, 2.2, 9.4, WHITE);
  d.box(-16.4, M - 3.7, 15, M + 3.7, 7.7, 12.6, WHITE, { roof: "gable", roofHeight: 4.6, roofColor: TILE });
  d.box(-12.4, M - 8.3, 11.6, M + 8.3, 7.7, 13, WHITE, { roof: "gable", roofHeight: 5, roofColor: TILE });
  d.box(-9.8, M - 4.4, 9, M + 4.4, 9.4, 17, WHITE, { roof: "gable", roofHeight: 5.4, roofColor: TILE });
  save("w472497393", "Wat Kaew Korawaram", d, {
    shapeSources: [osm(472497393), photo("Kaewkorawaram temple 3.JPG"), photo("2016-04-09 Wat Kaew Korawaram temple 2.jpg"), photo("Krabi - Wat Kaeo Korawaram - 0015-Pano.jpg")],
    notes: "No published height was found, so the hall is drawn 17 m high to its ridge, measured from photos with the length of its outline as the scale. The colors are estimated from the same photos. No page was found that says how old it is, so it counts as modern and is only a plain shape.",
  });
}

// The four open pavilions at its corners.
for (const [id, at] of [[472497389, [8.063043, 98.914246]], [472497390, [8.063254, 98.914309]], [472497391, [8.063379, 98.913891]], [472497392, [8.063168, 98.913832]]]) {
  const d = draw(at, -17.3);
  d.box(-4.9, -2.6, 4.9, 2.6, 0, 1, WHITE); for (const u of [-4.2, 4.2]) for (const v of [-1.95, 1.95]) d.ring(0.26, 1, 4.2, WHITE, { u, v });
  d.box(-5.2, -2.9, 5.2, 2.9, 4.1, 7.6, WHITE, { roof: "gable", roofHeight: 3.2, roofColor: TILE });
  save(`w${id}`, "Pavilion at Wat Kaew Korawaram", d, { shapeSources: [osm(id), photo("Krabi - Wat Kaeo Korawaram - 0015-Pano.jpg"), photo("2016-04-09 Wat Kaew Korawaram temple 2.jpg")], notes: "The height, the roof and the colors are estimated from photos. No page was found that says how old it is, so it counts as modern and is only a plain shape." });
}

// The golden chedi on the summit, as plain parts: a round base, a bell and a point.
{
  const d = draw([8.126011, 98.922778]);
  d.ring(2.4, 0, 2.9, GOLD, { n: 20 }); d.ring(2, 2.9, 7, GOLD, { n: 20, roof: "pointed", roofHeight: 3.4 }); d.ring(0.5, 5.6, 12.1, GOLD, { n: 12, roof: "pointed", roofHeight: 5.4 });
  save("w581600226", "Golden Chedi of the Tiger Cave Temple", d, {
    shapeSources: [osm(581600226), photo("Krabi, Stupa of Tiger Cave Temple, Thailand.jpg")],
    notes: "Drawn 12.1 m tall, which is estimated from a photo, with the 5 m wide outline on the map as the scale. The ground under it is raised to 278 m above the sea, the height of the summit on Wikipedia. The temple is from 1975, so the chedi is only a plain shape.",
  });
}

// The terrace on the summit, with a plain wall around it and the plain base of the seated Buddha. The statue is modern, so it isn't drawn.
{
  const d = draw([8.126243, 98.922775]), edge = [[7.3, -32.9], [-3.6, -33], [-2.4, -12.4], [-7, -12.8], [-6.8, -5.3], [-3.3, -4.8], [-4.5, 0], [-7, 5.6], [-3.1, 6.2], [-5.3, 18], [-5.3, 27.6], [-3.3, 28.3], [-3.6, 33.8], [2.2, 33.4], [5.6, 4.7], [9.5, 4.7], [9.8, -7.5], [6.6, -8.9], [6.9, -12]];
  d.add(edge, 0, 0.35, "#b5673f");
  edge.forEach((a, i) => { const b = edge[(i + 1) % edge.length], [x, y] = [b[0] - a[0], b[1] - a[1]], long = Math.hypot(x, y), [e, n] = [x / long, y / long]; d.add([[0, -0.1], [long, -0.1], [long, 0.1], [0, 0.1]].map(([p, q]) => [a[0] + e * p - n * q, a[1] + n * p + e * q]), 0.35, 1.3, WHITE); });
  d.box(-4.3, 19.5, 1.9, 25.5, 0.35, 3.1, WHITE);
  save("w581600225", "Tiger Cave Temple", d, {
    shapeSources: [osm(581600225), photo("Krabi, Buddha of Tiger Cave Temple, Thailand.jpg"), photo("Wat Tham Suea 06.jpg"), photo("Tigercave Temple.jpg")],
    notes: "The terrace is OpenStreetMap's outline. The wall, the base at its northern end and the colors are estimated from photos. The seated Buddha on that base is a modern statue, so it is left out.",
  });
}

// The great chedi at the foot of the mountain. It looks recent, so it is a simple shape at the right height: its main steps, the bell and the spire as plain parts.
{
  const d = draw([8.124268, 98.925469]), plan = [[-31.2, -0.2], [-24.2, -17.5], [4.9, -29.8], [20.3, -24.9], [32.2, 5.1], [28.2, 18.8], [-5, 32.5], [-20.6, 25.2]], C = [0.6, 0.6], TOP = 90.9;
  d.add(plan, 0, 12.5, WHITE, { roofColor: GRAY });
  const tier = (r, a, b, more = {}) => d.ring(r, a, b, WHITE, { n: 8, off: 0.5, u: C[0], v: C[1], ...more });
  tier(16, 12.5, 27); tier(11.5, 27, 34); tier(7, 34, 46.5); tier(4.2, 46.5, 55); tier(2.2, 55, TOP, { roof: "pointed", roofHeight: 34 });
  save("w500680454", "Great Chedi of the Tiger Cave Temple", d, {
    height: { value: TOP, source: "https://th.wikipedia.org/wiki/%E0%B8%A7%E0%B8%B1%E0%B8%94%E0%B8%96%E0%B9%89%E0%B8%B3%E0%B9%80%E0%B8%AA%E0%B8%B7%E0%B8%AD_(%E0%B8%88%E0%B8%B1%E0%B8%87%E0%B8%AB%E0%B8%A7%E0%B8%B1%E0%B8%94%E0%B8%81%E0%B8%A3%E0%B8%B0%E0%B8%9A%E0%B8%B5%E0%B9%88)" },
    shapeSources: [osm(500680454), photo("Wat Tham Suea 09.jpg"), photo("2016-04-08 Tiger Cave Temple 17.jpg"), photo("Krabi - Wat Tham Suea - 0015.jpg")],
    notes: "The 90.90 m height is from Thai Wikipedia, the only source found. A photo from the summit, with the camera's data, gives about 93 m. It looks recent, and it isn't clear whether a detailed model is allowed, so it is a simple shape on purpose: its main steps, the bell and the spire as plain parts, with estimated heights and widths. Please don't add detail without checking that first.",
  });
}
