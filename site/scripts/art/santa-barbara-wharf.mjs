// Stearns Wharf, Santa Barbara: its timber deck on piles, its railings and lamps, the Sea Center, and the shops and restaurants on it.
// Run with: node site/scripts/art/santa-barbara-wharf.mjs, after measure and before roads, so the map's own road runs over the deck. Run it again after npm run new or measure.
// The deck's outline is OpenStreetMap's, a little wider in the east where the laser scan shows more deck. All heights and the shapes of the roofs are from the USGS laser scan of 2018. The spacing of the piles, the doors and the windows are estimated.
// The Sea Center and the buildings at the far end are newer than 1990, so all the wharf's buildings are plain shapes without their signs.
import { writeFileSync } from "node:fs";
import { inside } from "../../../packages/opencities/src/builder/geo.mjs";
import { around, drawing, folder, frame, groundAt, hall, json, low, put } from "./santa-barbara-kit.mjs";

const HOME = [34.4097, -119.6868];
/** The deck's height at spots that the scan saw between the cars: [east, north, centimeters above the sea]. */
const DECK = [[-180,235,418],[-170,235,428],[-160,225,440],[-140,205,514],[-140,215,486],[-130,195,543],[-130,205,513],[-120,195,541],[-100,175,583],[-90,165,588],[-90,175,572],[-80,155,585],[-80,165,572],[-70,155,571],[-50,135,587],[-50,145,567],[-40,125,584],[-40,135,570],[-30,115,582],[-30,125,568],[-20,95,566],[-20,115,567],[-10,105,565],[0,95,563],[0,105,564],[10,95,562],[20,55,560],[20,75,559],[20,85,558],[30,55,562],[30,65,561],[30,75,562],[30,85,561],[40,45,554],[40,55,559],[40,65,561],[40,75,558],[50,35,555],[50,45,559],[50,55,555],[50,65,557],[60,25,547],[60,35,553],[60,45,554],[60,55,554],[70,15,523],[70,25,538],[70,35,543],[70,45,545],[80,15,516],[80,25,523],[80,35,532],[80,45,535],[80,115,511],[80,125,510],[80,135,515],[90,15,512],[90,25,516],[90,35,515],[90,45,523],[90,95,515],[90,105,515],[90,115,514],[100,15,499],[100,25,503],[100,45,503],[100,75,514],[110,-5,479],[110,5,483],[110,15,489],[110,25,506],[110,45,498],[110,55,513],[120,-35,467],[120,-25,474],[120,-15,471],[120,-5,476],[120,5,477],[120,25,509],[120,45,503],[120,55,513],[130,-45,488],[130,-35,471],[130,-25,471],[130,-5,471],[130,5,481],[130,15,486],[130,25,490],[140,-95,478],[140,-55,510],[140,-45,498],[140,-25,474],[140,-15,474],[140,-5,474],[150,-85,506],[150,-75,512],[150,-65,511],[150,-55,512],[150,-45,511],[150,-35,483],[150,-25,473],[150,-15,478],[160,-185,465],[160,-175,465],[160,-165,462],[160,-155,463],[160,-145,490],[160,-135,510],[160,-125,511],[160,-115,510],[160,-105,511],[160,-95,510],[160,-85,512],[160,-75,513],[160,-65,510],[160,-55,509],[160,-45,512],[160,-35,498],[170,-175,466],[170,-165,463],[170,-155,464],[170,-145,491],[170,-135,509],[170,-125,510],[170,-115,511],[170,-105,511],[170,-95,511],[170,-85,511],[170,-75,511],[170,-65,511],[180,-175,468],[180,-155,468],[180,-145,495],[180,-135,509],[180,-125,510],[180,-115,511],[180,-105,512],[180,-95,512],[180,-85,511],[-188,247,388],[-181,243,387],[-176,241,405],[-165,229,430],[-150,220,460],[-110,186,560]];

const { PI, cos, sin, hypot, abs, max, min, round, ceil } = Math;
const EDGE = [[-26.8, 111.7], [-28.7, 109.4], [-17.8, 100.7], [-26.4, 89.9], [78, 6.8], [81, 10.6], [96.8, 8.4], [123.6, -47.6], [114.9, -51.7], [122.1, -66.9], [127.5, -68.7], [140, -96.2], [147, -98.7], [156.9, -118.9], [156.4, -186.3], [180.1, -187], [183, -83], [182.4, -76], [170, -50], [131.3, 33], [128, 44.5], [122.5, 50], [103, 98], [94, 119], [90.5, 122], [82.3, 140.3], [71, 135.3], [105.7, 57.3], [80, 45.6], [20.7, 92.8], [18.9, 90.5], [-183.4, 251.3], [-190.7, 242.1]];
const SHORE = EDGE.length - 2;
const heights = new Map();
function deckAt([e, n]) {
  const key = `${round(e * 10)},${round(n * 10)}`; if (heights.has(key)) return heights.get(key);
  let sum = 0, all = 0; for (const [x, y, z] of DECK) { const w = 1 / (((e - x) ** 2 + (n - y) ** 2) ** 2 + 60); sum += w * z; all += w; }
  const z = sum / all / 100; heights.set(key, z); return z;
}
const on = (p) => inside(p, EDGE);
// The straight part from the beach, the wide part and the Sea Center's arm, and the end.
const A1 = frame(-187, 246.7, -38.7), A2 = frame(112, 10, -64.6), A3 = frame(168, -112, -90);
const part = ([e, n]) => (e > 82 || (e > 60 && n > 90) ? (n < -112 ? 3 : 2) : 1);
const WOOD = "paint #7d6a58", SEAM = "paint #685645", BEAM = "paint #6a4a34", RAIL = "paint #7b563f", PILE = "paint #3b322b", WET = "paint #24231f", POST = "paint #a3a79c", LAMP = "lamp #ffe9bd", DARK = "paint #2c2a2e", WHITE = "paint #ecebe5", RED = "paint #a2382f", PANE = "glass #39454e", GREY = "slate #9a9d9f", STEEL = "paint #8f9599";
/** The street lamps, from OpenStreetMap. */
const LAMPS = [[-186, 240.2], [-92, 176.3], [-47.9, 129.5], [-168.6, 238.8], [-153.4, 215.3], [-82.6, 156.6], [-117.7, 184.9], [-132.7, 209.9], [-25.9, 125.8], [7.3, 98.7], [-58.9, 150.2], [96.8, 10.6], [57.1, 63.1], [77.6, 45.4], [87.6, 122], [75.3, 125.2], [117.5, -32.3]];
const BENCHES = [[24.4, 74.4, 140], [27.6, 48.6, 52], [64.3, 20.6, 52], [48.4, 33, 52], [31.6, 45.5, 52], [82.6, 45.3, 25], [75.2, 136.3, 25], [85.8, 126.2, 115], [74.7, 126.9, 115], [150.5, -86, 115], [143.9, -71.9, 115]];

const dense = (step) => EDGE.flatMap((a, i) => { const b = EDGE[(i + 1) % EDGE.length], n = max(1, ceil(hypot(b[0] - a[0], b[1] - a[1]) / step)); return Array.from({ length: n }, (_, k) => [a[0] + ((b[0] - a[0]) * k) / n, a[1] + ((b[1] - a[1]) * k) / n]); });

function wharf(how) {
  const d = drawing(), near = how === "near", far = how === "far", detail = !far, ring = dense(far ? 60 : 10);
  for (let i = 0; i < ring.length; i++) { const a = ring[i], b = ring[(i + 1) % ring.length], [x, y] = [deckAt(a), deckAt(b)]; d.quad(BEAM, [...a, x - 0.75], [...b, y - 0.75], [...b, y - 0.02], [...a, x - 0.02]); }
  { const flat = drawing(); flat.lid("x #000000", ring, 0); const t = flat.s.sets.get("x #000000"); for (let i = 0; i < t.length; i += 9) { const q = [0, 3, 6].map((j) => { const p = [t[i + j], -t[i + j + 2]]; return [...p, deckAt(p)]; }); d.tri(WOOD, ...q); d.tri(BEAM, ...[q[0], q[2], q[1]].map(([x, y, z]) => [x, y, z - 0.75])); } }
  const each = [[A1, 1, -4, 345], [A2, 2, -150, 140], [A3, 3, 0, 78]];
  /** Where a line across the wharf is on the deck, as [from, to] pairs. */
  const across = (f, u, zone) => { const out = []; let a = null, b = null; for (let v = -75; v <= 75; v += 0.5) { const p = f(u, v); if (on(p) && part(p) === zone) { a ??= v; b = v; } else if (a !== null) { if (b - a > 1) out.push([a, b]); a = null; } } return out; };
  // The planks lie across the wharf. A few darker seams show their direction.
  if (near) for (const [f, zone, u0, u1] of each) for (let u = u0; u < u1; u += 2.3) for (const [a, b] of across(f, u, zone)) { const n = max(1, ceil((b - a) / 12)); for (let i = 0; i < n; i++) { const [v, w] = [a + ((b - a) * i) / n, a + ((b - a) * (i + 1)) / n], c = [f(u, v), f(u + 0.07, v), f(u + 0.07, w), f(u, w)]; d.quad(SEAM, ...c.map((p) => [...p, deckAt(p) + 0.025])); } }
  // Rows of piles with a cap beam on each.
  const every = far ? 13 : near ? 3.8 : 6.2, gap = far ? 7 : near ? 2.4 : 3.4;
  for (const [f, zone, u0, u1] of each) for (let u = u0 + 3; u < u1; u += every) for (const [a, b] of across(f, u, zone)) {
    const ends = [f(u, a), f(u, b)]; d.rod(BEAM, ...ends.map((p) => [...p, deckAt(p) - 0.95]), 0.38, 0.4);
    const n = max(1, round((b - a - 0.6) / gap));
    for (let i = 0; i <= n; i++) {
      const p = f(u, a + 0.3 + ((b - a - 0.6) * i) / n), z = deckAt(p) - 0.8;
      if (far) d.rod(PILE, [...p, -3], [...p, z], 0.9);
      else { d.pole(PILE, [...p, near ? 1.2 : -4], [...p, z], 0.2, 0.18, near ? 6 : 4, false); if (near) d.pole(WET, [...p, -4], [...p, 1.25], 0.25, 0.22, 6, false); }
    }
  }
  // Brown timber railings all around, except where the wharf meets the street.
  EDGE.forEach((a, i) => {
    if (i === SHORE) return; const b = EDGE[(i + 1) % EDGE.length], long = hypot(b[0] - a[0], b[1] - a[1]), t = [(b[0] - a[0]) / long, (b[1] - a[1]) / long];
    const at = (s, z) => { const p = [a[0] + t[0] * long * s - t[1] * 0.12, a[1] + t[1] * long * s + t[0] * 0.12]; return [...p, deckAt(p) + z]; }, parts = max(1, ceil(long / 30)), n = max(1, round(long / (near ? 2.4 : 4.8)));
    for (let k = 0; k < parts; k++) { const [s, e] = [k / parts, (k + 1) / parts]; if (far) { d.sheet(RAIL, at(s, 0.3), at(e, 0.3), at(e, 1.05), at(s, 1.05)); continue; } d.rod(RAIL, at(s, 1.08), at(e, 1.08), 0.24, 0.07); for (const z of near ? [0.4, 0.78] : [0.6]) d.rod(RAIL, at(s, z), at(e, z), 0.06, 0.16); d.rod(BEAM, at(s, 0.12), at(e, 0.12), 0.25, 0.24); }
    if (detail) for (let k = 0; k <= n; k++) d.rod(RAIL, at(k / n, -0.5), at(k / n, 1.06), 0.14);
  });
  if (!detail) return d;
  // The raised red curb between the cars and the people who walk.
  { const f = A1, u1 = 172, line = [[1, -1.6], [u1, -1.6]]; const n = 14; for (let i = 0; i < n; i++) { const [p, q] = [i, i + 1].map((k) => f(line[0][0] + ((u1 - 1) * k) / n, -1.6)); if (on(p) && on(q)) d.rod(RED, [...p, deckAt(p) + 0.1], [...q, deckAt(q) + 0.1], 0.3, 0.2); } }
  // Slanted parking bays along the edge and in the middle, where the scan shows cars.
  const bay = (f, u, v0, v1, lean) => { const c = [f(u, v0), f(u + 0.12, v0), f(u + lean + 0.12, v1), f(u + lean, v1)]; if (c.every(on)) d.quad(WHITE, ...c.map((p) => [...p, deckAt(p) + 0.04])); };
  for (let u = 6; u < 62; u += near ? 2.9 : 5.8) bay(A2, u, -13.9, -9.2, 2.6);
  for (let u = 14; u < 88; u += near ? 2.9 : 5.8) { bay(A2, u, 3, 7.8, -2.6); bay(A2, u, 8, 12.8, 2.6); }
  // Lamps with one lantern on an arm, on pale posts.
  for (const p of LAMPS) {
    if (!on(p)) continue; const z = deckAt(p), k = EDGE.reduce((best, a, i) => { const b = EDGE[(i + 1) % EDGE.length], l = hypot(b[0] - a[0], b[1] - a[1]), t = [(b[0] - a[0]) / l, (b[1] - a[1]) / l], off = abs((p[0] - a[0]) * t[1] - (p[1] - a[1]) * t[0]), s = (p[0] - a[0]) * t[0] + (p[1] - a[1]) * t[1]; return s > -1 && s < l + 1 && off < best[0] ? [off, [-t[1], t[0]]] : best; }, [99, [1, 0]])[1], q = [p[0] + k[0] * 0.9, p[1] + k[1] * 0.9];
    d.pole(POST, [...p, z], [...p, z + 6.2], 0.15, 0.13, near ? 8 : 5); d.rod(POST, [...p, z + 5.8], [...q, z + 5.8], 0.1); d.turned(DARK, q, [[0.1, z + 4.75], [0.24, z + 5.35], [0.34, z + 5.38], [0.08, z + 5.7]], near ? 8 : 5); d.turned(LAMP, q, [[0.12, z + 4.8], [0.25, z + 5.3]], near ? 8 : 5);
  }
  for (const [e, n, turn] of BENCHES) { const f = frame(e, n, turn), z = deckAt([e, n]); d.box(BEAM, f, -0.9, 0.9, -0.22, 0.22, z + 0.4, z + 0.48, { base: true }); for (const u of [-0.7, 0.7]) d.box(DARK, f, u - 0.05, u + 0.05, -0.2, 0.2, z, z + 0.4); }
  // The old cannon, and the small hoist on the east side.
  { const f = frame(102.1, 6.1, -100), z = deckAt([102.1, 6.1]), p = (u, v, h) => [...f(u, v), z + h]; d.box(BEAM, f, -0.8, 0.5, -0.35, 0.35, z, z + 0.45); d.pole(DARK, p(-0.8, 0, 0.62), p(1.3, 0, 0.75), 0.2, 0.13, 10); }
  { const f = frame(168.4, -55, 25), z = deckAt([168, -55]), p = (u, v, h) => [...f(u, v), z + h]; d.pole(STEEL, p(0, 0, 0), p(0, 0, 3.6), 0.17, 0.15, 8); d.rod(STEEL, p(-0.6, 0, 3.6), p(4.2, 0, 4.3), 0.2); d.rod(DARK, p(4.1, 0, 4.2), p(4.1, 0, 1.2), 0.04); }
  return d;
}

/** A thin panel on a wall. */
const panel = (d, m, f, u0, u1, v0, v1, z0, z1) => d.box(m, f, min(u0, u1), max(u0, u1), min(v0, v1), max(v0, v1), z0, z1, { base: true });
/** Windows along u on the wall at v, facing `s`, or along v on the wall at u with `end`. */
function windows(d, how, f, from, to, wall, s, z0, z1, wide, { frame: m = WHITE, end = false, part: share = 0.62 } = {}) {
  if (how === "far") return; const n = max(1, round((to - from) / wide)), w = (to - from) / n;
  for (let i = 0; i < n; i++) {
    const c = from + (i + 0.5) * w, h = (w * share) / 2, put = (mat, a, b, y0, y1, out) => (end ? panel(d, mat, f, wall, wall + s * out, a, b, y0, y1) : panel(d, mat, f, a, b, wall, wall + s * out, y0, y1));
    if (how === "near") put(m, c - h - 0.1, c + h + 0.1, z0 - 0.1, z1 + 0.1, 0.05); put(PANE, c - h, c + h, z0, z1, 0.08); if (how === "near" && h > 0.35) put(m, c - 0.04, c + 0.04, z0, z1, 0.11);
  }
}

// The Sea Center of the Museum of Natural History, opened in 2005: plain gabled halls in a row.
function sea(how) {
  const d = drawing(), f = frame(116.4, 61, 114.6), Z = 5, o = { wall: "paint #bdd2de", roof: "metal #b0b3ae", trim: WHITE };
  hall(d, f, 0.4, 2.4, [[-1.4, 8], [6.2, 7.8]], Z, o);
  hall(d, f, 2.4, 18.2, [[-2.1, 10.9], [2.6, 12.95], [7.6, 10.7]], Z, o);
  hall(d, f, 18.2, 39.4, [[-3.8, 10.8], [2.8, 14.25], [7.7, 11.9]], Z, o);
  hall(d, f, 39.4, 52, [[-2.2, 11.5], [2.8, 13.4], [7.7, 10.9]], Z, o);
  hall(d, f, 52, 62, [[-2, 7.9], [0.2, 8.4], [4.4, 8.6], [6.6, 7.9]], Z, o);
  hall(d, f, 52, 60, [[0, 10.4], [2.6, 10.95], [4.4, 10.5]], 8.2, o);
  if (how === "far") { panel(d, PANE, f, 21, 34, 7.7, 7.8, 5.9, 11.2); return d; }
  for (const [a, b] of [[20.5, 24], [26, 32], [33.5, 37]]) d.box(GREY, f, a, b, 1.2, 2.6, 13.3, 14.45);
  // The tall glass front towards the shore, in two rows.
  for (const [z0, z1] of [[5.6, 7.7], [8.3, 11.3]]) windows(d, how, f, 21, 34.4, 7.7, 1, z0, z1, 2.65, { part: 0.88 });
  windows(d, how, f, 35, 38.6, 7.7, 1, 9.2, 10.4, 3.4, { part: 0.45 }); windows(d, how, f, 40, 51.4, 7.7, 1, 8.6, 10, 2.8); windows(d, how, f, 41, 51, 7.7, 1, 6.2, 7.2, 5, { part: 0.35 }); windows(d, how, f, 4, 17, 7.6, 1, 8.5, 9.9, 3.2); windows(d, how, f, 4, 17, 7.6, 1, 6.1, 7.2, 4.4, { part: 0.4 });
  windows(d, how, f, 3, 18, -2.1, -1, 8.6, 9.9, 3.7); windows(d, how, f, 20, 38, -3.8, -1, 8.4, 9.9, 3); windows(d, how, f, 40, 51, -2.2, -1, 8.4, 9.9, 3.6);
  windows(d, how, f, 52.6, 59.6, 4.42, 1, 9.1, 10.1, 1.4, { part: 0.8 }); windows(d, how, f, 52.6, 59.6, -0.02, -1, 9.1, 10, 1.4, { part: 0.8 }); windows(d, how, f, 53, 61, 6.6, 1, 6.1, 7.3, 2.7); windows(d, how, f, -0.8, 5.4, 62, 1, 6.1, 7.4, 3, { end: true });
  return d;
}

// The restaurants and shops: walls and roofs follow the scan, and the fronts are plain.
function shops(how) {
  const d = drawing(), near = how === "near", detail = how !== "far", w = (...a) => windows(d, how, ...a), turned = (f, e, n, degrees) => frame(...f(e, n), degrees);
  const awning = (f, u0, u1, v, s, z) => { if (!detail) return; const q = (u, o, h) => [...f(u, v + s * o), z + h], c = [q(u0, 0, 0.5), q(u1, 0, 0.5), q(u1, 1.3, 0), q(u0, 1.3, 0)]; d.sheet("paint #4a78a8", ...(s > 0 ? c.toReversed() : c)); };
  // The Harbor Restaurant: two floors under a wide gable, a lower wing with dormers, a stair tower, a roof terrace and a ship's mast.
  { const f = frame(21, 52.6, 141.7), Z = 5.4, o = { wall: "paint #cfc8b8", roof: "slate #77715c", trim: "paint #5f6a5c" };
    d.box(o.wall, f, 0, 11, -13.8, -0.4, Z, 9.3, { top: "paint #8a7f70" });
    if (detail) for (const [a, b] of [[f(0.1, -13.7), f(0.1, -0.5)], [f(0.1, -0.5), f(11, -0.5)], [f(0.1, -13.7), f(11, -13.7)]]) { for (const z of [9.75, 10.3]) d.rod(WHITE, [...a, z], [...b, z], 0.07); for (let i = 0; i <= 5; i++) { const p = [a[0] + ((b[0] - a[0]) * i) / 5, a[1] + ((b[1] - a[1]) * i) / 5]; d.rod(WHITE, [...p, 9.2], [...p, 10.35], 0.08); } }
    if (detail) for (let i = 0; i < 10; i++) { const p = f(2 + (i % 3) * 3.3, -2.4 - Math.floor(i / 3) * 3.2 - (i % 2) * 0.5); if (i === 9) break; d.pole(WHITE, [...p, 9.3], [...p, 11.5], 0.03, 0.03, 4, false); d.turned("paint #d8d0bd", p, [[1.35, 10.9], [0, 11.5]], 8); }
    hall(d, f, 11, 33.8, [[-15.6, 12.2], [-13, 13.05], [-9, 14.35], [-0.5, 11.8]], Z, o);
    hall(d, f, 33.8, 54.4, [[-15.6, 10.6], [-11, 12.05], [-0.5, 8.75]], Z, o); hall(d, f, 33.8, 48.6, [[-19.6, 9.6], [-15.6, 10.5]], Z, o);
    d.box(o.wall, f, 27.4, 33.6, -20.4, -13.6, Z, 14.7, { top: GREY }); d.gable(o.roof, turned(f, 30.5, -17, 141.7), -3.7, 3.7, -4, 4, 14.7, 15.4, { hip: 2.6 }); d.box(o.wall, f, 12.4, 16.6, -14.8, -11.6, 11, 14.2); d.gable(o.roof, f, 12, 17, -15.2, -11.2, 14.2, 14.7, { hip: 1.8 });
    d.box(o.wall, f, 34, 39, -15.6, -12, 10, 12.3, { top: GREY });
    for (const u of [37.2, 45.2, 53]) { const g = turned(f, u - 0.4, -5, 141.7 + 90); d.box(o.wall, f, u - 1.7, u + 0.9, -8.5, -2.4, 9.2, 10.7); d.gable(o.roof, g, -3.7, 2.8, -1.7, 1.7, 10.7, 11.45, { wall: o.wall }); if (detail) panel(d, PANE, f, u - 1.1, u + 0.3, -2.4, -2.3, 9.7, 10.6); }
    w(f, 0.8, 10.4, -0.4, 1, 6.5, 8.2, 2.1); w(f, -13, -1, 0, -1, 6.5, 8.2, 2.6, { end: true });    w(f, 11.8, 33, -0.5, 1, 6.5, 8.2, 2.1); w(f, 11.8, 33, -0.5, 1, 9.6, 11.2, 2.1, { part: 0.8 }); w(f, 34.6, 54, -0.5, 1, 6.4, 8, 2, { part: 0.8 }); w(f, 34.6, 48, -19.6, -1, 7, 8.2, 3); w(f, 12, 27, -15.6, -1, 6.6, 8.4, 3); w(f, 18, 26, -15.6, -1, 9.8, 11.3, 2.6); w(f, 28, 33, -20.4, -1, 10.6, 12.4, 2.4); w(f, 28, 33, -20.4, -1, 6.8, 8.4, 2.4); w(f, -15, -2, 11, -1, 10.2, 11.4, 3.2, { end: true });
    const m = f(-1, -9), z = deckAt(m), g = frame(...m, 141.7); d.pole(WHITE, [...m, z], [...m, 21.2], 0.16, 0.08, near ? 8 : 5); d.rod(WHITE, [...g(-2.2, 0), 14.4], [...g(2.2, 0), 14.4], 0.12); if (near) for (const s of [-2.1, 2.1]) d.rod(DARK, [...g(s, 0), 14.4], [...g(s * 0.25, 0), z + 0.4], 0.03); }
  // The old shed beside it, the gatehouse, and the small stands in the middle.
  { const f = frame(-20.7, 103.4, 141.7), o = { wall: "paint #b9b3a4", roof: GREY, trim: "paint #7d7a70", over: 0.15 }; hall(d, f, -2.6, 4, [[-5, 8.2], [-0.6, 8]], 5.5, o); hall(d, f, 4, 8.2, [[-5, 8.4], [-3, 9.45], [-0.6, 8.4]], 5.5, o); }
  { const f = frame(-173.2, 235.6, 141), o = "paint #cfc8b8"; d.box(o, f, -1.8, 1.4, -2.7, -0.5, 4, 6.5); d.gable("slate #8a5e4a", f, -2.3, 1.9, -3, -0.2, 6.5, 7.2, { hip: 1.3 }); if (detail) { panel(d, PANE, f, -1.5, 1.1, -2.7, -2.76, 5.2, 6.2); panel(d, PANE, f, -1.5, 1.1, -0.5, -0.44, 5.2, 6.2); } }
  // The brown shops: a low front, an upper floor behind it, and a dormer.
  { const f = frame(97.9, 33.5, 24), Z = 4.8, o = { wall: "paint #5e4b3f", roof: "slate #8d8676", trim: "paint #43362e" };
    hall(d, f, 2.8, 27.6, [[-6, 9.25], [-0.2, 7.9]], Z, o); hall(d, f, 18, 27.6, [[-0.2, 7.9], [1.7, 7.4]], Z, { ...o, over: 0.15 });
    hall(d, f, 7.4, 18, [[-12, 10.75], [-9.2, 11.95], [-4.6, 10.8]], Z, o); hall(d, f, 18, 28, [[-13.9, 11.2], [-10, 12.7], [-4.6, 10.85]], Z, o);
    { const g = turned(f, 16.3, -4, 114); d.box(o.wall, f, 14.5, 18, -5, -2, 8, 10.5); d.gable(o.roof, g, -1.5, 2.4, -2, 2.1, 10.5, 11.45, { wall: o.wall }); if (detail) panel(d, PANE, f, 15.2, 17.3, -2, -1.92, 9, 10.2); }
    hall(d, f, 28.3, 32.6, [[-12.4, 9.1], [2, 9.1]], 8.8, { ...o, roof: "slate #a49f90" }); for (const [u, v] of [[32.3, -12], [32.3, -5], [32.3, 1.6]]) d.rod(BEAM, [...f(u, v), Z], [...f(u, v), 9], 0.16);
    w(f, 3.4, 27, -6, -1, 5.7, 7.3, 2.6, { part: 0.7 }); w(f, 8, 17.6, -12, -1, 5.7, 7.3, 2.6, { part: 0.7 }); w(f, 8, 27, -12.01, -1, 9.2, 10.1, 3.2); w(f, 18.6, 27.4, -13.9, -1, 5.7, 7.3, 2.6, { part: 0.7 }); w(f, 3.4, 17.4, -0.2, 1, 5.7, 7.1, 2.8); w(f, 18.6, 27, 1.7, 1, 5.7, 6.9, 2.8); w(f, -13, -6, 28, 1, 8.9, 10.2, 3, { end: true }); w(f, -5.4, -0.6, 2.8, -1, 5.7, 7.3, 2.2, { end: true, part: 0.75 }); awning(f, 9, 17, -12, -1, 7.5); awning(f, 19, 27, -13.9, -1, 7.5); }
  // The white shop with ice cream and candy.
  { const f = frame(113.1, 17.6, 24), Z = 4.7, o = { wall: "paint #dddcd5", roof: "slate #7f786c", trim: "paint #51433a" }, g = turned(f, 0, 0, 114);
    hall(d, f, 4.1, 14.6, [[-8, 10.8], [-3, 12.25], [2.1, 10.9]], Z, o); hall(d, g, 2.2, 6.2, [[-14.6, 7.7], [-4.6, 9.05], [-0.4, 7.7]], Z, o); hall(d, g, -5.6, 2.2, [[-4.1, 8.8], [-0.4, 7.6]], Z, o); hall(d, f, 14.9, 16.2, [[-6.5, 7.5], [0, 7.5]], 7.3, { ...o, over: 0.1 });
    w(f, -6, 1, 14.6, 1, 9, 10.3, 2.4, { end: true, frame: "paint #51433a" }); w(f, -7.4, 1.6, 4.1, -1, 9.4, 10.4, 3, { end: true, frame: "paint #51433a" }); w(f, 5, 14, -8, -1, 9, 10.3, 2.4, { frame: "paint #51433a" }); w(f, 5, 14, -8, -1, 5.6, 7.1, 3, { part: 0.75, frame: "paint #51433a" }); w(f, -7, 1.6, 14.6, 1, 5.5, 7, 2.8, { end: true, part: 0.75, frame: "paint #51433a" }); w(f, -5, 1.6, 0.4, -1, 5.6, 7, 2.2, { end: true, part: 0.75, frame: "paint #51433a" }); awning(f, 5, 14, -8, -1, 7.4); }
  // The red fish stand with its small tower.
  { const f = frame(134.7, -1.2, 115), Z = 4.6, o = { wall: "paint #97402f", roof: "slate #77706a", trim: WHITE };
    hall(d, f, 1.8, 15, [[-9.2, 7.95], [-4.6, 9.75], [-2.8, 9.1]], Z, o); hall(d, f, 0, 1.8, [[-8.6, 7.4], [-3, 8.05]], Z, o); d.box(o.wall, f, 0.4, 15, -2.8, -0.3, Z, 8, { top: o.roof });
    for (const u of [1.2, 5.3, 9.4]) { const g = turned(f, u, 0, 205); hall(d, g, -3.6, 0.2, [[-1.2, 8.9], [0, 9.7], [1.2, 8.9]], 7.6, { ...o, over: 0.2 }); if (detail) panel(d, PANE, f, u - 0.6, u + 0.6, 0.2, 0.28, 8.1, 8.8); }
    const g = frame(124.3, 7.5, 24); hall(d, g, 1.8, 5.2, [[-1.2, 10.1], [0.4, 10.65], [2, 10.1]], Z, o); d.box(o.wall, g, 5.2, 8.5, -2, 1.8, Z, 8.3, { top: o.roof }); w(g, -0.9, 1.7, 1.8, -1, 8.3, 9.5, 0.85, { end: true, part: 0.7 }); w(f, 2.4, 15, -9.2, -1, 5.7, 7.1, 2.6); w(f, 2, 11.4, -0.3, 1, 5.6, 7, 2.6, { part: 0.75 }); }
  { const f = frame(144.2, -15.4, 114), o = { wall: "paint #a9b0a8", roof: GREY, trim: WHITE, over: 0.2 }, g = turned(f, 0, 0, 204); hall(d, g, -0.9, 6.3, [[-7.2, 7.1], [-4.4, 8.4], [-1.3, 7.1]], 4.6, o); d.box("paint #bdb7a6", f, -1.4, 1.3, -5, -1.6, 4.6, 7.2, { top: GREY }); d.box("paint #8f8a80", f, -5, -1.7, -3.8, -0.7, 4.6, 7.3, { top: GREY }); w(f, 1.8, 7, 0.9, 1, 5.5, 6.7, 2.4, { part: 0.75 }); }
  // The restaurant near the end, rebuilt after the fire of 1998: a long low hall, and two cross gables.
  { const f = frame(147.1, -98, 115.8), Z = 4.6, o = { wall: "paint #a39c8f", roof: "slate #857f76", trim: WHITE }, g = turned(f, 0, 0, 205.8);
    hall(d, f, 1.4, 27.6, [[-9.4, 8.4], [-4, 10.45], [3.6, 7.65]], Z, o); d.box(GREY, f, 4, 26, -7.8, -5.2, 8.6, 9.6);
    hall(d, g, -12.2, 1.9, [[-36.6, 8.7], [-31.6, 11.75], [-27.4, 10.1]], Z, o);
    hall(d, f, 36.6, 45, [[-9.8, 8.4], [-7, 9.65], [-3.2, 8.2]], Z, o); d.box(o.wall, f, 40, 44.6, -3.2, 5.6, Z, 7.2, { top: o.roof });
    hall(d, g, -5, 5.4, [[-53, 7.8], [-49, 11.35], [-46.4, 10.75], [-44.8, 8.8]], Z, o); hall(d, f, 45, 53.2, [[-10.8, 8.5], [-9.6, 10.6], [-7, 11.75], [-4.4, 10.6]], Z, o);
    w(f, 2.4, 27, 3.6, 1, 5.7, 7.2, 2.2, { part: 0.85 }); w(f, 3, 27, -9.4, -1, 5.6, 7.4, 2.6, { part: 0.75 }); w(f, 28.2, 36, -12.2, -1, 5.7, 7.5, 2.4, { part: 0.7 }); w(f, 28.8, 35, 1.9, 1, 6, 8.6, 2.1, { part: 0.8 }); w(f, 45.6, 52.6, 5.4, 1, 5.8, 7.4, 2.3, { part: 0.8 }); w(f, 45.6, 52.6, -10.8, -1, 5.7, 7.4, 2.3, { part: 0.75 }); w(f, 37, 44.6, -9.8, -1, 5.7, 7.4, 2.5, { part: 0.75 }); w(f, -4, 5, 53.05, 1, 5.7, 7.1, 2.2, { end: true, part: 0.8 }); }
  // The shellfish restaurant and the bait shop at the end.
  { const f = frame(160.2, -117.7, 113), Z = 4.8, o = { wall: "paint #a9a294", roof: "slate #7d776d", trim: WHITE }, g = turned(f, 0, 0, 203);
    hall(d, f, 2.4, 11.6, [[-11.2, 7.9], [-5.6, 9.8], [-0.6, 8.2]], Z, o); hall(d, g, -10, -0.3, [[-2.4, 10], [0.9, 11.25], [3.6, 9.7]].map(([v, z]) => [v, z]), Z, o); d.box(o.wall, f, -9.6, -3.6, -6.4, -1.6, Z, 8.8, { top: GREY });
    w(f, 3, 11, -11.2, -1, 5.7, 7.2, 2.4, { part: 0.75 }); w(f, 3, 11, -0.6, 1, 5.9, 7.2, 2.6); w(f, -10, -2, 11.6, 1, 5.8, 7.2, 2.5, { end: true, part: 0.75 }); w(f, -9, -4, -6.4, -1, 5.8, 7.2, 2.4); }
  return d;
}

const SPOT = { wharf: [-40, 120], sea: [101, 84], shops: [100, 30] }, geo = around(HOME), look = Boolean(process.env.GLB), zero = 5.4, base = look ? 0 : low();
/** The road's middle line, for the map's own road and its cars. */
const LINE = [[-187.2, 249.2], [-182, 244.6], [-168.4, 234], [-160.6, 227.7], [-138, 210.5], [-117.2, 193.8], [-102.1, 182.1], [-52, 142], [-3, 102.6], [18.2, 85.9], [40.4, 67.8], [82.4, 34.5], [99, 21.4], [110.2, 10.6], [124.5, -6], [145, -48], [164, -88], [168, -110], [168, -145], [168, -183]];
const ground = (p) => (look ? 0 : groundAt(geo.latlon(p)));
await put("stearns-wharf", {
  home: HOME, spot: SPOT.wharf, zero, make: wharf, name: "Stearns Wharf", building: "w37312248", source: "https://www.openstreetmap.org/way/37312248",
  road: { height: round((zero + 0.2 - base) * 100) / 100, width: 28, raised: true, ends: [geo.latlon(LINE[0]), geo.latlon(LINE.at(-1))], along: LINE.map((p) => [...geo.latlon(p), round((deckAt(p) + 0.12 - base) * 100) / 100]) },
  notes: "The deck's outline is OpenStreetMap's, a little wider in the east where the USGS laser scan of 2018 shows more deck. The deck's height is from that scan. The number and spacing of the piles, about 2,000 here, are estimated. Colors are from openly licensed photos on Wikimedia Commons.",
});
await put("sea-center", {
  home: HOME, spot: SPOT.sea, zero: ground(SPOT.sea), make: sea, name: "Santa Barbara Museum of Natural History Sea Center", building: "w1461659817", source: "https://www.openstreetmap.org/way/1461659817",
  notes: "A plain shape, because the building is from the 2000s. Its place and roofs follow the USGS laser scan of 2018. The windows are simplified, and the colors are from openly licensed photos on Wikimedia Commons.",
});
await put("stearns-wharf-shops", {
  home: HOME, spot: SPOT.shops, zero: ground(SPOT.shops), make: shops, name: "Stearns Wharf shops and restaurants", building: "w1460947369", source: "https://www.openstreetmap.org/way/1460947369",
  replaces: ["w1461325785", "w1461669323", "w1461669943", "w1461670399", "w1461670569", "w1461670711", "w1461670784", "w1461671226", "w1461671450", "w1461671465", "w1546861560", "w555359156"],
  notes: "Plain shapes without signs. Roofs and walls follow the USGS laser scan of 2018. Fronts, windows and awnings are simplified, and the colors of the two restaurants at the far end and of the sheds are estimated. Other colors are from openly licensed photos on Wikimedia Commons.",
});
// People can walk on the whole deck, not only on its road. The map's flat drawing of the wharf on the water goes.
if (!look) {
  const rows = [], scene = json("scene.json");
  for (const [f, zone, u0, u1] of [[A1, 1, 46, 345], [A2, 2, -150, 140], [A3, 3, -4, 78]]) for (let v = -75; v <= 75; v += 3) {
    let run = [];
    const end = () => { if (run.length > 1) rows.push(run.filter((_, i) => i % 5 === 0 || i === run.length - 1)); run = []; };
    for (let u = u0; u <= u1; u += 2) { const p = f(u, v); if (on(p) && (part(p) === zone || part(f(u - 4, v)) === zone)) run.push(p); else end(); }
    end();
  }
  const own = (r) => { const [x, y] = geo.halves([0, 0]); return abs(r[1] - x) < 500 && abs(r[2] - y) < 600; };
  scene.floors = [...(scene.floors ?? []).filter((r) => !own(r)), ...rows.map((r) => [4, ...r.flatMap((p) => [...geo.halves(p).map(round), round((deckAt(p) - base) * 20) / 10])])];
  const here = geo.halves([-60, 148]);
  scene.piers = (scene.piers ?? []).filter((r) => !inside(here, Array.from({ length: r.length / 2 }, (_, i) => [r[i * 2], r[i * 2 + 1]])));
  writeFileSync(`${folder}scene.json`, JSON.stringify(scene));
  console.log(`${rows.length} strips to walk on`);
}
