// Draws the two ships that Belfast keeps in its old dry docks: SS Nomadic, which carried passengers to the Titanic, and HMS Caroline, a light cruiser of 1914.
//   node site/scripts/art/belfast-ships.mjs places/gb/belfast
// Decks, funnels and masts were measured in the points of Northern Ireland's laser scan of the coast in 2021. Colors: the survey's aerial photo and photos on Wikimedia Commons, named in SOURCES.md in the place's folder.
import { COAST } from "../../../packages/opencities/src/builder/belfast.mjs";
import { groundAt } from "./belfast-ground.mjs";
import { arc, around, bays, box, landmark, mix, side } from "./london-kit.mjs";

const { PI, cos, sin, hypot, atan2, max, min } = Math;
const C = { black: "paint #22252a", white: "paint #eceae2", red: "paint #8a3a30", buff: "paint #c99a52", wood: "paint #8f8578", dark: "paint #4b4038", glass: "glass #38424a", gray: "paint #98a1a6", deck: "paint #b9b2a4", steel: "paint #858e93", roof: "paint #a4aaac", iron: "metal #4c5054", gold: "gold #c9a04a" };
/** A number between the ones listed for spots along the ship, as [meters from the stern, number]. */
const along = (list) => (s) => { const i = list.findIndex(([a]) => a >= s); if (i <= 0) return (i ? list.at(-1) : list[0])[1]; const [a, p] = list[i - 1], [b, q] = list[i]; return mix(p, q, (s - a) / (b - a)); };

/** What both ships share. Heights are meters above the sea. `u` runs from the stern to the bow, and `half` gives half the width at a spot. */
function fit(d, half) {
  const { k } = d, o = {
    /** The outside of the hull between two lines, each a height by spot. `lean` says how wide it is at a height. */
    plate(m, a, b, low, high, lean = () => 1, n = 46) {
      for (let i = 0; i < n; i++) for (const e of [-1, 1]) {
        const [s, t] = [mix(a, b, i / n), mix(a, b, (i + 1) / n)], p = (x, y) => [x, y, -e * half(x) * lean(x, y)];
        d.face(m, [0, 0, -e], p(s, low(s)), p(t, low(t)), p(t, high(t)), p(s, high(s)));
      }
    },
    /** The inside of a rail or a low wall. */
    inside(m, a, b, low, high, n = 46) { for (let i = 0; i < n; i++) for (const e of [-1, 1]) { const [s, t] = [mix(a, b, i / n), mix(a, b, (i + 1) / n)], p = (x, y) => [x, y, -e * (half(x) - 0.08)]; d.face(m, [0, 0, e], p(s, low(s)), p(t, low(t)), p(t, high(t)), p(s, high(s))); } },
    /** A deck from side to side. */
    deck(m, a, b, up, wide = half, n = 40) { for (let i = 0; i < n; i++) { const [s, t] = [mix(a, b, i / n), mix(a, b, (i + 1) / n)]; d.roof(m, [s, -wide(s), up(s)], [t, -wide(t), up(t)], [t, wide(t), up(t)], [s, wide(s), up(s)]); } },
    /** A wall across the ship, seen from the stern (-1) or the bow (1). */
    across(m, s, y0, y1, to, w = half(s)) { d.face(m, [to, 0, 0], [s, y0, -w], [s, y0, w], [s, y1, w], [s, y1, -w]); },
    /** Posts and two rails around the edge. */
    rail(a, b, up, m = C.white, wide = half, tall = 1.05, step = 2) {
      const n = max(1, Math.round((b - a) / step));
      for (const e of [-1, 1]) for (let i = 0; i <= n; i++) { const s = mix(a, b, i / n), v = e * (wide(s) - 0.1); d.bar(m, [s, v, up(s)], [s, v, up(s) + tall], 0.035); if (i < n) { const t = mix(a, b, (i + 1) / n), w = e * (wide(t) - 0.1); for (const h of [tall / 2, tall]) d.bar(m, [s, v, up(s) + h], [t, w, up(t) + h], 0.03); } }
    },
    /** A row of round or square windows on both sides. */
    ports(list, y, w, h, m = C.glass, wide = half) { for (const s of list) for (const e of [-1, 1]) { const v = e * (wide(s) + 0.03); d.face(m, [0, 0, -e], [s - w / 2, y, -v], [s + w / 2, y, -v], [s + w / 2, y + h, -v], [s - w / 2, y + h, -v]); } },
    funnel(s, r, y0, y1, m, cap, rake = 0) { const ring = (y, q) => { const x = s - rake * (y - y0); return Array.from({ length: 20 }, (_, i) => { const a = (i / 20) * 2 * PI; return [x + q * cos(a), y, -q * sin(a)]; }); }, black = cap ? mix(y0, y1, 0.78) : y1 - 0.4; d.s.skin(m, [ring(y0, r), ring(black, r)], { cap: false }); d.s.skin(cap ?? m, [ring(black, r + 0.02), ring(y1, r + 0.02), ring(y1, r - 0.18), ring(y1 - 0.8, r - 0.18)], { cap: false }); d.s.skin(C.black, [ring(y1 - 0.8, r - 0.17), ring(y1 - 0.79, 0.02)]); },
  };
  return o;
}

function nomadic(d) {
  const half = along([[0, 0.7], [0.6, 2], [1.6, 3.3], [3, 4.2], [5, 4.9], [8, 5.3], [14, 5.45], [48, 5.45], [54, 5.3], [58, 4.8], [62, 3.9], [65, 2.7], [67.5, 1.4], [69.3, 0.15]]), o = fit(d, half), { k } = d;
  const main = along([[0, 3], [8, 2.65], [35, 2.4], [59, 2.75], [69.4, 3.5]]), side1 = along([[0, 4], [8, 3.75], [10, 3.95], [35, 3.65], [59, 4.2], [59.2, 3.8], [69.4, 4.55]]), KEEL = -3.75, WATER = -0.5;
  // Below the water the hull narrows toward the keel, most of all at both ends.
  const lean = (s, y) => { if (y >= WATER) return 1; const t = (WATER - y) / (WATER - KEEL), fine = min(1, max(0, (s - 1) / 12), max(0, (69.4 - s) / 14)); return mix(1, mix(0.12, 0.8, fine), t * t); };
  for (const [y0, y1] of [[KEEL, -3.2], [-3.2, -2.2], [-2.2, WATER]]) o.plate(C.red, 0.2, 69.3, () => y0, () => y1, lean);
  o.deck(C.red, 0.2, 69.3, () => KEEL, (s) => half(s) * lean(s, KEEL)); d.box(C.dark, 3, 66, -0.5, 0.5, -4.6, KEEL);
  const line = (s) => main(s) - 0.35; o.plate(C.black, 0, 69.35, () => WATER, line); o.plate(C.gold, 0, 69.35, line, (s) => line(s) + 0.1, () => 1.004); o.plate(C.white, 0, 69.35, (s) => line(s) + 0.1, side1); o.inside(C.white, 0, 69.3, main, side1);
  o.across(C.black, 0, WATER, 4, -1); o.ports(bays(6, 62, 26), 0.6, 0.42, 0.42); o.ports(bays(11, 58, 24), 2.65, 0.85, 0.72);
  o.deck(C.wood, 0, 10, main); o.deck(C.wood, 10, 59, (s) => side1(s) + 0.02); o.deck(C.dark, 59, 69.3, main); o.across(C.white, 10, 2.6, 3.97, -1); o.across(C.white, 59, 2.7, 4.2, 1);
  o.rail(0.4, 10, (s) => side1(s), C.white); o.rail(10, 18, side1); o.rail(50, 59, side1); o.rail(59.4, 68.6, side1, C.white, half, 0.5);
  // The open deck under the upper one, with its long cabin.
  const cabin = () => 3.7, up = () => 6.1; for (const e of [-1, 1]) { d.face(C.white, [0, 0, -e], [20, 3.6, -e * 3.7], [48, 3.6, -e * 3.7], [48, 6, -e * 3.7], [20, 6, -e * 3.7]); } o.ports(bays(20.5, 47.5, 20), 4.6, 0.8, 0.8, C.glass, cabin); o.across(C.white, 20, 3.6, 6, -1, 3.7); o.across(C.white, 48, 3.6, 6, 1, 3.7);
  const top = () => 5.35; o.deck(C.wood, 18.2, 50, () => 6.18, top, 6); for (const e of [-1, 1]) { d.box(C.white, 18.2, 50, e > 0 ? 5.2 : -5.4, e > 0 ? 5.4 : -5.2, 5.95, 6.2); for (const s of bays(18.2, 50, 22)) d.bar(C.white, [s, e * 5.28, side1(s)], [s, e * 5.28, 6], 0.05); } o.rail(18.3, 49.9, () => 6.18, C.white, top); for (const s of [18.3, 49.9]) for (const h of [6.7, 7.2]) d.bar(C.white, [s, -5.25, h], [s, 5.25, h], 0.03);
  // On top: the casing under the funnel, skylights, the wheel and the vents.
  d.box(C.buff, 29.5, 37.5, -1.5, 1.5, 6.1, 6.9); o.funnel(33.8, 1.25, 6.9, 12.9, C.buff, C.black, 0.05); for (const s of [24.4, 42.6]) { d.box("paint #8a5232", s - 1.7, s + 1.7, -1.3, 1.3, 6.1, 7); d.box(C.glass, s - 1.4, s + 1.4, -1, 1, 7, 7.05); }
  for (const [s, v] of [[27, 2.6], [27, -2.6], [39.6, 2.6], [39.6, -2.6], [45.6, 3], [45.6, -3]]) { d.bar(C.white, [s, v, 6.1], [s, v, 8.4], 0.2); d.ball(s + 0.15, v, 8.2, 0.36, C.white); }
  d.box("paint #8a5232", 4, 8.5, -0.8, 0.8, 2.6, 3.5); d.box(C.white, 60.5, 62, -1.6, -0.2, 2.8, 3.5); d.box(C.white, 60.5, 62, 0.2, 1.6, 2.8, 3.5); d.box(C.iron, 64, 65.6, -0.7, 0.7, 3.1, 4.1); d.bar(C.white, [0.3, 0, 3.6], [-1.6, 0, 7.4], 0.06);
}

function caroline(d) {
  const half = along([[0, 0.15], [1.5, 1.1], [4, 2.1], [8, 3.1], [14, 4.2], [20, 4.95], [28, 5.55], [40, 6], [56, 6.3], [76, 6.2], [90, 5.75], [104, 5.35], [112, 4.85], [120, 4.1], [127, 3.05], [131.5, 2], [134, 1], [135.4, 0.12]]), o = fit(d, half), { k } = d;
  const low = () => 3.25, fore = along([[92, 5.6], [105, 5.75], [120, 6.05], [135.4, 6.45]]), G = C.gray, S = C.steel, flare = (s, y) => mix(mix(0.94, 0.68, min(1, max(0, (s - 85) / 42))), 1, min(1, max(0, y / mix(3, 6, min(1, max(0, (s - 85) / 42))))) ** 0.7), KEEL = -2.6;
  // The hull: a dark line at the water, and pale gray above it.
  o.plate(C.black, 0, 135.4, () => KEEL, () => 0.45, flare, 60); for (const [a, b] of [[0.45, 1.8], [1.8, 3.25]]) o.plate(G, 0, 135.4, () => a, () => b, flare, 60); for (const [p, q] of [[0, 0.5], [0.5, 1]]) o.plate(G, 92, 135.4, (s) => mix(3.25, fore(s), p), (s) => mix(3.25, fore(s), q), flare, 30);
  o.ports(bays(20, 92, 30), 2.2, 0.3, 0.3); o.ports(bays(94, 128, 15), 4.1, 0.3, 0.3); o.deck(C.deck, 0, 93, low); o.deck(C.deck, 92, 135.3, fore); o.across(G, 92, 3.25, 5.6, -1);
  o.rail(0.5, 41, low, S, half, 1, 2.4); o.rail(67, 92, low, S, half, 1, 2.4); o.rail(103, 134.8, fore, S, half, 1, 2.4);
  /** A gun behind its shield, which points `to` the bow (1) or the stern (-1). */
  const gun = (s, y, to, long = 5.2) => { k.turned(S, s, 0, [[1.25, y], [1.1, y + 0.5]], 14); d.prism(G, G, to > 0 ? [[s - 1.3, -1.2], [s + 1, -0.7], [s + 1, 0.7], [s - 1.3, 1.2]] : [[s - 1, -0.7], [s + 1.3, -1.2], [s + 1.3, 1.2], [s - 1, 0.7]], y + 0.5, y + 2); d.limb(S, [s + to * 0.6, 0, y + 1.35], [s + to * long, 0, y + 1.75], 0.17, 0.1); };
  gun(110, 5.85, 1); gun(12.6, 3.25, -1); gun(35, 5.5, -1, 4); for (const v of [-1, 1]) for (const s of [72, 82]) { d.limb(S, [s, v * 5, 3.3], [s, v * 5, 4.3], 0.35); d.limb(S, [s, v * 5, 4.4], [s + 3, v * 5.4, 4.7], 0.1, 0.07); }
  // The raised deck toward the stern, and the drill hall that was built over the middle after 1924.
  d.prism(G, C.deck, [[19, -2], [22, -3.6], [41, -4.6], [41, 4.6], [22, 3.6], [19, 2]], 3.25, 5.5); o.rail(22, 40.5, () => 5.5, S, along([[22, 3.6], [41, 4.6]]), 1, 2.4); d.box(G, 27, 29.5, -1.1, 1.1, 5.5, 6.9);
  { const plan = [[41.2, -4.6], [44.8, -6.35], [63.6, -6.35], [67, -4.2], [67, 4.2], [63.6, 6.35], [44.8, 6.35], [41.2, 4.6]]; for (const f of around(plan)) { k.pane(G, f, 0, f.long, 3.25, 7.2, 0); if (f.long > 10) for (const u of bays(1, f.long - 1, 8)) k.pane(C.glass, f, u - 0.7, u + 0.7, 5.2, 6.4, 0.03); } plan.forEach((p, i) => { const q = plan[(i + 1) % 8], a = [p[0], 0, 9.4], b = [q[0], 0, 9.4]; d.roof(C.roof, [...p, 7.2], [...q, 7.2], b, a); }); for (const [s, to] of [[41.2, -1], [67, 1]]) d.face(G, [to, 0, 0], [s, 7.2, -4.6], [s, 7.2, 4.6], [s, 9.38, 0]); }
  // Three funnels over the long casing.
  d.prism(G, C.steel, box(67, 92.5, -3.9, 3.9), 3.25, 5.5); d.prism(G, S, box(68, 91.5, -2, 2), 5.5, 6.4); for (const [s, r] of [[69.4, 1.3], [79.2, 1.85], [89, 1.3]]) o.funnel(s, r, 6.3, 12.45, G, null, 0.02);
  for (const s of [74, 84.5]) for (const v of [-1, 1]) { d.limb(G, [s, v * 2.9, 5.5], [s, v * 2.9, 7.6], 0.28); d.ball(s + 0.2, v * 2.9, 7.3, 0.5, G); }
  // The bridge, one floor above another, and the mast on three legs with its round lookout.
  d.prism(G, C.deck, [[93.5, -3.4], [100.5, -3.4], [102.6, -1.6], [102.6, 1.6], [100.5, 3.4], [93.5, 3.4]], 5.6, 8.45); d.prism(G, C.deck, [[95.8, -2.6], [100.4, -2.6], [101.9, -1.2], [101.9, 1.2], [100.4, 2.6], [95.8, 2.6]], 8.45, 10.65); d.prism(G, C.steel, box(97, 100.6, -1.9, 1.9), 10.65, 11.7);
  for (const f of around([[95.8, -2.6], [100.4, -2.6], [101.9, -1.2], [101.9, 1.2], [100.4, 2.6], [95.8, 2.6]])) k.pane(C.glass, f, 0.2, f.long - 0.2, 9.5, 10.2, 0.03); for (const v of [-1, 1]) { d.box(G, 98.6, 100.2, v > 0 ? 3.3 : -5.2, v > 0 ? 5.2 : -3.3, 8.3, 8.5); d.box(G, 98.6, 100.2, v * 5.1 - 0.1, v * 5.1 + 0.1, 8.5, 9.5); }
  for (const [s, v] of [[95.2, 0], [93, 2.4], [93, -2.4]]) d.limb(G, [s, v, 5.6], [94.6, v * 0.12, 20.2], 0.28, 0.2); k.turned(G, 94.6, 0, [[0.5, 19], [1.8, 19.3], [1.9, 20.5], [1.75, 20.5], [1.7, 19.6]], 18); k.turned(C.deck, 94.6, 0, [[1.72, 19.6], [0.02, 19.61]], 18); d.limb(G, [94.5, 0, 20], [94.5, 0, 26.5], 0.13, 0.05); d.bar(G, [94.5, -3, 22.6], [94.5, 3, 22.6], 0.05); d.limb(G, [38.8, 0, 5.5], [38.5, 0, 16.8], 0.16, 0.06);
  d.box(S, 116.5, 118.3, -0.9, 0.9, 6, 6.9); d.box(C.iron, 121, 122.4, -1.2, 1.2, 6, 6.8); d.bar(S, [134.6, 0, 6.4], [135, 0, 9.4], 0.05);
}

/** A ship whose middle is the model's own spot. `turn` is its bearing on the plan, counterclockwise from the east. */
async function ship(draw, long, [x0, y0], [x1, y1], from, rest) {
  const kx = 111320 * cos((from[0] * PI) / 180), at = [from[0] + (y0 + y1) / 2 / 111320, from[1] + (x0 + x1) / 2 / kx].map((v) => Math.round(v * 1e6) / 1e6), turn = (atan2(y1 - y0, x1 - x0) * 180) / PI;
  await landmark((d) => { draw(d); d.s.sets.forEach((list) => { for (let i = 0; i < list.length; i += 3) list[i] -= long / 2; }); }, { zero: groundAt(at, -5), turn, at, source: COAST.url, credit: COAST.name, ...rest });
}
const only = process.argv.find((a) => a.startsWith("--only="))?.slice(7);
if (!only || only === "nomadic") await ship(nomadic, 69.6, [-24.5, -29.5], [21, 23.2], [54.6064, -5.91112], { building: "w264217278", id: "ss-nomadic", name: "SS Nomadic", notes: "The outline, decks and funnel were measured in the 2021 NI 3D Coastal Survey. The hull below the deck, the windows and the fittings are estimated from photos." });
if (!only || only === "caroline") await ship(caroline, 135.4, [-6.4, -66], [25.6, 65.6], [54.6139, -5.90275], { building: "w158101610", id: "hms-caroline", name: "HMS Caroline", notes: "The outline, decks, funnels, bridge and mast were measured in the 2021 NI 3D Coastal Survey. The guns, the windows and the hull near the water are estimated." });
