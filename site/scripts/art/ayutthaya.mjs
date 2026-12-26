// The temples of Ayutthaya, in Thailand, as sections: prangs (towers like a corncob), bell-shaped chedis, and the hall of Phra Mongkhon Bophit.
// The outlines are from OpenStreetMap. The heights of the prangs are from a survey with photogrammetry (see `PRANGS`). Everything else is estimated from openly licensed photos on Wikimedia Commons.
// Run with: node site/scripts/art/ayutthaya.mjs GITHUB_USERNAME
import { mkdirSync, writeFileSync } from "node:fs";

const by = process.argv[2], out = new URL("../../../places/th/ayutthaya/buildings/", import.meta.url), TODAY = "2026-12-26";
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
const r2 = (n) => Math.round(n * 100) / 100, { max, min } = Math;
mkdirSync(out, { recursive: true });
const save = (id, name, d, { height, ...more }) => writeFileSync(new URL(`${id}.json`, out), JSON.stringify({ id, ...(name && { name }), by, ...(height && { facts: { height: { ...height, checked: TODAY } } }), ...more, sections: d.list }, null, 1) + "\n");
const PRANGS = "https://so04.tci-thaijo.org/index.php/NAJUA/article/view/266420";
const BRICK = "#a5684c", DARK = "#7d5746", STUCCO = "#b7a68f", GRIME = "#857b6e", WHITE = "#e6e3da", HOLE = "#3b302a";

/** A square whose corners step in twice, as on every tower here. `s` is half its width. */
const notched = (s, a = 0.72, b = 0.86) => [[1, 1], [-1, 1], [-1, -1], [1, -1]].flatMap(([x, y], q) => { const p = [[s, s * a], [s * b, s * a], [s * b, s * b], [s * a, s * b], [s * a, s]]; return (q % 2 ? p.toReversed() : p).map(([u, v]) => [u * x, v * y]); });

/** A prang: a stepped base, a room with a porch on each side, and a ribbed top like a corncob. `w` is the width of its base, `foot` where the room starts, `neck` where the top starts. */
function prang(d, { w, h, foot, neck, room, top = room * 0.86, tiers = 7, from = 0, low = BRICK, mid = STUCCO, rib = GRIME, base = notched, steps = 9 }) {
  for (let k = 0; k < steps; k++) { const t = k / (steps - 1), s = (w + (room * 1.12 - w) * t ** 0.85) / 2, a = from + ((foot - from) * k) / steps, b = from + ((foot - from) * (k + 1)) / steps; d.add(base(s), a, a + (b - a) * 0.72, k % 3 === 2 ? (low === WHITE ? low : DARK) : low); d.add(base(s * 1.03), a + (b - a) * 0.72, b, low); }
  const H = neck - foot;
  d.add(notched(room / 2), foot, neck - H * 0.14, mid); d.add(notched((room / 2) * 1.07), neck - H * 0.14, neck, rib);
  for (const [x, y] of [[1, 0], [0, 1], [-1, 0], [0, -1]]) {
    const box = (from, to, half, a, b, wall, more) => { const p = [from, to].map((r) => (r * room) / 2), q = (half * room) / 2; const u = [p[0] * x - q * Math.abs(y), p[1] * x + q * Math.abs(y)], v = [p[0] * y - q * Math.abs(x), p[1] * y + q * Math.abs(x)]; d.box(min(...u), min(...v), max(...u), max(...v), a, b, wall, more); };
    box(0.9, 1.3, 0.42, foot, foot + H * 0.72, mid);
    box(0.9, 1.26, 0.34, foot + H * 0.72, foot + H * 0.98, mid, { roof: "gable", roofHeight: r2(H * 0.24), roofColor: rib, ridge: "short" });
    box(1.29, 1.3 + 0.1 / room, 0.17, foot + H * 0.06, foot + H * 0.52, HOLE);
    // The stairs climb the base on every side.
    const run = (w / room) * 1.02, n = 10;
    for (let k = 0; k < n; k++) { const t = k / n; box(1.2, 1.2 + max(0.05, (run - 1.2) * (1 - t)), 0.2, from + (foot - from) * t, from + ((foot - from) * (k + 1)) / n, low); }
  }
  const T = h - neck, r = (t) => (top / 2) * (1 - t ** 2.7) ** 0.62;
  for (let k = 0; k < tiers; k++) {
    const a = neck + (T * 0.96 * k) / tiers, tall = (T * 0.96) / tiers, s = r((k + 0.45) / tiers * 0.96);
    d.add(notched(s, 0.6, 0.82), a, a + tall * 0.6, mid); d.add(notched(s * 0.93, 0.6, 0.82), a + tall * 0.6, a + tall * 0.78, rib); d.add(notched(s * 1.05, 0.6, 0.82), a + tall * 0.78, a + tall, mid);
  }
  d.ring(max(0.2, r(0.955)), neck + T * 0.96, h, rib, { roof: "pointed", roofHeight: r2(T * 0.035) });
}

/** A tower with a room at its foot and steep steps up to a spire: the eight around Wat Chai Watthanaram. */
function meru(d, { w, h }) {
  for (const [a, b, s, c] of [[0, 0.05, 1, DARK], [0.05, 0.1, 0.94, BRICK], [0.1, 0.13, 0.99, DARK], [0.13, 0.36, 0.84, BRICK], [0.36, 0.4, 0.94, STUCCO]]) d.add(notched((w / 2) * s), a * h, b * h, c);
  for (const [x, y] of [[1, 0], [0, 1], [-1, 0], [0, -1]]) { const r = w * 0.42, q = w * 0.09; d.box(min(r * x, (r + 0.08) * x) - q * Math.abs(y), min(r * y, (r + 0.08) * y) - q * Math.abs(x), max(r * x, (r + 0.08) * x) + q * Math.abs(y), max(r * y, (r + 0.08) * y) + q * Math.abs(x), 0.13 * h, 0.29 * h, HOLE); }
  for (let k = 0; k < 7; k++) { const s = (w / 2) * (0.8 - k * 0.088), a = 0.4 + k * 0.055; d.add(notched(s), a * h, (a + 0.038) * h, k % 2 ? GRIME : STUCCO); d.add(notched(s * 1.06), (a + 0.038) * h, (a + 0.055) * h, STUCCO); }
  d.turned([[0.785 * h, w * 0.1], [0.97 * h, w * 0.035]], GRIME, { step: h * 0.023 });
  d.ring(w * 0.035, 0.97 * h, h, GRIME, { roof: "pointed", roofHeight: r2(0.03 * h) });
}

/** A round bell-shaped chedi. `r` is the radius of its foot, and `parts` give each stage as [bottom, top, radius at the bottom, radius at the top], in shares of its height and foot. */
function bell(d, { r, h, from = 0, stages, bell: [b0, b1, r0, r1], box, spire: [s0, s1], colors: [low, high, tip] }) {
  const H = h - from, y = (t) => from + t * H;
  for (const [a, b, p, q, n] of stages) for (let k = 0; k < n; k++) { const t = k / n, s = r * (p + (q - p) * t), A = y(a + (b - a) * t), B = y(a + ((b - a) * (k + 1)) / n); d.ring(s, A, A + (B - A) * 0.65, low, { n: 16 }); d.ring(s * 1.03, A + (B - A) * 0.65, B, high, { n: 16 }); }
  // The bell curves in quickly at its shoulder.
  for (let k = 0; k < 14; k++) { const t = (k + 0.5) / 14, s = r * (r1 + (r0 - r1) * ((1 - t) * 0.55 + 0.45 * Math.sqrt(1 - t ** 3))); d.ring(s, y(b0 + ((b1 - b0) * k) / 14), y(b0 + ((b1 - b0) * (k + 1)) / 14), high, { n: 20 }); }
  const m = (s0 - b1) / 3; d.box(-box * r, -box * r, box * r, box * r, y(b1), y(b1 + m * 1.5), high); d.box(-box * r * 1.1, -box * r * 1.1, box * r * 1.1, box * r * 1.1, y(b1 + m * 1.5), y(b1 + m * 2), high); d.ring(box * r * 0.72, y(b1 + m * 2), y(s0), low, { n: 12 });
  const N = 22; for (let k = 0; k < N; k++) { const t = k / N, s = r * s1 * (1 - t) ** 0.95 + 0.12, A = y(s0 + ((1 - s0) * k) / N), B = y(s0 + ((1 - s0) * (k + 1)) / N); d.ring(s, A, A + (B - A) * 0.6, t > 0.62 ? tip : high, { n: 12 }); d.ring(s * 0.84, A + (B - A) * 0.6, B, t > 0.62 ? tip : low, { n: 12 }); }
}

/** The middle of each outline on the map. */
const CENTERS = { 803322814: [14.3428201, 100.5417801], 803322815: [14.3428903, 100.5419893], 803322816: [14.3430904, 100.5419136], 803322817: [14.3430178, 100.5417101], 803322806: [14.3430459, 100.5421012], 803322807: [14.3428642, 100.5415901], 803322808: [14.3431073, 100.5415055], 803322809: [14.3432837, 100.5420026], 803322810: [14.3432021, 100.5417509], 803322811: [14.3426261, 100.5416881], 803322812: [14.3428024, 100.5421852], 803322813: [14.3427069, 100.541939], 803322785: [14.3435763, 100.542546], 803322786: [14.3429215, 100.5427625], 799767016: [14.3559512, 100.5586928], 799767017: [14.3559239, 100.5583716], 799767018: [14.3558947, 100.558033], 800426790: [14.3586139, 100.5674355], 800426791: [14.3585749, 100.5671203], 800426792: [14.358916, 100.5674026], 800426793: [14.3588783, 100.567086], 755390948: [14.3541691, 100.5617536], turn: { 755390948: 5.7 }, wide: { 755390948: 22 } };
const survey = (value) => ({ value, source: PRANGS });

// Wat Chai Watthanaram: the great prang, four small ones on its base, eight towers around them and two chedis in front.
{
  const sources = [photo("0000324-วัดไชยวัฒนาราม.jpg"), photo("Pagoda of Wat Chaiwatthanaram.JPG")], TURN = 20.1;
  const d = draw([14.3429548, 100.5418453], TURN);
  prang(d, { w: 22.6, h: 37, foot: 10.5, neck: 19.6, room: 11, top: 9 });
  // The four corner prangs have outlines of their own, but the map leaves such small ones out.
  for (const id of [803322814, 803322815, 803322816, 803322817]) { const t = draw(CENTERS[id], TURN), h = 12.5; prang(t, { w: 6.2, h, foot: h * 0.47, neck: h * 0.64, room: 3.1, tiers: 6, steps: 6 }); d.list.push(...t.list); }
  save("w803322818", "Wat Chai Watthanaram", d, { height: survey(37), shapeSources: [osm(803322818), osm(803322814), PRANGS, ...sources], notes: "The survey gives the four corner prangs about 12.5 m. It draws the prang on a scale in meters, and 37 m is read from it, so it can be half a meter off. The widths, the steps, the rooms and the colors are estimated from photos." });
  for (const id of [803322806, 803322807, 803322808, 803322809, 803322810, 803322811, 803322812, 803322813]) { const t = draw(CENTERS[id], TURN); meru(t, { w: 10.2, h: 17.5 }); save(`w${id}`, "Tower at Wat Chai Watthanaram", t, { shapeSources: [osm(id), ...sources], notes: "The height of about 17.5 m is worked out from photos, by comparing it with the great prang. The shape and the colors are estimated from them too." }); }
  for (const id of [803322785, 803322786]) {
    const t = draw(CENTERS[id], TURN), W = 13.2, h = 21;
    for (let k = 0; k < 12; k++) t.add(notched((W / 2) * (1 - 0.5 * (k / 12) ** 0.8)), (h * 0.36 * k) / 12, (h * 0.36 * (k + 1)) / 12, k % 4 === 3 ? DARK : BRICK);
    for (let k = 0; k < 6; k++) t.add(notched(W * (0.245 - k * 0.013) * (k % 2 ? 1 : 1.07)), h * (0.36 + k * 0.032), h * (0.392 + k * 0.032), STUCCO);
    t.add(notched(W * 0.145), h * 0.552, h * 0.72, STUCCO); t.add(notched(W * 0.11), h * 0.72, h * 0.77, STUCCO); t.add(notched(W * 0.075), h * 0.77, h * 0.8, GRIME);
    t.turned([[h * 0.8, W * 0.075], [h * 0.98, W * 0.028]], STUCCO, { step: 0.42 }); t.ring(W * 0.028, h * 0.98, h, STUCCO);
    save(`w${id}`, "Chedi at Wat Chai Watthanaram", t, { shapeSources: [osm(id), photo("02f-Wat Chaiwatthanaram (NgnL)-08773.jpg")], notes: "The height of about 21 m, the shape and the colors are estimated from a photo and the width on the map." });
  }
}

// The three chedis of Wat Phra Si Sanphet, each with four porches and small spires.
for (const [id, turn] of [[799767016, 5.6], [799767017, 5.6], [799767018, 5.6]]) {
  const d = draw(CENTERS[id], turn), r = 8.6, h = 34, low = GRIME, high = "#a89c8a";
  bell(d, { r, h, stages: [[0, 0.13, 1, 0.82, 5], [0.13, 0.3, 0.76, 0.58, 7]], bell: [0.3, 0.54, 0.55, 0.36], box: 0.19, spire: [0.63, 0.17], colors: [low, high, high] });
  for (const [x, y] of [[1, 0], [0, 1], [-1, 0], [0, -1]]) {
    const box = (p, q, half, a, b, wall, more) => { const u = [p * x - half * Math.abs(y), q * x + half * Math.abs(y)], v = [p * y - half * Math.abs(x), q * y + half * Math.abs(x)]; d.box(min(...u), min(...v), max(...u), max(...v), a, b, wall, more); };
    const lo = 4, hi = 7.6;
    box(lo, hi, 1.75, h * 0.1, h * 0.29, high); box(lo, hi + 0.2, 1.95, h * 0.29, h * 0.36, high, { roof: "gable", roofHeight: 2.1, ridge: "short" }); box(hi, hi + 0.05, 0.6, h * 0.12, h * 0.25, HOLE);
    for (let k = 0; k < 8; k++) box(hi, hi + 0.15 + (1 - k / 8) * 2.4, 0.9, (h * 0.12 * k) / 8, (h * 0.12 * (k + 1)) / 8, low);
    // The small spire on each porch.
    const at = { u: 6.1 * x, v: 6.1 * y }; d.ring(1.05, h * 0.36, h * 0.385, high, at); d.ring(0.7, h * 0.385, h * 0.42, high, at); d.ring(0.36, h * 0.42, h * 0.46, high, at); d.ring(0.2, h * 0.46, h * 0.5, high, { ...at, roof: "pointed", roofHeight: r2(h * 0.03) });
  }
  save(`w${id}`, id === 799767017 ? "Wat Phra Si Sanphet" : "Chedi of Wat Phra Si Sanphet", d, { shapeSources: [osm(id), photo("02c-Wat Phra Si Sanphet (NgnL)-08614.jpg"), photo("02c-Wat Phra Si Sanphet (NgnL)-08625.jpg")], notes: "The height of about 34 m is worked out from photos and the width on the map. Thai Wikipedia gives about 36.8 m, and says that is presumed. The porches, the rings and the colors are estimated from photos." });
}

// The great chedi of Wat Yai Chai Mongkhon, on two square terraces with a small chedi at each corner.
{
  const d = draw([14.3455263, 100.5925013], 6.9), h = 60, U = -11.75, low = "#9a6a52", high = "#a69a8a", tip = "#c9c3b7";
  const terrace = (s, a, b, wall) => d.box(U - s, -s, U + s, s, a, b, wall);
  terrace(16.4, 0, 1.2, DARK); terrace(15.8, 1.2, 9.6, BRICK); terrace(16.3, 9.6, 10.6, low); for (const v of [-1, 1]) for (const u of [-1, 1]) { const at = { u: U + u * 13.4, v: v * 13.4 }; d.ring(2.3, 10.6, 13, high, at); for (let k = 0; k < 8; k++) d.ring(1.85 * (1 - k * 0.06), 13 + k * 0.45, 13.45 + k * 0.45, "#c79a3c", at); for (let k = 0; k < 9; k++) d.ring(0.8 * (1 - k / 10), 16.6 + k * 0.8, 17.4 + k * 0.8, high, at); }
  const eight = (r, a, b, wall) => d.ring(r, a, b, wall, { n: 8, off: 0.5, u: U });
  for (let k = 0; k < 9; k++) eight(13 - k * 0.45, 10.6 + k * 1.05, 10.6 + (k + 0.7) * 1.05, k % 3 ? low : BRICK), eight(13.2 - k * 0.45, 10.6 + (k + 0.7) * 1.05, 10.6 + (k + 1) * 1.05, high);
  const e = draw([14.3455263, 100.5925013], 6.9); bell(e, { r: 10, h, from: 20, stages: [[0, 0.04, 0.88, 0.78, 3]], bell: [0.04, 0.3, 0.74, 0.44], box: 0.36, spire: [0.41, 0.33], colors: [low, high, tip] });
  // The bell stands over the middle of the terraces, not of the outline, which includes the stairs.
  const [mid, here] = [d, e], shift = [((U * sin((6.9 * PI) / 180)) / KY), (U * cos((6.9 * PI) / 180)) / (KY * cos((14.3455 * PI) / 180))]; for (const s of here.list) mid.list.push({ ...s, outline: s.outline.map(([lat, lon]) => [lat + shift[0], lon + shift[1]].map((n) => Math.round(n * 1e7) / 1e7)) });
  // The stairs on the east side, up to the door.
  for (let k = 0; k < 26; k++) { const t = k / 26; d.box(U + 12, -2.6, 18.4 - t * 15.5, 2.6, (15 * k) / 26, (15 * (k + 1)) / 26, BRICK); } d.box(U + 9, -2.2, U + 13.2, 2.2, 15, 19.5, low, { roof: "gable", roofHeight: 1.6, ridge: "short" }); d.box(U + 13.2, -0.9, U + 13.26, 0.9, 15, 17.8, HOLE);
  save("w737820393", "Wat Yai Chai Mongkhon", d, { height: { value: h, source: "https://renown-travel.com/historicalsites/ayutthaya/wat-yai-chai-mongkhon.html" }, shapeSources: [osm(737820393), photo("Chedi of Wat Yai Chai Mongkon.jpg"), photo("TH-ayutth-wat-ycm-chedi.jpg")], notes: "Sources give 50, 60 or 62 m. A photo and the width on the map make it about 60 m. The terraces, the small chedis and the colors are estimated from photos." });
}

// Wat Ratchaburana: the great prang, with its entrance hall to the east, and the four brick chedis at its corners.
{
  const sources = [photo("Wat Ratchaburana (Ayutthaya) - column, stupa, and prang.jpg"), photo("Wat Ratchaburana (Ayutthaya) - hall and prang (2).jpg")], d = draw([14.35875, 100.5672575], 6.6);
  prang(d, { w: 23, h: 39.2, foot: 13.6, neck: 21.6, room: 11.2, top: 9.6 });
  d.box(5.4, -3.2, 11.6, 3.2, 8, 18, STUCCO); d.box(5.4, -3.6, 12, 3.6, 18, 21.5, STUCCO, { roof: "gable", roofHeight: 3, roofColor: GRIME }); d.box(12, -1.2, 12.06, 1.2, 10.6, 16.4, HOLE); for (let k = 0; k < 14; k++) d.box(11, -2.1, 18.4 - k * 0.5, 2.1, k * 0.76, (k + 1) * 0.76, BRICK);
  // The map leaves out the four chedis at its corners, so they are part of it here, about 1.5 m closer in.
  for (const id of [800426790, 800426791, 800426792, 800426793]) { const t = draw(CENTERS[id].map((n, i) => n + ([14.35875, 100.5672575][i] - n) * 0.08), 7.1); bell(t, { r: 3.6, h: 16, stages: [[0, 0.3, 1, 0.94, 4], [0.3, 0.5, 0.84, 0.62, 4]], bell: [0.5, 0.74, 0.56, 0.36], box: 0.22, spire: [0.8, 0.2], colors: [BRICK, "#ad7355", GRIME] }); d.list.push(...t.list); }
  save("w242169849", "Wat Ratchaburana", d, { height: survey(39.2), shapeSources: [osm(242169849), PRANGS, ...sources], notes: "The survey gives about 39.2 m. The widths, the steps, the entrance hall, the four chedis of about 16 m and the colors are estimated from photos." });
}

// Wat Mahathat: the great prang fell in 1904, down to the niches of its room. What stands is its stepped base, in the shape of a cross.
{
  const d = draw([14.3569887, 100.5674699], 5.7), cross = (s) => { const a = 16.5 * s, b = 5.1 * s, c = 8.6 * s; return [[a, b], [c, b], [b, c], [b, a], [-b, a], [-b, c], [-c, b], [-a, b], [-a, -b], [-c, -b], [-b, -c], [-b, -a], [b, -a], [b, -c], [c, -b], [a, -b]]; };
  for (let k = 0; k < 14; k++) { const t = k / 14; d.add(cross(1 - t * 0.42), t * 11, ((k + 1) / 14) * 11, k % 3 === 2 ? DARK : BRICK); }
  for (const [u0, v0, u1, v1, top] of [[-5.4, -5.4, -3.2, 5.4, 15.5], [3.2, -5.4, 5.4, 5.4, 14.2], [-3.2, 3.4, 3.2, 5.4, 13.4], [-3.2, -5.4, 3.2, -3.4, 14.8], [-5.4, -5.4, -4, -3.6, 16.2], [4, 3.8, 5.4, 5.4, 15.4]]) d.box(u0, v0, u1, v1, 11, top, BRICK);
  save("w800426776", "Wat Mahathat", d, { shapeSources: [osm(800426776), "https://ayutthaya-history.com/wat-maha-that.html", photo("Templo Mahathat, Ayutthaya, Tailandia, 2013-08-23, DD 06.jpg")], notes: "The great prang fell in 1904, down to the niches. The height of what is left, about 16 m, the broken walls and the colors are estimated." });
}

// Two more great prangs, which stand out on the skyline.
{
  const d = draw(CENTERS[755390948], CENTERS.turn[755390948]);
  prang(d, { w: CENTERS.wide[755390948], h: 41, foot: 9.5, neck: 23, room: 10.8, top: 9.3, tiers: 9 });
  save("w755390948", "Wat Phra Ram", d, { height: survey(41), shapeSources: [osm(755390948), PRANGS, photo("Templo Phra Ram, Ayutthaya, Tailandia, 2013-08-23, DD 04.jpg")], notes: "The survey draws the prang on a scale in meters, and 41 m is read from it, so it can be half a meter off. The widths, the steps and the colors are estimated from photos." });
}
// The hall of Phra Mongkhon Bophit: white walls under red roofs in three tiers, with a porch at both ends.
{
  const d = draw([14.3548671, 100.5577286], 6.7), RED = "#a4523a", W = "#ebe7dd", V = 0.05, roof = (u0, u1, v, eave, ridge) => d.box(u0, V - v, u1, V + v, eave, ridge, W, { roof: "gable", roofHeight: r2(ridge - eave - 0.3), roofColor: RED });
  d.box(-19.8, -21.6, 16, 21.3, 0, 1.4, W); d.box(-18.6, -20, 14.8, 19.9, 1.4, 6.5, W); d.box(-18.6, -14, 14.8, 14, 6.5, 11, W); d.box(-18.6, -8.4, 14.8, 8.5, 11, 16.5, W);
  // Lower roofs lean on the walls of the higher ones.
  for (const side of [-1, 1]) for (const [v0, v1, eave, ridge] of [[13.6, 21.2, 6, 11.4], [8.2, 15, 10.8, 16.6]]) { const n = 12; for (let k = 0; k < n; k++) { const a = v0 + ((v1 - v0) * k) / n, b = v0 + ((v1 - v0) * (k + 1)) / n, y = ridge - ((ridge - eave) * (k + 0.5)) / n; d.box(-19.4, V + min(side * a, side * b), 15.6, V + max(side * a, side * b), y - 0.6, y, RED); } }
  roof(-19.8, 16, 9.6, 16.2, 27.5); roof(-17.6, 13.8, 7.4, 19.8, 29);
  for (const [u0, u1] of [[-27.6, -18.6], [14.8, 23.4]]) { const end = u0 < 0 ? u0 + 0.8 : u1 - 0.8; roof(u0, u1, 7.6, 11.2, 19.4); d.box(u0, V - 9.6, u1, V + 9.6, 0, 1.4, W); for (const v of [-6.6, -2.8, 2.8, 6.6]) d.ring(0.62, 1.4, 11.5, W, { u: end, v: V + v }); d.box(u0 < 0 ? -18.7 : 14.8, V - 1.6, u0 < 0 ? -18.6 : 14.9, V + 1.6, 1.4, 7.4, "#8a3a2c"); }
  save("w724700779", "Wihan Phra Mongkhon Bophit", d, { shapeSources: [osm(724700779), photo("Wihan Phra Mongkhon Bophit, Ayutthaya, Tailandia, 2013-08-23, DD 06.jpg"), photo("Wihan Phra Mongkhon Bophit, Ayutthaya, Tailandia, 2013-08-23, DD 08.jpg")], notes: "The height of about 29 m, the tiers of the roof, the columns and the colors are estimated from photos and the width on the map." });
}
