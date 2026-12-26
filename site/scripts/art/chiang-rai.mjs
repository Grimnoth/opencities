// Landmarks of Chiang Rai, in Thailand, as sections: the White Temple and its bridge, the Blue Temple, the Guanyin statue, pagoda and white hall of Wat Huay Pla Kang, and the golden clock tower.
// The outlines are from OpenStreetMap. Everything without a source is estimated from openly licensed photos on Wikimedia Commons.
// Run with: node site/scripts/art/chiang-rai.mjs GITHUB_USERNAME
import { mkdirSync, writeFileSync } from "node:fs";

const by = process.argv[2], out = new URL("../../../places/th/chiang-rai/buildings/", import.meta.url), TODAY = "2026-12-26";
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
const WHITE = "#f3f3f0", SHADE = "#dcdfe0", GOLD = "#cf9f3a", DEEP = "#a87a28", BLUE = "#1f4f9f", NAVY = "#1b3a73", RED = "#7e2d27";

/** A slim finial, as on the ends of a temple's ridge. */
const horn = (d, u, v, base, top, color, r = 0.28) => { d.ring(r, base, base + (top - base) * 0.45, color, { n: 5, u, v }); d.ring(r * 0.75, base + (top - base) * 0.45, top, color, { n: 5, u, v, roof: "pointed", roofHeight: (top - base) * 0.5 }); };
/** A northern Thai temple hall along u: nested steep roofs, highest in the middle, over a lower roof along each side. */
function hall(d, { long, wide, high, wall, roof, trim, plinth = 1.2, spikes = 0 }) {
  const L = long / 2, W = wide / 2, h = (t) => plinth + (high - plinth) * t;
  d.box(-L, -W, L, W, 0, plinth, SHADE); d.box(-L * 0.8, -W * 0.72, L * 0.8, W * 0.72, plinth, h(0.42), wall);
  for (let u = -L * 0.72; u <= L * 0.73; u += (L * 1.44) / 7) for (const v of [-W * 0.72, W * 0.72]) { d.box(u - 0.45, v - 0.06, u + 0.45, v + 0.06, h(0.08), h(0.3), "#33405a"); d.box(u + 1.1, v - 0.2, u + 1.4, v + 0.2, plinth, h(0.4), trim); }
  for (const e of [-1, 1]) for (const v of [-0.62, -0.25, 0.25, 0.62]) d.box(e * L * 0.93 - 0.25, v * W - 0.25, e * L * 0.93 + 0.25, v * W + 0.25, plinth, h(0.42), trim);
  for (const [l, w, eave, ridge] of [[0.9, 1, 0.3, 0.68], [1, 0.72, 0.4, 0.76], [0.84, 0.7, 0.46, 0.88], [0.6, 0.66, 0.54, 1]]) {
    const u = L * l, v = W * w, base = h(eave), top = h(ridge);
    d.box(-u, -v, u, v, base, top, trim, { roof: "gable", roofHeight: top - base - 0.25, roofColor: roof, ridge: "long" });
    if (w === 1) continue;
    d.box(-u, -0.14, u, 0.14, top - 0.15, top + 0.18, trim);
    // Gold boards follow the slope at each end, and a finial stands on the peak.
    for (const e of [-1, 1]) {
      for (const s of [-1, 1]) for (let k = 0; k < 7; k++) { const a = (k / 7) * v, b = ((k + 1) / 7) * v, y = top - ((top - base) * (k + 0.5)) / 7; d.box(e * u - 0.2, Math.min(s * a, s * b), e * u + 0.2, Math.max(s * a, s * b), y - 0.3, y + 0.55, trim); }
      horn(d, e * u, 0, top, top + high * 0.12, trim); for (const s of [-1, 1]) horn(d, e * u, s * v, base, base + high * 0.07, trim, 0.22);
    }
    for (let k = 1; k < spikes; k++) horn(d, -u + (2 * u * k) / spikes, 0, top, top + 0.9, trim, 0.2);
  }
}

// The White Temple's hall: white all over, with a tiered spire at the back and small spires at the corners. It faces west.
{
  const d = draw([19.8242316, 99.7632188], -8.5);
  hall(d, { long: 21.5, wide: 11, high: 14.5, wall: WHITE, roof: WHITE, trim: WHITE, plinth: 1.5, spikes: 9 });
  [[3.6, 7.6], [3, 9.2], [2.4, 10.8], [1.8, 12.3], [1.2, 13.6]].forEach(([r, y], k) => { d.ring(r, y - 1.6, y, k % 2 ? SHADE : WHITE, { n: 8, u: 8.4, off: 0.5 }); for (let a = 0; a < 8; a++) horn(d, 8.4 + r * cos((a * PI) / 4), r * sin((a * PI) / 4), y - 0.2, y + 1.3, WHITE, 0.24); });
  d.turned([[13.6, 0.9], [15.2, 0.45], [16.6, 0.3]], WHITE, { u: 8.4 }); d.ring(0.3, 16.6, 18, WHITE, { u: 8.4, roof: "pointed", roofHeight: 1.3 });
  for (const [u, v] of [[-10, -5], [-10, 5], [10.2, -5], [10.2, 5]]) { d.ring(0.9, 1.5, 2.6, WHITE, { u, v }); d.ring(0.6, 2.6, 4.2, SHADE, { u, v }); d.ring(0.75, 4.2, 4.6, WHITE, { u, v }); horn(d, u, v, 4.6, 7.6, WHITE, 0.45); }
  save("w204897474", "White Temple (Wat Rong Khun)", d, { shapeSources: [osm(204897474), photo("Chiang Rai - Wat Rong Khun วัดร่องขุ่น (2026) - img 11.jpg"), photo("20171107 White Temple Chiang Rai 0221 DxO.jpg")], notes: "The heights, about 14.5 m to the ridge and 18 m to the tip of the spire, are estimated from photos and the width on the map. The carved flames and figures are simplified to small spikes." });
}
// The round platform in front of it, with four spires, and the end of the bridge that visitors cross.
{
  const d = draw([19.8242747, 99.7629955], -8.5);
  d.ring(7.3, 0, 1.4, SHADE, { n: 10 }); d.ring(6.9, 1.4, 1.6, WHITE, { n: 10 });
  for (let k = 0; k < 20; k++) { const a = ((k + 0.5) / 20) * 2 * PI; if (Math.abs(sin(a)) > 0.35) horn(d, 6.7 * cos(a), 6.7 * sin(a), 1.6, 2.9, WHITE, 0.25); }
  for (const [u, v, t] of [[-4.6, -3.6, 10.5], [-4.6, 3.6, 10.5], [-1.5, -5, 9], [-1.5, 5, 9]]) { d.ring(1.15, 1.6, 3.2, WHITE, { u, v }); d.ring(0.8, 3.2, 5, SHADE, { u, v }); for (const [r, y] of [[1.1, 5], [0.85, 6], [0.6, 6.9]]) { d.ring(r, y, y + 0.35, WHITE, { u, v }); for (let a = 0; a < 4; a++) horn(d, u + r * cos((a * PI) / 2), v + r * sin((a * PI) / 2), y + 0.3, y + 1.4, WHITE, 0.2); } d.ring(0.45, 5.3, 7.6, WHITE, { u, v }); horn(d, u, v, 7.6, t, WHITE, 0.35); }
  // The bridge rises a little in the middle and carries a wavy parapet on both sides.
  for (let k = 0; k < 7; k++) { const a = -21 + k * 2.05, y = 1.5 + 0.9 * sin(((k + 1) / 8) * PI); d.box(a, -1.7, a + 2.1, 1.7, k > 1 && k < 6 ? y - 0.7 : 0, y, SHADE); for (const v of [-1.7, 1.45]) { d.box(a, v, a + 2.1, v + 0.25, y, y + 1, WHITE); horn(d, a + 1.1, v + 0.12, y + 1, y + 1.9, WHITE, 0.2); } }
  save("w204897472", "The bridge at the White Temple", d, { shapeSources: [osm(204897472), osm(908536788), photo("20171107 White Temple Chiang Rai 0196 DxO.jpg")], notes: "All heights are estimated from photos. Only the end of the bridge nearest the temple is drawn, because a drawing has to stay close to its outline." });
}
// The Blue Temple: blue roofs with gold edges, and two great nagas beside the steps at its east end.
{
  const d = draw([19.923357, 99.8417552], 16.3);
  hall(d, { long: 32.7, wide: 15.2, high: 16.5, wall: BLUE, roof: BLUE, trim: GOLD, plinth: 1.6 });
  d.box(16.3, -4, 17.6, 4, 0, 1.1, SHADE); d.box(17.6, -4, 18.9, 4, 0, 0.5, SHADE);
  for (const v of [-5.6, 5.6]) {
    d.box(15.5, v - 0.8, 22, v + 0.8, 0, 1.6, NAVY);
    [[21.4, 1.6, 0.85], [22, 2.8, 0.8], [22.2, 4, 0.72], [21.9, 5.2, 0.66], [21.4, 6.3, 0.62]].forEach(([u, y, r], k) => d.ring(r, y - 0.1, y + 1.2, k % 2 ? "#6f8fb0" : BLUE, { u, v }));
    d.box(21.2, v - 0.5, 23.4, v + 0.5, 7.3, 8.1, "#6f8fb0"); horn(d, 21.3, v, 7.4, 10.4, GOLD, 0.4);
  }
  save("w458258686", "Blue Temple (Wat Rong Suea Ten)", d, { shapeSources: [osm(458258686), photo("Chiang Rai Blue Temple วัดร่องเสือเต้น.jpg"), photo("Wat Rong Suea Ten (Blue Temple, Chiang Rai) วัดร่องเสือเต้น (October 2021) - img 05.jpg")], notes: "The height of about 16.5 m is estimated from the width on the map and a photo of the front. The nagas and the gold carving are simplified." });
}
// The Guanyin of Wat Huay Pla Kang: she sits on a lotus, one hand raised, with a veil over her hair. She faces the stairs that climb to her from the east-southeast.
{
  const d = draw([19.9485702, 99.805679], -16), h = (t) => 69 * t, body = (pairs, long, more = {}) => d.turned(pairs.map(([t, r]) => [h(t), r]), WHITE, { step: 1, n: 16, long, ...more });
  d.ring(16.5, 0, h(0.08), SHADE, { n: 16, windows: "separate" }); d.ring(18, h(0.08), h(0.1), WHITE, { n: 16 });
  for (const [n, r, a, b, p] of [[16, 17.6, 0.1, 0.2, 3.6], [14, 15.4, 0.17, 0.28, 3.4]]) { d.ring(r, h(a), h(b) - 2.5, SHADE, { n: 16 }); for (let k = 0; k < n; k++) { const t = ((k + (n === 14 ? 0.5 : 0)) / n) * 2 * PI; d.ring(p, h(a), h(b), WHITE, { n: 6, u: r * cos(t), v: r * sin(t), roof: "pointed", roofHeight: 3 }); } }
  body([[0.26, 15], [0.29, 16.8], [0.33, 16.6], [0.37, 13.5], [0.41, 9.5]], 0.8, { u: 1 });
  body([[0.38, 9.6], [0.48, 8], [0.56, 8.2], [0.64, 9.6], [0.69, 9.4], [0.72, 7], [0.745, 3.4]], 0.66, { u: -1 });
  for (const v of [-1, 1]) for (let k = 0; k < 12; k++) { const t = k / 11; d.ring(2.4 + 1.1 * (1 - t), h(0.35 + 0.027 * k), h(0.35 + 0.027 * (k + 1)), WHITE, { n: 10, v: v * (11.6 - 3 * t - 1.4 * sin(t * PI)), u: 3.4 * (1 - t) - 0.6 }); }
  // The head, the veil behind it, and the crown over the forehead.
  body([[0.73, 2.7], [0.765, 2.9], [0.785, 4.1], [0.84, 5], [0.89, 4.9], [0.93, 3.8]], 0.95, { u: 1.2 }); body([[0.69, 5.6], [0.76, 5], [0.84, 5.9], [0.9, 5.6], [0.95, 4], [0.98, 2.4]], 0.62, { u: -1.8 });
  d.ring(2.6, h(0.94), 69, WHITE, { n: 10, u: -0.6, roof: "dome", roofHeight: 2.5 }); d.ring(1.3, h(0.9), h(0.965), SHADE, { n: 6, u: 4.6, roof: "pointed", roofHeight: 2 });
  for (const v of [-2, 2]) d.box(5.2, v - 0.8, 5.85, v + 0.8, h(0.852), h(0.858), "#a9adaf"); d.box(5.6, -0.4, 6.5, 0.4, h(0.822), h(0.855), WHITE); d.box(5.2, -0.8, 5.9, 0.8, h(0.803), h(0.809), "#c9a9a0");
  // Her right hand is raised in front of the shoulder, and the left one rests in her lap.
  body([[0.38, 2.6], [0.48, 2], [0.58, 1.3]], 1, { u: 6.8, v: -7.4 }); d.box(6.3, -8.5, 7.3, -6.3, h(0.58), h(0.64), WHITE); body([[0.36, 2.4], [0.41, 2]], 1, { u: 8, v: 2.5 });
  // Folds of the robe.
  for (const v of [-7.5, -4.5, -1.5, 1.5, 4.5, 7.5]) d.box(9 - Math.abs(v) * 0.25, v - 0.3, 14.9 - Math.abs(v) * 0.35, v + 0.3, h(0.27), h(0.335), SHADE);
  save("w374914592", "Guanyin of Wat Huay Pla Kang", d, { height: { value: 69, source: "https://en.wikipedia.org/wiki/List_of_tallest_statues" }, shapeSources: [osm(374914592), photo("Chiang Rai - Wat Huay Pla Kang - Great Guan Yin Statue (2026) - img 01.jpg"), photo("Chiang Rai - Wat Huay Pla Kang - Great Guan Yin Statue (2026) - img 08.jpg")], notes: "OpenStreetMap says 90 m, but the published height is 69 m, and the width of the lotus in photos agrees with that. The figure is simplified, and its parts are measured from photos." });
}
// The nine-tiered pagoda beside her, with a dark red roof and a gold edge on every tier.
{
  const d = draw([19.9497198, 99.8064371]), R = [19.3, 17, 14.7, 12.5, 10.5, 8.7, 7.1, 5.6, 4.2], step = 4.15;
  R.forEach((r, k) => {
    const y = k * step, wall = Math.max(1.6, r - 2.8);
    d.ring(wall, y ? y - 0.6 : 0, y + 2.6, "#d9b98a", { n: 12, windows: k < 8 ? "separate" : "none" });
    d.ring(r, y + 2.5, y + 2.85, GOLD, { n: 12 }); d.ring(r - 0.3, y + 2.85, y + 3.3, RED, { n: 12 }); d.ring(r - 1.1, y + 3.3, y + 3.75, RED, { n: 12 }); d.ring(r - 1.9, y + 3.75, y + 4.2, RED, { n: 12 });
    for (let a = 0; a < 12; a++) horn(d, (r - 0.2) * cos((a * PI) / 6), (r - 0.2) * sin((a * PI) / 6), y + 2.8, y + 4.3, GOLD, 0.26);
  });
  d.turned([[37.2, 2.6], [39, 2], [40.5, 1.1], [42, 1.4], [43, 0.7], [46, 0.35]], GOLD); d.ring(0.35, 46, 49, GOLD, { roof: "pointed", roofHeight: 2.6 });
  save("w231530868", "Phop Chok Dhamma Chedi", d, { shapeSources: [osm(231530868), photo("Chiang Rai - Wat Huay Pla Kang - Pob Chok Dhamma Chedi (2026) - img 01.jpg"), photo("พบโชคธรรมเจดีย์ วัดห้วยปลากั้ง - panoramio.jpg")], notes: "The 49 m and the nine floors are from OpenStreetMap. The width of each tier and the colors are estimated from photos." });
}
// The white hall below the pagoda.
{
  const d = draw([19.949266, 99.8065485], -2);
  hall(d, { long: 43.9, wide: 19.5, high: 20, wall: WHITE, roof: WHITE, trim: WHITE, plinth: 3, spikes: 8 });
  save("w1246119250", "White hall of Wat Huay Pla Kang", d, { shapeSources: [osm(1246119250), photo("Chiang Rai - Wat Huay Pla Kang (2026) - img 01.jpg"), photo("Wat Huay Pla Kang วัดห้วยปลากั้ง Chiang Rai เชียงราย 02.jpg")], notes: "The height of about 20 m and the roofs are estimated from photos. The dragon stairs aren't drawn." });
}
// The ordination hall of Wat Phra Kaew, where the Emerald Buddha was found: dark red wood and gold on a high white base.
{
  const d = draw([19.9116755, 99.8270523], 161.5);
  hall(d, { long: 24.3, wide: 14.8, high: 14, wall: "#8f3a30", roof: "#7d4331", trim: "#b5873a", plinth: 2.4 });
  save("w545814302", "Wat Phra Kaew", d, { shapeSources: [osm(545814302), photo("Chiang Rai - Wat Phra Kaeo - Ubosot (2026) - IMG 01.jpg")], notes: "The height of about 14 m, the roofs and the colors are estimated from photos." });
}
// The golden clock tower, which stands on a round island in the road.
{
  const d = draw([19.9071629, 99.8309872], 45);
  d.ring(5.4, 0, 0.4, "#b7b2a6", { n: 20 }); d.ring(5.1, 0.4, 1, DEEP, { n: 20 }); for (let k = 0; k < 20; k++) horn(d, 4.9 * cos((k * PI) / 10), 4.9 * sin((k * PI) / 10), 1, 1.9, GOLD, 0.3);
  d.ring(3.9, 0.4, 1.9, GOLD); d.ring(3.4, 1.9, 2.6, DEEP); d.ring(2.9, 2.6, 3.4, GOLD); d.ring(2.4, 3.4, 4.3, DEEP);
  for (const [u, v] of [[2.9, 0], [-2.9, 0], [0, 2.9], [0, -2.9]]) horn(d, u, v, 2.5, 5.6, GOLD, 0.4);
  const sq = (r, a, b, c) => d.box(-r, -r, r, r, a, b, c), corners = (r, a, b) => { for (const u of [-r, r]) for (const v of [-r, r]) horn(d, u, v, a, b, GOLD, 0.24); };
  sq(1.15, 4.3, 6.9, GOLD); for (const u of [-1.15, 1.15]) for (const v of [-1.15, 1.15]) d.box(u - 0.15, v - 0.15, u + 0.15, v + 0.15, 4.3, 6.9, DEEP); sq(1.7, 6.9, 7.2, DEEP); corners(1.7, 7.1, 8.2);
  sq(1.4, 7.2, 9.2, GOLD); sq(1.8, 9.2, 9.5, DEEP); corners(1.8, 9.4, 10.8);
  // A clock face on each side, turned toward the four roads.
  for (const e of [-1, 1]) for (const [r, t, c] of [[0.72, 0.05, DEEP], [0.6, 0.1, WHITE]]) for (let k = 0; k < 6; k++) { const a = r * cos(((k + 0.5) / 6 - 0.5) * PI), y = 8.2 + r * (((k + 0.5) / 6) * 2 - 1), half = r / 6, w = Math.sqrt(Math.max(0.02, r * r - (y - 8.2) ** 2)); if (a > 0) { d.box(Math.min(e * 1.4, e * (1.4 + t)), -w, Math.max(e * 1.4, e * (1.4 + t)), w, y - half, y + half, c); d.box(-w, Math.min(e * 1.4, e * (1.4 + t)), w, Math.max(e * 1.4, e * (1.4 + t)), y - half, y + half, c); } }
  sq(0.95, 9.5, 11, GOLD); sq(1.25, 11, 11.25, DEEP); corners(1.25, 11.2, 12.3); d.turned([[11.25, 0.75], [12.4, 0.5], [13, 0.6], [13.8, 0.3]], GOLD); horn(d, 0, 0, 13.8, 15.7, GOLD, 0.3);
  save("w487637817", "Chiang Rai Clock Tower", d, { shapeSources: [osm(487637817), photo("Chiang-Rai Thailand Clock-Tower-00.jpg")], notes: "The height of about 15.7 m is estimated from a photo, against the width of the round base on the map. The carving is simplified." });
}
