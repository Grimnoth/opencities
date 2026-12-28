// Port Saint-Sauveur in Toulouse, and the boats moored along the Canal du Midi south of it.
//   BY=your-github-username node site/scripts/art/toulouse-canal.mjs FOLDER
// Saves two .glb files in FOLDER and puts them on the map. Run it again after "npm run new", once the ground is final.
// Each boat lies where IGN's aerial photo (BD ORTHO, Licence Ouverte 2.0) shows one, with its length, width and roof color from there. Its shape is typical of its kind: a péniche, a barge, or one of three pleasure boats.
import fs from "node:fs";
import { groundFrom } from "../../../packages/opencities/src/builder/bridges.mjs";
import { addLandmark } from "../../../packages/opencities/src/builder/landmark.mjs";
import { scanned } from "./scanned.mjs";
import { glb, shape } from "./tools.mjs";

const folder = process.argv[2], BY = process.env.BY; if (!folder || !BY) { console.error("Name a folder for the models, and set BY to your GitHub username"); process.exit(1); }
const PLACE = new URL("../../../places/fr/toulouse", import.meta.url).pathname, json = (f) => JSON.parse(fs.readFileSync(`${PLACE}/${f}.json`, "utf8"));
const { PI, cos, hypot, max, min, round } = Math, K = 111320, { center } = json("place"), { hills } = json("scene"), ground = groundFrom(hills);
const sea = ([la, lo]) => ground([(lo - center[1]) * K * cos((center[0] * PI) / 180) * 2, (la - center[0]) * K * 2]) + hills.low;

// Stern, bow, width in meters, kind (c: cruiser, p: péniche, b: flat barge, h: floating cabin) and the color of its roof.
const BOATS = [
  [[43.597491,1.456137],[43.597352,1.45614],4.3,"c","#dbe6e5"],
  [[43.597349,1.456144],[43.597071,1.456151],4.8,"p","#cfe0dd"],
  [[43.597062,1.456204],[43.597215,1.4562],3.5,"c","#c0d2d8"],
  [[43.597065,1.456256],[43.597214,1.456252],4.5,"c","#f2f7f6"],
  [[43.595953,1.456039],[43.596041,1.456036],3.5,"c","#bfc1be"],
  [[43.59588,1.456158],[43.596002,1.456155],4.5,"c","#eceee9"],
  [[43.595929,1.455937],[43.595814,1.45594],3.3,"c","#8c8c8d"],
  [[43.59593,1.455987],[43.59586,1.455989],2.3,"c","#bec2c5"],
  [[43.595933,1.456052],[43.595847,1.456054],3.5,"c","#f5f7fb"],
  [[43.595634,1.455945],[43.595749,1.455942],3.8,"c","#f0f3f5"],
  [[43.595632,1.456097],[43.595722,1.456094],3.8,"c","#e4e6e8"],
  [[43.59571,1.45616],[43.595536,1.456164],4.5,"c","#b0b5b1"],
  [[43.595614,1.456076],[43.595499,1.456079],4.3,"c","#eef1f0"],
  [[43.595205,1.456127],[43.595412,1.456121],5,"c","#f7f7f0"],
  [[43.595271,1.455995],[43.595147,1.455998],4,"c","#8f9799"],
  [[43.595276,1.456057],[43.595182,1.456059],3,"c","#eff2f5"],
  [[43.595033,1.456079],[43.595126,1.456076],4,"c","#e0e4df"],
  [[43.594907,1.456036],[43.594974,1.456034],2.5,"c","#a7a8aa"],
  [[43.594801,1.456221],[43.594929,1.456199],5,"c","#eaeeed"],
  [[43.594751,1.45617],[43.594841,1.45618],3.8,"c","#696e71"],
  [[43.59449,1.456282],[43.594665,1.456132],5,"p","#f9f9fb"],
  [[43.594314,1.456429],[43.594449,1.456268],5,"b","#b5bdb9"],
  [[43.595603,1.456441],[43.595756,1.456437],4.8,"p","#f9faf8"],
  [[43.595403,1.45644],[43.595502,1.456438],5,"h","#dde0e0"],
  [[43.594996,1.456485],[43.59534,1.456458],5,"p","#d0d9d2"],
  [[43.594784,1.456553],[43.594947,1.456511],4.8,"c","#f4f7ef"],
  [[43.593972,1.457048],[43.59402,1.45697],3,"c","#ebf1eb"],
  [[43.593759,1.457246],[43.593954,1.457064],3.5,"p","#53615b"],
  [[43.593625,1.457367],[43.593732,1.457272],3,"c","#72796d"],
  [[43.593156,1.457807],[43.593414,1.457571],5,"b","#676c70"],
  [[43.592762,1.458245],[43.593032,1.457947],6,"p","#7a837d"],
  [[43.592518,1.458511],[43.592638,1.458384],4,"c","#e2e4d7"],
  [[43.592194,1.458817],[43.592474,1.458556],4.5,"p","#b7bbac"],
  [[43.591915,1.459091],[43.592101,1.458925],3.5,"c","#62685e"],
  [[43.590523,1.459946],[43.590635,1.459887],4,"c","#8a8188"],
  [[43.589124,1.459055],[43.589329,1.459204],6,"p","#8192c5"],
  [[43.589007,1.459349],[43.589356,1.459525],6.5,"b","#43424b"],
  [[43.588643,1.45908],[43.588875,1.459222],6.5,"p","#807374"],
  [[43.588593,1.46027],[43.588727,1.460217],4,"c","#f4f6f5"],
];
// The port's floating walkways, from the quay outward.
const WALKS = [[[43.595944, 1.455912], [43.595948, 1.456144]], [[43.595623, 1.455921], [43.595626, 1.456153]], [[43.595283, 1.455945], [43.595286, 1.4561]], [[43.595023, 1.455999], [43.595025, 1.456147]], [[43.594839, 1.456019], [43.594864, 1.456207]]];
const HULLS = ["metal #28383a", "metal #2d4a3c", "metal #29405a", "metal #5a2e2b", "metal #33302d"], GLASS = "glass #46525c", WHITE = "metal #e6e4dc", DECK = "wood #9a8264", PLANK = "wood #8d8272", IRON = "metal #4a4f50";

function draw(boats, walks, at) {
  const s = shape(), KX = K * cos((at[0] * PI) / 180), flat = ([a, b]) => [(b - at[1]) * KX, (a - at[0]) * K], base = sea(at);
  /** A frame along a line: `u` meters from its start, `v` meters to its left, `y` above the water. */
  const frame = (a, b) => { const [p, q] = [flat(a), flat(b)], long = hypot(q[0] - p[0], q[1] - p[1]), t = [(q[0] - p[0]) / long, (q[1] - p[1]) / long], water = min(sea(a), sea(b)) - base; return { long, P: (u, v, y) => [p[0] + t[0] * u - t[1] * v, y + water, -(p[1] + t[1] * u + t[0] * v)] }; };
  const ring = (P, plan, y) => plan.map(([u, v]) => P(u, v, y)), rect = (u0, u1, w) => [[u0, -w], [u1, -w], [u1, w], [u0, w]];
  const block = (P, m, u0, u1, w, y0, y1) => s.skin(m, [y0, y1].map((y) => ring(P, rect(u0, u1, w), y)));
  /** A hull from cross-sections: `half` and `deck` give half its width and its height at each part of its length, from stern (0) to bow (1). A low rim stands around the deck. */
  const hull = (P, L, { half, deck, side, band, floor, rim = 0.28, n = 26 }) => {
    const at = Array.from({ length: n + 1 }, (_, k) => k / n), low = (q) => half(q) * 0.84, U = (q, k) => (q > 0.9 ? L * (q - (q - 0.9) * 0.35 * (1 - k)) : L * q);
    for (let k = 0; k < n; k++) { const [a, b] = [at[k], at[k + 1]]; for (const e of [-1, 1]) {
      const face = (m, y0, y1, w0, w1) => { const v = [P(U(a, y0(a) > 0.2 ? 1 : 0), e * w0(a), y0(a)), P(U(b, y0(b) > 0.2 ? 1 : 0), e * w0(b), y0(b)), P(L * b, e * w1(b), y1(b)), P(L * a, e * w1(a), y1(a))]; s.quad(m, ...(e < 0 ? v : v.reverse())); };
      face(side, () => -0.35, (q) => deck(q) - 0.12, low, half); face(band, (q) => deck(q) - 0.12, (q) => deck(q) + rim, half, half);
      const inn = (q) => max(half(q) - 0.14, 0.01), v = [P(L * a, e * inn(a), deck(a)), P(L * b, e * inn(b), deck(b)), P(L * b, e * inn(b), deck(b) + rim), P(L * a, e * inn(a), deck(a) + rim)]; s.quad(band, ...(e < 0 ? v.reverse() : v));
      const c = [P(L * a, e * half(a), deck(a) + rim), P(L * b, e * half(b), deck(b) + rim), P(L * b, e * inn(b), deck(b) + rim), P(L * a, e * inn(a), deck(a) + rim)]; s.quad(band, ...(e < 0 ? c : c.reverse())); }
      s.quad(floor, P(L * a, -half(a) + 0.1, deck(a)), P(L * b, -max(half(b) - 0.1, 0), deck(b)), P(L * b, max(half(b) - 0.1, 0), deck(b)), P(L * a, half(a) - 0.1, deck(a))); }
    const w = half(0), y = deck(0) + rim; s.quad(side, P(0, w * 0.84, -0.35), P(0, -w * 0.84, -0.35), P(0, -w, y), P(0, w, y));
  };
  /** A cabin whose front and back lean by `front` and `back` meters and whose sides lean in, with a line of windows and a thin roof. */
  const house = (P, m, roof, u0, u1, w, y0, y1, { front = 0, back = 0, lean = 0.1, panes = 4, lo = 0.42, hi = 0.86, over = 0.12, bow = 0.12, screen = true } = {}) => {
    const v = (u, e, y) => { const k = (y - y0) / (y1 - y0), a = u0 + back * k, b = u1 - front * k; return [a + (b - a) * u, e * (w - lean * k), y]; }, Q = (mat, list) => s.quad(mat, ...list.map((q) => P(...q)));
    for (const e of [-1, 1]) { const f = [v(0, e, y0), v(1, e, y0), v(1, e, y1), v(0, e, y1)]; Q(m, e < 0 ? f : f.reverse()); const [a, b] = [lo, hi].map((k) => y0 + (y1 - y0) * k); for (let i = 0; i < panes; i++) { const p = (i + 0.12) / panes, q = (i + 0.88) / panes, g = [v(p, e, a), v(q, e, a), v(q, e, b), v(p, e, b)].map(([x, z, h]) => [x, z + e * 0.025, h]); Q(GLASS, e < 0 ? g : g.reverse()); } }
    for (const [u, e] of [[1, 1], [0, -1]]) { const f = [v(u, -e, y0), v(u, e, y0), v(u, e, y1), v(u, -e, y1)]; Q(m, f); if (screen) { const [a, b] = [lo, hi].map((k) => y0 + (y1 - y0) * k); for (const [p, q] of [[-0.86, -0.06], [0.06, 0.86]]) Q(GLASS, [v(u, p * e, a), v(u, q * e, a), v(u, q * e, b), v(u, p * e, b)].map(([x, z, h]) => [x + e * 0.03, z, h])); } }
    // The roof rises a little toward its middle.
    const r = [[-1, 0], [-0.5, bow * 0.8], [0, bow], [0.5, bow * 0.8], [1, 0]], [a, b] = [u0 + back - over, u1 - front + over], W = w - lean + over; for (let i = 0; i < 4; i++) { const [p, h] = r[i], [q, g] = r[i + 1]; Q(roof, [[a, p * W, y1 + h + 0.07], [b, p * W, y1 + h + 0.07], [b, q * W, y1 + g + 0.07], [a, q * W, y1 + g + 0.07]]); }
    for (const e of [-1, 1]) { const f = [[a, e * W, y1 - 0.02], [b, e * W, y1 - 0.02], [b, e * W, y1 + 0.07], [a, e * W, y1 + 0.07]]; Q(roof, e < 0 ? f : f.reverse()); } Q(roof, [[b, -W, y1 - 0.02], [b, W, y1 - 0.02], [b, W, y1 + 0.07], [b, -W, y1 + 0.07]]); Q(roof, [[a, W, y1 - 0.02], [a, -W, y1 - 0.02], [a, -W, y1 + 0.07], [a, W, y1 + 0.07]]);
  };
  /** A thin rail on posts through a list of [u, v, y] spots. */
  const rail = (P, spots, high = 0.75) => { spots.forEach((q, i) => { const up = [q[0], q[1], q[2] + high]; s.bar(IRON, P(...q), P(...up), 0.045); const n = spots[i + 1]; if (n) for (const k of [1, 0.5]) s.bar(IRON, P(q[0], q[1], q[2] + high * k), P(n[0], n[1], n[2] + high * k), 0.04); }); };
  boats.forEach(([stern, bow, wide, kind, tint], i) => {
    const { long: L, P } = frame(stern, bow), pick = (l) => l[i % l.length], roof = `metal ${tint}`, slim = min(wide / 2, L * (kind === "c" ? 0.165 : 0.13)), clip = (v) => max(0, min(1, v));
    if (kind === "h") { block(P, PLANK, 0, L, wide / 2, -0.3, 0.45); house(P, "wood #b9a88c", roof, L * 0.14, L * 0.86, wide * 0.4, 0.45, 2.9, { lean: 0, over: 0.45, panes: 3, lo: 0.3 }); rail(P, [[0.2, -wide * 0.46, 0.45], [L / 2, -wide * 0.46, 0.45], [L - 0.2, -wide * 0.46, 0.45]], 0.9); return; }
    if (kind !== "c") {
      // Péniche: straight sides, a full round bow that rises, and a round stern.
      const half = (q) => slim * (q > 0.88 ? max(0.02, Math.sqrt(1 - clip((q - 0.88) / 0.12) ** 2.4)) : q < 0.06 ? 0.72 + 0.28 * Math.sqrt(1 - (1 - q / 0.06) ** 2) : 1), deck = (q) => 0.95 + 0.55 * clip((q - 0.78) / 0.22) ** 2 + 0.3 * clip((0.1 - q) / 0.1) ** 2;
      hull(P, L, { half, deck, side: pick(HULLS), band: pick(["metal #d9d4c4", "metal #a8443a", "metal #d9d4c4", "metal #3f6f8a", "metal #c9a24a"]), floor: "metal #7c7a72", n: 34 });
      if (kind === "b") { block(P, IRON, L * 0.14, L * 0.8, slim * 0.74, 0.95, 1.45); for (let u = 0.2; u < 0.78; u += 0.1) block(P, "metal #5a6062", L * u, L * u + 0.25, slim * 0.76, 1.45, 1.52); return; }
      const cabins = L > 30 ? [[0.2, 0.52], [0.545, 0.82]] : [[0.21, 0.81]]; for (const [a, b] of cabins) house(P, pick(["metal #e6e1d2", "metal #dcd6c6", "wood #8a6a4a"]), roof, L * a, L * b, slim * 0.76, 0.95, 2.1, { panes: round((L * (b - a)) / 2), lean: 0.12, front: 0.35, back: 0.15, lo: 0.36, hi: 0.74, bow: 0.22 });
      house(P, pick(["wood #7d4f34", "metal #e6e1d2", "wood #6b4a36"]), WHITE, L * 0.09, L * 0.09 + min(3.1, L * 0.11), slim * 0.62, 1, 3.05, { panes: 2, front: 0.25, lo: 0.5, hi: 0.9, over: 0.28 });
      const c = P(L * 0.065, slim * 0.4, 1.2); s.bar(IRON, c, [c[0], c[1] + 1.5, c[2]], 0.2);
      for (const e of [-1, 1]) for (const [q, m] of [[0.27, "leaf #5f7d43"], [0.44, "leaf #6f8a4a"], [0.63, "leaf #5f7d43"]]) { const u = L * q, y = 2.3; block((a, b, h) => P(a, b + e * slim * 0.42, h), "stone #a4694a", u, u + 0.9, 0.2, y - 0.1, y + 0.25); block((a, b, h) => P(a, b + e * slim * 0.42, h), m, u + 0.05, u + 0.85, 0.24, y + 0.25, y + 0.62); }
      rail(P, [0.8, 0.86, 0.91, 0.95].map((q) => [L * q, -half(q) + 0.1, deck(q) + 0.28]), 0.6); rail(P, [0.8, 0.86, 0.91, 0.95].map((q) => [L * q, half(q) - 0.1, deck(q) + 0.28]), 0.6); s.bar(IRON, P(L * 0.93, 0, 1.3), P(L * 0.93, 0, 3.9), 0.08); return;
    }
    // Pleasure boats: a flat stern, a curved bow, and one of three shapes above it.
    const half = (q) => slim * (q > 0.5 ? max(0.015, 1 - clip((q - 0.5) / 0.5) ** 2.6) : 0.9 + 0.1 * (q / 0.5)), deck = (q) => (L > 10 ? 0.85 : 0.6) + 0.45 * clip((q - 0.35) / 0.65) ** 1.8, y = deck(0.3), type = L < 8.6 ? 2 : i % 3 === 0 ? 1 : 0;
    hull(P, L, { half, deck, side: pick([WHITE, WHITE, "metal #2b3f56", WHITE, "metal #d8d2c2"]), band: pick(["metal #31506e", WHITE, WHITE, "metal #7a3a34", "metal #3f5a4c"]), floor: DECK, rim: 0.16 });
    if (type === 0) {
      // Cabin cruiser: a long low cabin, and a steering cabin over it with a sloped front.
      house(P, WHITE, WHITE, L * 0.3, L * 0.78, slim * 0.72, y, y + 0.85, { front: 1.3, back: 0, lean: 0.14, panes: 4, lo: 0.36, hi: 0.76, screen: false }); house(P, WHITE, roof, L * 0.28, L * 0.56, slim * 0.68, y + 0.8, y + 1.9, { front: 0.75, back: 0.1, lean: 0.16, panes: 2, lo: 0.24, hi: 0.84 });
    } else if (type === 1) {
      // Hire boat: one cabin almost from end to end, with a sun deck on the roof.
      house(P, WHITE, roof, L * 0.12, L * 0.76, slim * 0.78, y, y + 1.6, { front: 0.8, back: 0.1, lean: 0.12, panes: 5, lo: 0.46, hi: 0.82, bow: 0.05 }); const w = slim * 0.62, h = y + 1.7; for (const e of [-1, 1]) rail(P, [0.16, 0.28, 0.4, 0.52].map((q) => [L * q, e * w, h]), 0.7); block(P, pick(["cloth #35557a", "cloth #c9c2b0"]), L * 0.2, L * 0.38, w * 0.9, h + 1.55, h + 1.62); for (const u of [0.21, 0.37]) for (const e of [-1, 1]) s.bar(IRON, P(L * u, e * w * 0.85, h), P(L * u, e * w * 0.85, h + 1.55), 0.05);
    } else {
      // Small motorboat: a low cabin in front, an open seat, and a cloth cover.
      house(P, WHITE, WHITE, L * 0.48, L * 0.82, slim * 0.62, y, y + 0.6, { front: 0.9, lean: 0.14, panes: 2, screen: false }); s.quad(GLASS, P(L * 0.5, -slim * 0.6, y + 0.55), P(L * 0.5, slim * 0.6, y + 0.55), P(L * 0.45, slim * 0.52, y + 1.1), P(L * 0.45, -slim * 0.52, y + 1.1)); block(P, pick(["cloth #2f4d70", "cloth #8c3b34", "cloth #4c6254"]), L * 0.14, L * 0.46, slim * 0.66, y + 1.25, y + 1.32); for (const u of [0.15, 0.45]) for (const e of [-1, 1]) s.bar(IRON, P(L * u, e * slim * 0.6, y), P(L * u, e * slim * 0.6, y + 1.25), 0.05); block(P, "cloth #cfc6b2", L * 0.1, L * 0.18, slim * 0.6, y, y + 0.45); block(P, IRON, -0.35, 0, 0.2, 0.2, 1.05);
    }
    if (type !== 2) for (const e of [-1, 1]) rail(P, [0.62, 0.74, 0.86, 0.97].map((q) => [L * q, e * max(half(q) - 0.08, 0.03), deck(q) + 0.16]), 0.55);
  });
  for (const [a, b] of walks) { const { long, P } = frame(a, b); block(P, PLANK, 0, long, 0.75, -0.2, 0.42); for (let u = 2; u < long; u += 5) for (const e of [-1, 1]) s.bar(IRON, P(u, e * 0.7, 0), P(u, e * 0.7, 1.5), 0.14); }
  return s;
}
const north = BOATS.filter(([a]) => a[0] > 43.5943), south = BOATS.filter(([a]) => a[0] <= 43.5943);
for (const o of [
  { id: "port-saint-sauveur", name: "Port Saint-Sauveur", building: "w199860701", at: [43.5957, 1.4563], boats: north, walks: WALKS },
  { id: "peniches-du-canal-du-midi", name: "Boats on the Canal du Midi", building: "w199860702", at: [43.5914, 1.4586], boats: south, walks: [] },
]) {
  const { boats, walks, ...rest } = o, file = `${folder}/${o.id}.glb`; fs.writeFileSync(file, glb(draw(boats, walks, o.at)));
  await addLandmark(PLACE, file, { ...rest, by: BY, credit: "IGN, BD ORTHO", source: "https://www.data.gouv.fr/datasets/bd-ortho-r", license: "CC-BY-4.0", open: true, notes: "Drawn in code by site/scripts/art/toulouse-canal.mjs. Every boat and floating walkway lies where IGN's aerial photo shows one, with its length, width and roof color from there. Their shapes are typical of a péniche, a barge or a pleasure boat, not of each real boat, and their heights are estimated." }, console.log);
}

// The lock Écluse Bayard in front of the station, and the round terrace that covers the canal just north of it. Both are traced on the BD ORTHO photo, and the gates stand where OpenStreetMap (ODbL) has them.
{
  const at = [43.61112, 1.45264], KX = K * cos((at[0] * PI) / 180), s = shape(), base = sea(at), scan = await scanned([43.6100, 1.4515, 43.6122, 1.4550]), mid = scan.local(43.6112, 1.4535), P = ([la, lo], y) => [(lo - at[1]) * KX, y, -(la - at[0]) * K], photo = ([x, y]) => scan.earth([mid[0] + (x - 525) / 7, mid[1] + (455 - y) / 7]);
  const deck = [[28, 335], [31, 312], [44, 293], [66, 280], [95, 276], [124, 280], [146, 293], [160, 312], [168, 335], [238, 562], [108, 602]].map(photo).reverse(), top = max(...deck.map((p) => sea(p) - base)) + 0.15, m = deck.reduce((q, p) => [q[0] + p[0] / deck.length, q[1] + p[1] / deck.length], [0, 0]);
  deck.forEach((p, i) => { const q = deck[(i + 1) % deck.length], e = (v, k) => [v[0] + (m[0] - v[0]) * k, v[1] + (m[1] - v[1]) * k]; s.quad("stone #cfc9bb", P(p, -3), P(q, -3), P(q, top + 0.12), P(p, top + 0.12)); s.quad("stone #d8d2c4", P(p, top + 0.12), P(q, top + 0.12), P(e(q, 0.03), top + 0.12), P(e(p, 0.03), top + 0.12)); for (let j = 0; j < 8; j++) { const a = 0.03 + (0.97 * j) / 8, b = 0.03 + (0.97 * (j + 1)) / 8; s.quad(j % 2 ? "wood #93877c" : "wood #8a7e74", P(e(p, a), top + 0.1), P(e(q, a), top + 0.1), P(e(q, b), top + 0.1), P(e(p, b), top + 0.1)); } });
  // The long bench on the terrace.
  { const [a, b] = [[142, 560], [186, 502]].map(photo), d = [b[0] - a[0], b[1] - a[1]], l = hypot(d[1] * KX, d[0] * K), n = [(d[1] * KX) / l, (-d[0] * K) / l].map((v) => v * 0.45), off = (p, k) => [p[0] + (n[0] * k) / K, p[1] + (n[1] * k) / KX], c = [off(a, 1), off(b, 1), off(b, -1), off(a, -1)]; s.quad("stone #ece9e0", ...c.map((p) => P(p, top + 0.6))); s.quad("stone #ece9e0", ...[...c].reverse().map((p) => P(p, top + 0.6))); c.forEach((p, i) => { const q = c[(i + 1) % 4]; s.quad("stone #dedacd", P(p, top), P(q, top), P(q, top + 0.6), P(p, top + 0.6)); s.quad("stone #dedacd", P(q, top), P(p, top), P(p, top + 0.6), P(q, top + 0.6)); }); }
  // The lock: a stone edge on both sides, and two pairs of gates.
  const west = [[43.61095, 1.45286], [43.61057, 1.453045]], east = [[43.61096, 1.452965], [43.61059, 1.453140]];
  for (const [side, e] of [[west, -1], [east, 1]]) { const d = [side[1][0] - side[0][0], side[1][1] - side[0][1]], l = hypot(d[1] * KX, d[0] * K), n = [((d[1] * KX) / l) * e, ((-d[0] * K) / l) * e], out = (p, k) => [p[0] + (-n[0] * k) / K, p[1] + (-n[1] * k) / KX], h = max(...side.map((p) => sea(out(p, 5)) - base)) + 0.12, [a, b] = side; for (const q of [[a, b], [b, a]]) { s.quad("stone #b9b2a2", P(q[0], -3), P(q[1], -3), P(q[1], h), P(q[0], h)); } const f = [a, b, out(b, 3.2), out(a, 3.2)]; for (const q of [f, [...f].reverse()]) s.quad("stone #d3ccbb", ...q.map((p) => P(p, h))); const w = [f[2], f[3]]; for (const q of [w, [...w].reverse()]) s.quad("stone #c2bbab", P(q[0], -2), P(q[1], -2), P(q[1], h), P(q[0], h)); }
  for (const [a, b] of [[[43.6105679, 1.453055], [43.6105859, 1.4531364]], [[43.610967, 1.4528609], [43.6109838, 1.4529492]]]) { const c = [(a[0] + b[0]) / 2 + 0.000012, (a[1] + b[1]) / 2], h = max(sea(a), sea(b)) - base + 0.1; for (const [p, q] of [[a, c], [c, b]]) { s.quad("wood #4b4a3f", P(p, -3), P(q, -3), P(q, h), P(p, h)); s.quad("wood #4b4a3f", P(q, -3), P(p, -3), P(p, h), P(q, h)); s.bar("wood #5e5a4a", P(p, h + 0.1), P(q, h + 0.1), 0.35); s.bar("metal #d5d8d6", P(p, h + 1.1), P(q, h + 1.1), 0.06); } }
  const file = `${folder}/ecluse-bayard.glb`; fs.writeFileSync(file, glb(s));
  await addLandmark(PLACE, file, { id: "ecluse-bayard", name: "Écluse Bayard", building: "w199898364", at, by: BY, credit: "IGN, BD ORTHO", source: "https://www.data.gouv.fr/datasets/bd-ortho-r", license: "CC-BY-4.0", open: true, notes: "Drawn in code by site/scripts/art/toulouse-canal.mjs. The terrace over the canal in front of the station is traced on IGN's aerial photo, and the lock's gates stand where OpenStreetMap has them. Depths, rails and materials are estimated." }, console.log);
}
