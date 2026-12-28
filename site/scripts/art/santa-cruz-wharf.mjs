// The Santa Cruz Municipal Wharf: its deck on thousands of timber piles, its white railings, and the shops and restaurants on it.
// Run with: node site/scripts/art/santa-cruz-wharf.mjs, then npm run roads -- places/us/santa-cruz, so the map's own road runs over the deck.
// The deck's outline is OpenStreetMap's, which already leaves out the end that broke off in the storm of December 23, 2024. Its height and the shapes of the buildings come from the USGS laser scan of 2020. The number and spacing of the piles are estimated: about 4,450 stand under the real one.
import { writeFileSync } from "node:fs";
import { inside, project } from "../../../packages/opencities/src/builder/geo.mjs";
import { drawing, folder, frame, HOME, json, KX, KY, latlon, low, pave, put } from "./santa-cruz-kit.mjs";

const { PI, cos, sin, hypot, abs, min, max, floor, round } = Math;
const EDGE = [[-439.3, -7.6], [-390.7, -47.5], [-322.1, -106], [-313, -113.5], [-314.6, -115.5], [-293.2, -133.2], [-292.3, -131.9], [-280, -143.4], [-288.3, -153.2], [-273, -166.1], [-264.4, -155.7], [-206, -205.1], [-218.9, -220.2], [-187, -247.5], [-180.4, -247.9], [-147.1, -275.4], [-107.8, -308.8], [-94.1, -320.3], [-88, -325.5], [-69.4, -341.3], [-55.8, -352.9], [-20.4, -382.8], [-9.5, -392], [16.7, -414.5], [12.3, -420.1], [16.7, -434.5], [46, -459.5], [50.6, -473.7], [49.4, -474.5], [51.6, -481.8], [52.9, -481.8], [58.7, -501.7], [63.9, -504.4], [70.1, -526.6], [77.8, -524.5], [102.3, -518.2], [104.8, -516.2], [106.9, -515.5], [92.9, -468.7], [90.4, -459.9], [93.2, -459], [91.9, -454.3], [90.8, -454.7], [88.3, -445.7], [89.9, -445.3], [87.2, -436.2], [83.6, -437], [77.2, -415.9], [92.6, -398.6], [-26.9, -297.9], [-40.3, -312.2], [-296.8, -94.8], [-312.9, -91.1], [-378.6, -35.6], [-395.5, -21.2], [-394.9, -20.5], [-401.7, -15.2], [-397.9, -10.6], [-406.1, -4], [-410.2, -9.6], [-419.1, -2.1], [-426.1, 4.3]];
/** The deck climbs from the beach to its full height, by meters along the wharf. */
const RISE = [[0, 4.9], [46, 5.34], [98, 5.77], [152, 6.27], [176, 6.38], [242, 6.87], [400, 7.02], [2000, 7.08]], A1 = frame(-435, 2.4, -40.3), A2 = frame(64.7, -416.7, -73.2);
const deckAt = ([e, n]) => { const s = max(0, A1.back(e, n)[0]), i = max(1, RISE.findIndex(([x]) => x > s)), [a, b] = [RISE[i - 1], RISE[i]]; return a[1] + ((b[1] - a[1]) * (s - a[0])) / (b[0] - a[0]); };
const on = (p) => inside(p, EDGE), outer = ([e, n]) => n < -417 - (e - 12) * 0.02, NAMES = ["#c9d6dc", "#e6e0cd", "#8fb0bd", "#d9b48a", "#eceae4", "#7f9f98", "#c97f62", "#b9c7b0"];
const WHITE = "paint #eeece6", ASPHALT = "concrete #ab9f8a", WALK = "concrete #c2b8a4", TIMBER = "paint #5a4a3a", PILE = "paint #42382e", WET = "paint #26241f", PANE = "glass #39454e", DARK = "paint #2c2a2e", GREY = "slate #868a8c", LAMP = "lamp #ffe9bd", STEEL = "paint #9aa0a4";

/** The edge with a point every few meters, so the deck can slope. */
const dense = (step) => EDGE.flatMap((a, i) => { const b = EDGE[(i + 1) % EDGE.length], n = max(1, Math.ceil(hypot(b[0] - a[0], b[1] - a[1]) / step)); return Array.from({ length: n }, (_, k) => [a[0] + ((b[0] - a[0]) * k) / n, a[1] + ((b[1] - a[1]) * k) / n]); });

function wharf(how) {
  const d = drawing(), near = how === "near", far = how === "far", detail = !far, ring = dense(far ? 60 : 12);
  // The timber edge of the deck.
  for (let i = 0; i < ring.length; i++) { const a = ring[i], b = ring[(i + 1) % ring.length], [x, y] = [deckAt(a), deckAt(b)]; d.quad(TIMBER, [...b, y - 0.85], [...a, x - 0.85], [...a, x - 0.02], [...b, y - 0.02]); }
  { // One even surface, cut from the real outline.
    const flat = drawing(); flat.lid("x #000000", ring, 0); const t = flat.s.sets.get("x #000000"); for (let i = 0; i < t.length; i += 9) { const q = [0, 3, 6].map((j) => { const p = [t[i + j], -t[i + j + 2]]; return [...p, deckAt(p)]; }); d.tri(ASPHALT, ...q); d.tri(TIMBER, ...[q[0], q[2], q[1]].map(([x, y, z]) => [x, y, z - 0.85])); }
  }
  // Walks, curbs and white lines beside the road, and parking bays where the deck is wide.
  const strip = (m, f, u0, u1, v0, v1, up, step = 10) => { for (let u = u0; u < u1 - 0.01; u += step) { const w = min(u1, u + step), c = [f(u, v0), f(w, v0), f(w, v1), f(u, v1)]; if (c.every(on)) d.quad(m, ...c.map((p) => [...p, deckAt(p) + up])); } };
  if (detail) {
    strip(WALK, A1, 0, 170, -7.4, -4.4, 0.04); strip(WALK, A1, 0, 170, 4.6, 7.4, 0.04); strip(WHITE, A1, 4, 545, -0.08, 0.08, 0.05, 6); strip(WALK, A1, 172, 548, 11.2, 14.4, 0.04); strip(WALK, A1, 256, 548, -13, -9.6, 0.04);
    for (let u = 178; u < 505; u += near ? 2.9 : 5.8) for (const [v0, v1] of [[5.8, 10.8]]) { const c = [A1(u, v0), A1(u + 0.12, v0), A1(u + 0.12, v1), A1(u, v1)]; if (c.every(on)) d.quad(WHITE, ...c.map((p) => [...p, deckAt(p) + 0.05])); }
    for (let u = 516; u < 640; u += near ? 2.9 : 5.8) for (const v of [8, 27]) { const c = [A1(u, v), A1(u + 0.12, v), A1(u + 0.12, v + 9), A1(u, v + 9)]; if (c.every(on)) d.quad(WHITE, ...c.map((p) => [...p, deckAt(p) + 0.05])); }
    for (let u = 4; u < 96; u += near ? 2.9 : 5.8) { const c = [A2(u, 8.6), A2(u + 0.12, 8.6), A2(u + 0.12, 13.4), A2(u, 13.4)]; if (c.every(on)) d.quad(WHITE, ...c.map((p) => [...p, deckAt(p) + 0.05])); }
  }
  // Rows of piles across the wharf, with a cap beam on each row and braces near the water.
  const row = (f, u, ok) => {
    let first = null, last = null; const gap = far ? 7 : near ? 2.15 : 3.2;
    for (let v = -58; v <= 58; v += gap) {
      const p = f(u, v + 0.3 * sin(u * 3 + v)); if (!on(p) || !ok(p)) { if (first && last && first !== last) d.rod(TIMBER, first, last, 0.4, 0.36); first = last = null; continue; }
      const z = deckAt(p), lean = near ? 0.14 * sin(u * 7 + v * 13) : 0, q = [p[0] + lean, p[1] - lean]; first ??= [...p, z - 1.02]; last = [...p, z - 1.02];
      if (far) { d.rod(PILE, [...p, -3], [...p, z - 0.8], 1.1); continue; }
      d.pole(PILE, [...q, near ? 1.3 : -4], [...p, z - 0.85], 0.2, 0.18, near ? 6 : 4, false); if (near) d.pole(WET, [...q, -4], [...q, 1.35], 0.26, 0.23, 6, false);
    }
    if (first && last && first !== last) d.rod(TIMBER, first, last, 0.4, 0.36);
  };
  const every = far ? 14 : near ? 4.6 : 6.4; for (let u = 14; u < 640; u += every) row(A1, u, (p) => !outer(p)); for (let u = -8; u < 118; u += every) row(A2, u, outer);
  // Long timbers tie the outer rows together a little above the water.
  if (detail) for (const [f, u0, u1, ok] of [[A1, 60, 640, (p) => !outer(p)], [A2, 0, 118, outer]]) for (let u = u0; u < u1; u += every) { const ends = (w) => { let a = null, b = null; for (let v = -58; v <= 58; v += 0.5) { const p = f(w, v); if (on(p) && ok(p)) { a ??= p; b = p; } } return a && [a, b]; }, [p, q] = [ends(u), ends(u + every)]; if (!p || !q) continue; for (const k of [0, 1]) if (hypot(p[k][0] - q[k][0], p[k][1] - q[k][1]) < every * 1.3) { d.rod(TIMBER, [...p[k], 2.3], [...q[k], 2.3], 0.24, 0.3); if (near && round(u / every) % 4 === 0) d.rod(TIMBER, [...p[k], 2.2], [...q[k], 5.6], 0.2); } }
  // White timber railings all around, except at the shore, with a wide top board.
  EDGE.forEach((a, i) => {
    if (i === EDGE.length - 1) return; const b = EDGE[i + 1], long = hypot(b[0] - a[0], b[1] - a[1]), at = (t, z) => { const p = [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]; return [...p, deckAt(p) + z]; }, parts = max(1, Math.ceil(long / 40)), n = max(1, round(long / (near ? 2.3 : 4.6)));
    for (let k = 0; k < parts; k++) { const [s, t] = [k / parts, (k + 1) / parts]; if (far) { d.sheet(WHITE, at(s, 0.3), at(t, 0.3), at(t, 1.1), at(s, 1.1)); continue; } d.rod(WHITE, at(s, 1.1), at(t, 1.1), 0.26, 0.08); for (const z of near ? [0.25, 0.55, 0.85] : [0.6]) d.rod(WHITE, at(s, z), at(t, z), 0.05, near ? 0.14 : 0.2); }
    if (detail) for (let k = 0; k <= n; k++) d.rod(WHITE, at(k / n, -0.5), at(k / n, 1.08), 0.15);
  });
  // Tall white lamps with a bent neck.
  const lamp = (p, inward) => { const z = deckAt(p), t = [p[0] + inward[0] * 1.1, p[1] + inward[1] * 1.1]; d.pole(WHITE, [...p, z], [...p, z + 5.9], 0.09, 0.07, near ? 8 : 5, false); const n = near ? 6 : 3, at = (i) => { const a = (i / n) * PI; return [p[0] + inward[0] * 0.55 * (1 - cos(a)), p[1] + inward[1] * 0.55 * (1 - cos(a)), z + 5.9 + 0.5 * sin(a)]; }; for (let i = 0; i < n; i++) d.rod(WHITE, at(i), at(i + 1), 0.1); d.turned(WHITE, t, [[0.42, z + 5.55], [0.2, z + 5.78], [0.06, z + 5.95]], near ? 10 : 6); d.bulb(LAMP, [...t, z + 5.5], 0.2); };
  if (detail) { const [e1, n1] = [cos((-40.3 * PI) / 180), sin((-40.3 * PI) / 180)], [e2, n2] = [cos((-73.2 * PI) / 180), sin((-73.2 * PI) / 180)]; for (let u = 12; u < 640; u += 24) for (const s of [1, -1]) { let v = s * 58; while (abs(v) > 1 && !(on(A1(u, v)) && !outer(A1(u, v)))) v -= s * 0.5; if (abs(v) > 1 && !(s < 0 && u > 256 && u < 480)) lamp(A1(u, v - s * 0.3), [n1 * s, -e1 * s]); } for (let u = 20; u < 112; u += 23) for (const s of [1, -1]) { let v = s * 50; while (abs(v) > 1 && !(on(A2(u, v)) && outer(A2(u, v)))) v -= s * 0.5; if (abs(v) > 1) lamp(A2(u, v - s * 0.3), [n2 * s, -e2 * s]); } }
  // Benches look out to sea.
  if (near) for (let u = 20; u < 520; u += 16) { const v = u < 172 ? 6.3 : 13.2, p = A1(u, v); if (!on(p)) continue; const f = frame(...p, -40.3), z = deckAt(p); d.box("paint #9b7350", f, -0.9, 0.9, -0.22, 0.22, z + 0.42, z + 0.5, { base: true }); d.box("paint #9b7350", f, -0.9, 0.9, -0.3, -0.22, z + 0.55, z + 1, { base: true }); for (const s of [-0.7, 0.7]) d.box(DARK, f, s - 0.04, s + 0.04, -0.25, 0.2, z, z + 0.42); }
  // Sea lions sleep on the beams under the outer end.
  if (detail) for (let i = 0; i < 16; i++) { const p = A2(62 + (i % 8) * 4.9, 11 + floor(i / 8) * 4.4 + sin(i * 5)); if (!on(p)) continue; const a = (i * 2.4) % 6.28, f = [cos(a), sin(a)], z = 1.9, at = (s, h) => [p[0] + f[0] * s, p[1] + f[1] * s, z + h]; d.box(TIMBER, frame(...p, -73.2), -2.3, 2.3, -1, 1, 1.5, 1.72, { base: true }); const m = ["paint #5b4636", "paint #6d5442", "paint #4a3a2e"][i % 3]; d.pole(m, at(-1.1, 0), at(-0.2, 0.1), 0.1, 0.34, 8); d.pole(m, at(-0.2, 0.1), at(0.6, 0.18), 0.34, 0.26, 8); d.pole(m, at(0.6, 0.18), at(1, 0.55), 0.24, 0.13, 8); }
  // A boat landing with stairs and a small hoist, on the lee side.
  if (detail) { const f = A1, p = (u, v, z) => [...f(u, v), z], u = 486, v = 15.6; for (let i = 0; i < 12; i++) d.rod(TIMBER, p(u + i * 0.62, v + 0.2, 6.6 - i * 0.42), p(u + i * 0.62, v + 1.6, 6.6 - i * 0.42), 0.5, 0.08); d.box(TIMBER, f, u + 7.4, u + 16, v, v + 2.4, 1.2, 1.5, { base: true }); for (const w of [u + 8, u + 12, u + 15.6]) d.pole(PILE, p(w, v + 2.2, -4), p(w, v + 2.2, 2.6), 0.18, 0.18, 6); const h = A2(28, 21.5), q = [...A2(28, 25)]; d.pole("paint #c2a03a", [...h, 7], [...h, 11.4], 0.16, 0.14, 8); d.rod("paint #c2a03a", [...h, 11.3], [...q, 11.7], 0.18); d.rod(DARK, [...q, 11.6], [...q, 8.8], 0.04); }
  return d;
}

// The buildings on the deck. Walls and roofs follow the scan, and the fronts are simple: painted boards, big windows and awnings.
function shops(how) {
  const d = drawing(), near = how === "near", detail = how !== "far", Z = 7.03;
  const panel = (m, f, u0, u1, v, z0, z1, out) => d.box(m, f, u0, u1, min(v, v + out), max(v, v + out), z0, z1, { base: true });
  /** A front: windows, a door, an awning and a lit sign. */
  const front = (f, u0, u1, v, s, awning, sign, z = Z) => { if (!detail) return; const n = max(1, round((u1 - u0) / 3)), w = (u1 - u0) / n; for (let i = 0; i < n; i++) { panel(PANE, f, u0 + i * w + 0.25, u0 + (i + 1) * w - 0.25, v, z + (i % 3 === 1 ? 0.05 : 0.8), z + 2.3, s * 0.05); if (near) { panel(WHITE, f, u0 + i * w + 0.18, u0 + (i + 1) * w - 0.18, v, z + 2.3, z + 2.42, s * 0.1); panel(WHITE, f, u0 + (i + 0.5) * w - 0.04, u0 + (i + 0.5) * w + 0.04, v, z + 0.8, z + 2.3, s * 0.09); } } if (awning) { const q = (u, o, h) => [...f(u, v + s * o), z + h], m = near ? round((u1 - u0) / 0.6) : 1; for (let i = 0; i < m; i++) { const [a, b] = [u0 + ((u1 - u0) * i) / m, u0 + ((u1 - u0) * (i + 1)) / m], c = [q(a, 0, 3), q(b, 0, 3), q(b, 1.5, 2.5), q(a, 1.5, 2.5)]; d.sheet(i % 2 ? WHITE : awning, ...(s > 0 ? c.toReversed() : c)); } } panel(LAMP, f, u0 + 0.4, u1 - 0.4, v, z + 2.46, z + 2.56, s * 0.12); if (near && sign) d.sign(LAMP, sign, (u, h) => [...f((u0 + u1) / 2 - s * u, v + s * 0.12), z + 3.25 + h], 0.62, 0.09); };
  const boards = (f, u0, u1, v, z0, z1, s) => { if (near) for (let z = z0 + 0.35; z < z1; z += 0.35) panel("paint #b9b4a8", f, u0, u1, v, z, z + 0.03, s * 0.025); };
  // Lifeguard headquarters, with its lookout.
  { const f = frame(-287.1, -152.9, -39.7), z = deckAt([-277, -155]); d.box("paint #dfe6e8", f, 0, 18.4, -9.1, 0, z - 0.3, 9.9, { top: GREY }); d.box("paint #dfe6e8", f, 0.4, 5, -5.4, -0.6, 9.9, 11.2); d.box(PANE, f, 0.5, 4.9, -5.3, -0.7, 11.2, 12.5); for (const [u, v] of [[0.5, -5.3], [4.9, -5.3], [4.9, -0.7], [0.5, -0.7]]) d.box(WHITE, f, u - 0.12, u + 0.12, v - 0.12, v + 0.12, 11.2, 12.5); d.gable("paint #3f7fa3", f, -0.2, 5.6, -6, 0, 12.5, 13.4, { hip: 2.6 }); d.rod(STEEL, [...f(4.4, -1), 13], [...f(4.4, -1), 15.6], 0.07); front(f, 6, 17.6, 0, 1, null, "LIFEGUARD", z); if (detail) for (let u = 1; u < 17; u += 4) panel(PANE, f, u, u + 2.4, -9.1, z + 1, z + 2.2, -0.05); }
  // The first shops, low and gabled.
  { const f = frame(-199.3, -218.6, -39.4), z = 6.93; d.box("paint #86a5b3", f, 0, 14.2, 0, 8, z - 0.2, 10, { cap: false }); d.gable(GREY, f, -0.4, 14.6, -0.4, 8.4, 10, 11.8, { wall: "paint #86a5b3" }); boards(f, 0, 14.2, 8, z, 10, 1); front(f, 0.6, 13.6, 8, 1, "paint #2f6fa8", "GIFTS", z); front(f, 0.6, 13.6, 0, -1, null, null, z); }
  { const ring = [[-194.5, -235.3], [-185.2, -241.7], [-171.5, -240.6], [-171.8, -233.5], [-183.8, -223.2]], f = frame(-183.8, -223.2, -40.6); d.block("paint #e5ddc6", ring, 6.8, 11.4, { top: GREY }); d.block(WHITE, ring, 10.9, 11.8, { cap: false }); d.turned("paint #b9463a", [-182.6, -226.4], [[2.2, 11.4], [2.2, 12.6], [0, 14.6]], near ? 12 : 8); front(f, 0.6, 15.2, 0, 1, "paint #b9463a", "BAY TOURS", 6.95); }
  // The wharf's own office, and the long row of fish markets and restaurants behind it.
  { const ring = [[-180.8, -246.4], [-180.7, -245.2], [-179, -243.5], [-161.9, -242.1], [-144.7, -256.5], [-154.6, -268.5]], f = frame(-161.9, -242.1, -40); d.block("paint #a9bcae", ring, 6.8, 10.9, { top: GREY }); d.box("paint #a9bcae", frame(-161.9, -242.1, -40), 4, 21.6, -15, -0.6, 10.9, 12.1, { top: GREY }); d.turned("paint #7a5a45", [-179.2, -245.4], [[1.7, 6.9], [1.7, 12.4], [0, 14.3]], 8); front(f, 0.6, 21.6, 0, 1, "paint #3b7a63", "WHARF", 6.97); }
  { const f = frame(-154.3, -269.3, -40.15), LONG = 124.3, DEEP = 16.4, cuts = [0, 15, 28, 44, 58, 72, 88, 104, LONG], words = ["CHOWDER", "FISH MARKET", "SEAFOOD", "ICE CREAM", "GRILL", "OYSTERS", "CAFE", "CRAB"], cloth = ["#b9463a", "#2f6fa8", "#2f8f6a", "#d9a441", "#7a2f45", "#2f6fa8", "#b9463a", "#3b7a63"];
    cuts.slice(0, -1).forEach((u, i) => {
      const w = cuts[i + 1], m = `paint ${NAMES[i]}`, h = [11.1, 11.5, 11, 12.2, 11.2, 11.7, 11.4, 11.9][i];
      d.box(m, f, u, w, 0, DEEP, Z - 0.3, 11, { top: GREY }); d.box(m, f, u + 0.05, w - 0.05, DEEP - 0.5, DEEP + 0.02, 10.6, h); d.box(WHITE, f, u, w, DEEP - 0.6, DEEP + 0.14, h, h + 0.18, { base: true });
      if (i % 3 === 1) { const c = (u + w) / 2, q = (a, z, o = 0) => [...f(a, DEEP + 0.03 + o), z]; d.tri(m, q(c + 3.4, h), q(c - 3.4, h), q(c, h + 2)); d.quad(GREY, q(c - 3.8, h - 0.1, 0.4), q(c, h + 2.15, 0.4), q(c, h + 2.15, -6), q(c - 3.8, h - 0.1, -6)); d.quad(GREY, q(c, h + 2.15, 0.4), q(c + 3.8, h - 0.1, 0.4), q(c + 3.8, h - 0.1, -6), q(c, h + 2.15, -6)); d.sheet(GREY, q(c - 3.8, h - 0.1, 0.4), q(c, h + 2.15, 0.4), q(c, h + 2.3, 0.4), q(c - 3.8, h + 0.05, 0.4)); }
      boards(f, u, w, DEEP, Z, h, 1); front(f, u + 0.5, w - 0.5, DEEP, 1, `paint ${cloth[i]}`, words[i]);
      if (detail) { const n = round((w - u) / 2.6); for (let k = 0; k < n; k++) panel(PANE, f, u + 0.3 + (k * (w - u - 0.4)) / n, u + ((k + 1) * (w - u - 0.4)) / n, 0, Z + 0.9, Z + 2.8, -0.05); if (near) for (const [a, b] of [[0.3, 0.3], [0.62, 0.55]]) { const p = f(u + (w - u) * a, DEEP * b); d.box(STEEL, frame(...p, -40.15), -1, 1, -0.7, 0.7, 11, 12.1); d.pole(STEEL, [...f(u + (w - u) * a + 2, DEEP * b), 11], [...f(u + (w - u) * a + 2, DEEP * b), 12.6], 0.2, 0.2, 8); } }
    });
    if (detail) panel(LAMP, f, 0.5, LONG - 0.5, 0, Z + 2.95, Z + 3.05, -0.1); }
  // Two houses drawn like ships, white and round at the end, with decks along the upper floor.
  const ship = (low, high, rail, turn, name, side) => {
    d.block(WHITE, low, Z - 0.2, 10.3, { top: "concrete #a9a49b" }); d.block(WHITE, high, 10.3, 13.9, { top: "concrete #a9a49b" }); d.block("paint #2f6fa8", high, 13.9, 14.2, { top: "concrete #a9a49b" });
    if (!detail) return;
    const grow = (r, k) => { const c = r.reduce((t, p) => [t[0] + p[0] / r.length, t[1] + p[1] / r.length], [0, 0]); return r.map(([x, y]) => { const l = hypot(x - c[0], y - c[1]); return [x + ((x - c[0]) * k) / l, y + ((y - c[1]) * k) / l]; }); };
    d.block(PANE, grow(high, 0.05), 11.1, 12.7, { cap: false }); d.block("paint #2f6fa8", grow(low, 0.06), 9.7, 10, { cap: false }); d.block(PANE, grow(low, 0.05), 7.9, 9.3, { cap: false });
    for (const [r, z0, z1, step] of [[grow(high, 0.09), 11, 12.8, 1.7], [grow(low, 0.09), 7.8, 9.4, 2]]) r.forEach((a, i) => { const b = r[(i + 1) % r.length], n = max(1, round(hypot(b[0] - a[0], b[1] - a[1]) / step)); for (let k = 0; k < n; k++) { const p = [a[0] + ((b[0] - a[0]) * k) / n, a[1] + ((b[1] - a[1]) * k) / n]; d.rod(WHITE, [...p, z0], [...p, z1], 0.24); } });
    rail.forEach((a, i) => { const b = rail[(i + 1) % rail.length]; for (const z of near ? [10.7, 11.05, 11.4] : [11.4]) d.rod(WHITE, [...a, z], [...b, z], 0.06); const n = max(1, round(hypot(b[0] - a[0], b[1] - a[1]) / 1.8)); for (let k = 0; k < n; k++) { const p = [a[0] + ((b[0] - a[0]) * k) / n, a[1] + ((b[1] - a[1]) * k) / n]; d.rod(WHITE, [...p, 10.3], [...p, 11.4], 0.06); d.bulb(LAMP, [...p, 14.25 - (k % 1)], 0.01); } });
    const m = high.reduce((t, p) => [t[0] + p[0] / high.length, t[1] + p[1] / high.length], [0, 0]); d.pole(WHITE, [...m, 14], [...m, 18.6], 0.08, 0.05, 6); d.tri("paint #b9463a", [...m, 18.5], [m[0] + 1.6, m[1] + 0.4, 18.1], [...m, 17.6]); d.tri("paint #b9463a", [...m, 17.6], [m[0] + 1.6, m[1] + 0.4, 18.1], [...m, 18.5]);
    d.block(LAMP, grow(high, 0.12), 12.85, 12.95, { cap: false }); if (near) d.sign(LAMP, name, (u, h) => [...side(u), 13.0 + h], 0.75, 0.1); void turn;
  };
  { const f = frame(-13.6, -365.9, -41.6), low = [[-13.6, -365.9], [-24.5, -379], [7.6, -406.2], [12.8, -405.4], [17.1, -399.5], [16.6, -393.2]], high = [[-4.6, -374.4], [-14.4, -386.6], [7.4, -404.8], [12.2, -404], [15.8, -399], [15.3, -393.8]].map(([x, y]) => [x + 0.2, y]); ship(low, high, low, -41.6, "SEAFOOD", (u) => f(24 + -u * -1, 0.35)); }
  { const f = frame(63.6, -453.6, -74.7), low = [[51.2, -458.4], [54.6, -453.2], [57.2, -450.6], [63.2, -453], [65.2, -457], [74.6, -492.4], [73.4, -495.4], [62.2, -496.6]], high = [[53.9, -465.6], [65.4, -462.6], [71.9, -487], [71.4, -491], [68, -493.6], [64.4, -493.2], [61.8, -490.4]]; ship(low, high, low, -74.7, "RESTAURANT", (u) => f(22 + u, 1.2)); }
  // Three saw-toothed gables: candy and crafts.
  { const teeth = [[50.6, -427.4], [55.6, -433], [58, -438.6]]; d.block("paint #dfe8ea", [[45, -433.4], [50.6, -426.4], [55.6, -430.4], [53.4, -434], [58, -438.4], [55.8, -441.4], [60, -445.4], [54.2, -453.4], [48.4, -449.4]], Z - 0.2, 12.3, { top: GREY }); teeth.forEach(([e, n], i) => { const f = frame(e, n, -40); d.gable(["paint #4f88a3", "paint #b9463a", "paint #3b7a63"][i], f, -4.4, 3.4, -8.4 + i, 0.6, 12.3, 14.7, { wall: WHITE }); }); const f = frame(50.6, -426.4, -41); front(f, 0.4, 6, 0, 1, "paint #d0567a", "CANDY"); front(frame(53.4, -434, -44), 0.4, 6, 0, 1, "paint #2f8f86", "CRAFTS"); front(frame(55.8, -441.4, -44), 0.3, 5.5, 0, 1, "paint #d9a441", null); }
  // A covered walk joins them, with a small clock tower where it bends.
  { const path = [[17.6, -395.4], [38.6, -412.6], [44.4, -431]]; for (let i = 0; i < 2; i++) { const [a, b] = [path[i], path[i + 1]], long = hypot(b[0] - a[0], b[1] - a[1]), f = frame(...a, (Math.atan2(b[1] - a[1], b[0] - a[0]) * 180) / PI); d.gable("paint #4f88a3", f, -0.6, long + 0.6, -1.5, 1.5, 9.7, 10.5); if (detail) for (let u = 0.4; u < long; u += 3.4) for (const v of [-1.3, 1.3]) d.rod(WHITE, [...f(u, v), Z], [...f(u, v), 9.7], 0.16); if (detail) for (let u = 2; u < long; u += near ? 1.7 : 4) d.bulb(LAMP, [...f(u, 1.4), 9.6], 0.08); } const f = frame(35.6, -413, -40); d.box(WHITE, f, -1.3, 1.3, -1.3, 1.3, Z, 13); d.gable("paint #b9463a", f, -1.6, 1.6, -1.6, 1.6, 13, 15.1, { hip: 1.58 }); if (detail) for (const t of [0, 90, 180, 270]) { const g = frame(35.6, -413, t - 40), n = near ? 16 : 8, c = [...g(0, 1.36), 12]; for (let i = 0; i < n; i++) { const [a, b] = [i, i + 1].map((k) => [...g(0.85 * cos((k / n) * 2 * PI), 1.36), 12 + 0.85 * sin((k / n) * 2 * PI)]); d.tri("lamp #fff6df", c, b, a); d.tri("lamp #fff6df", c, a, b); } d.rod(DARK, c, [...g(0.1, 1.4), 12.6], 0.07); d.rod(DARK, c, [...g(0.45, 1.4), 11.85], 0.07); } }
  // An old fishing boat on show, and small stands.
  { const f = frame(-206.6, -210.6, -40), hull = [[-3.6, 0.05, 1.5], [-2.4, 0.75, 1.2], [0, 1.05, 1.05], [2.4, 0.75, 1.2], [3.8, 0.05, 1.7]], p = (u, v, z) => [...f(u, v), 7 + z]; for (let i = 0; i + 1 < hull.length; i++) { const [a, b] = [hull[i], hull[i + 1]]; for (const s of [-1, 1]) { d.sheet(WHITE, p(a[0], 0, 0.45), p(b[0], 0, 0.45), p(b[0], s * b[1], b[2] + 0.2), p(a[0], s * a[1], a[2] + 0.2)); if (detail) d.rod("paint #2f8f6a", p(a[0], s * a[1], a[2] + 0.2), p(b[0], s * b[1], b[2] + 0.2), 0.14); } } d.rod("paint #8a6a4c", p(0.4, 0, 0.8), p(0.4, 0, 4.2), 0.12); }
  for (const [e, n, m, w] of [[-243, -147, "paint #3f7fa3", 2.6], [-186, -196, "paint #b9463a", 3], [-157, -213, "paint #2f8f6a", 3], [-67, -292, "paint #d9a441", 3]]) { const f = frame(e, n, -40), z = deckAt([e, n]); d.box(m, f, -w, w, -1.4, 1.4, z, z + 2.5, { cap: false }); d.gable(GREY, f, -w - 0.4, w + 0.4, -1.8, 1.8, z + 2.5, z + 3.4, { hip: 1.2 }); if (detail) panel(PANE, f, -w + 0.4, w - 0.4, -1.4, z + 1, z + 2, -0.05); }
  return d;
}

const source = "santa-cruz-wharf";
if (process.env.GLB) { await put("santa-cruz-wharf", { spot: [-120, -245], make: wharf }); await put("santa-cruz-wharf-shops", { spot: [-80, -320], make: shops }); process.exit(); }
/** The road's middle line, for the map's own road and its cars. */
const line = [[-435, 2.4], [-400, -28], [-360, -61.9], [-318.6, -97.5], [-298.6, -109.9], [-250, -150.8], [-207.2, -186.8], [-151.5, -233.8], [-46.5, -322.7], [-41.4, -327.1], [64.7, -416.7], [66.5, -419.7], [89.1, -495.9], [85, -513]];
await put("santa-cruz-wharf", {
  name: "Santa Cruz Wharf", building: "r7063040", script: source, spot: [-120, -245], make: wharf, replaces: [],
  road: { height: 7.05 - low, width: 22, raised: true, ends: [latlon(line[0]), latlon(line.at(-1))], along: line.map((p) => [...latlon(p), round((deckAt(p) + 0.14 - low) * 100) / 100]) },
  notes: "The deck's outline is OpenStreetMap's, without the end that broke off in December 2024. Its height is from the USGS laser scan of 2020. The spacing of the piles, about 4,450 in reality, is estimated, and so are the sea lions.",
});
await put("santa-cruz-wharf-shops", {
  name: "Santa Cruz Wharf shops", building: "w80316681", script: source, spot: [-80, -320], make: shops, replaces: ["w34301259", "w34301278", "w34301282", "w34301290", "w34301322", "w34301734", "w34301526", "w331458998"],
  notes: "Outlines from OpenStreetMap, and heights from the USGS laser scan of 2020. Fronts, colors, awnings and the general words on the signs are estimated.",
});
// People can walk on the whole deck, not only on its road. Near the shore the road is as wide as the deck, and people walk on the sand under it. The map's flat drawing of the wharf on the water goes.
{
  const rows = [];
  for (const [f, u0, u1, ok] of [[A1, 160, 640, (p) => !outer(p)], [A2, -18, 116, () => true]]) for (let v = -56; v <= 56; v += 3) {
    let run = [];
    const end = () => { rows.push(run.filter((_, i) => i % 8 === 0 || i === run.length - 1).map((p) => [...p, deckAt(p)])); run = []; };
    for (let u = u0; u <= u1; u += 2) { const p = f(u, v); if (on(p) && ok(p)) run.push(p); else end(); }
    end();
  }
  pave("wharf", rows);
  const scene = json("scene.json"), flat = project(json("place.json").center), here = flat.to({ lat: HOME[0] - 234 / KY, lon: HOME[1] - 151 / KX });
  scene.piers = (scene.piers ?? []).filter((r) => !inside(here, Array.from({ length: r.length / 2 }, (_, i) => [r[i * 2], r[i * 2 + 1]])));
  writeFileSync(`${folder}scene.json`, JSON.stringify(scene));
}
