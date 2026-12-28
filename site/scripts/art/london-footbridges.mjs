// The Millennium Bridge and the two Golden Jubilee Bridges in London, as plain shapes that people can walk over.
// Usage, from the main folder: node site/scripts/art/london-footbridges.mjs places/gb/london
// Run it again after `npm run new` or `npm run roads`, because it also lays the raised paths, their stairs and the terrace of Peter's Hill.
// The decks, the cables of the Millennium Bridge and the spots of the supports are measured from the Environment Agency's 1 m laser scan of 2020. OpenStreetMap has the lines, the stairs and the piers.
// Both designs are recent (2000 and 2002), so they stay plain on purpose. Don't add detail.
import { readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { project } from "../../../packages/opencities/src/builder/geo.mjs";
import { addLandmark } from "../../../packages/opencities/src/builder/landmark.mjs";
import { groundOf } from "../../../packages/opencities/src/engine/hills.ts";
import { fingerprint } from "../../../packages/opencities/src/engine/road-facts.ts";
import { along, glb, shape } from "./tools.mjs";

const { PI, abs, atan2, cos, hypot, max, min, round, sin } = Math, folder = process.argv[2] ?? "places/gb/london";
const read = (f) => JSON.parse(readFileSync(join(folder, f), "utf8")), { center } = read("place.json"), p = project(center), hills = read("scene.json").hills, ground = groundOf(hills);
/** The map counts heights from its lowest ground, which is 5 m under the sea level that the scan counts from. */
const LOW = -hills.low, WALK = 4, WIDE = 4.5;

/** Directions of one bridge: `u` runs along it from one spot toward another, `v` to the left of that, and heights are meters above the sea. */
function frame(from, to) {
  const [a, b] = [from, to].map(([lat, lon]) => p.to({ lat, lon }).map((v) => v / 2)), t = atan2(b[1] - a[1], b[0] - a[0]), C = cos(t), S = sin(t);
  const flat = (u, v = 0) => [a[0] + u * C - v * S, a[1] + u * S + v * C], back = (x, y) => [(x - a[0]) * C + (y - a[1]) * S, (y - a[1]) * C - (x - a[0]) * S];
  return { flat, back, spot: (u, v) => { const { lat, lon } = p.from(flat(u, v).map((k) => k * 2)); return [lat, lon].map((n) => round(n * 1e6) / 1e6); }, land: (u, v) => { const [x, y] = flat(u, v); return ground(x, -y) - LOW; } };
}

/** A model in a frame. `middle` is its own spot, and `zero` the height of its foot. */
function drawing(f, middle, zero) {
  const s = shape(), [x0, y0] = f.flat(...middle), P = ([u, v, y]) => { const [x, z] = f.flat(u, v); return [x - x0, y - zero, y0 - z]; };
  return {
    s,
    rod: (m, a, b, w, h) => s.bar(m, P(a), P(b), w, h),
    /** A pole that gets thinner, from its foot over its widest spot to its tip. */
    pole(m, a, b, sizes) { sizes.slice(1).forEach(([t, w], i) => { const [q, r] = sizes[i], at = (k) => a.map((v, j) => v + (b[j] - v) * k); s.bar(m, P(at(q)), P(at(t)), (w + r) / 2); }); },
    /** A round or oval pier: rings of [height, half length along u, half length along v]. */
    pier: (m, u, v, rings, n = 14) => s.skin(m, rings.map(([y, a, b]) => Array.from({ length: n }, (_, i) => P([u + a * cos((i / n) * 2 * PI), v + b * sin((i / n) * 2 * PI), y])))),
    block: (m, u0, u1, v0, v1, y0, y1) => s.skin(m, [y0, y1].map((y) => [[u0, v0, y], [u1, v0, y], [u1, v1, y], [u0, v1, y]].map(P))),
    count: () => round([...s.sets.values()].reduce((n, l) => n + l.length / 9, 0)),
  };
}
const steps = (a, b, step) => { const n = max(1, round((b - a) / step)); return Array.from({ length: n + 1 }, (_, i) => a + ((b - a) * i) / n); };

/** Every bridge gives its model and its paths: [name, width, [[u, v, height], ...], is it a bank of earth?]. A path that ends at `null` comes down to the ground. */
const BRIDGES = [
  function millennium() {
    const STEEL = "metal #b9bfc3", CABLE = "metal #a9b0b5", GREY = "stone #b3b0a8", f = frame([51.508602, -0.09859], [51.511057, -0.098431]);
    const deck = (u) => along([[-14, 9.4], [0, 10.2], [10, 10.75], [20, 11.25], [30, 11.7], [40, 12.2], [50, 12.55], [60, 12.9], [80, 13.2], [100, 13.5], [120, 13.7], [140, 13.9], [160, 14.1], [175, 14.15], [190, 14.2], [200, 14], [210, 13.6], [220, 13.3], [230, 12.9], [240, 12.6], [250, 12.2], [260, 11.8], [273, 11.3]], u);
    const mid = 121, d = drawing(f, [mid, 0], deck(mid) - 0.2);
    // The outer cable, from the scan: how far out it is and how high. It dips under the deck between the piers.
    const out = (u) => along([[-50, 8.3], [-24, 7.4], [0, 6.8], [20, 6.5], [40, 6.9], [50.7, 7.5], [60, 7], [80, 6.1], [100, 5.5], [121, 4.9], [140, 5.3], [160, 5.8], [180, 6.4], [192.3, 7], [200, 6.4], [220, 4.7], [240, 4], [250, 3.6]], u), up = (u) => along([[-50, 8.8], [-24, 9.4], [0, 10.7], [20, 12.4], [40, 14.5], [50.7, 15.7], [60, 14.9], [80, 13.7], [100, 12.9], [121, 12.5], [140, 12.7], [160, 13.5], [180, 14.6], [192.3, 15.4], [200, 14.9], [220, 13.1], [240, 11.4], [250, 10.6]], u);
    const cable = (u, w, k) => [u, w * (2.7 + (out(u) - 2.7) * k), deck(max(u, -14)) - 0.6 + (up(u) - deck(max(u, -14)) + 0.6) * k];
    const spots = [...steps(-14, 50.7, 8), ...steps(50.7, 192.3, 8).slice(1), ...steps(192.3, 250, 8).slice(1)];
    for (const w of [-1, 1]) for (const k of [0.35, 1]) {
      for (let i = 1; i < spots.length; i++) d.rod(CABLE, cable(spots[i - 1], w, k), cable(spots[i], w, k), 0.2);
      if (k === 1) d.rod(CABLE, [-50, w * 8.3, 8.8], cable(-14, w, k), 0.2);
    }
    // Every second one of the real arms that carry the deck between the cables
    spots.forEach((u, i) => { if (i % 2 === 0) for (const w of [-1, 1]) d.rod(STEEL, [u, w * 1.8, deck(u) - 0.6], cable(u, w, 1), 0.18, 0.24); });
    for (const u of [50.7, 192.3]) {
      d.pier(GREY, u, 0, [[-4, 1.9, 4.1], [4.5, 1.8, 3.9], [7, 1.3, 3]]);
      for (const w of [-1, 1]) d.pole(STEEL, [u, w * 1.6, 6.8], [u, w * out(u), up(u) + 0.1], [[0, 1.1], [0.5, 0.9], [1, 0.45]]);
    }
    for (const u of [-24, -38]) for (const w of [-1, 1]) d.block(GREY, u - 0.3, u + 0.3, w * 3.1 - 0.3, w * 3.1 + 0.3, 0, 8.2);
    const line = steps(-14, 273, 10).map((u) => [u, 0, deck(u)]);
    return {
      f, d, middle: [mid, 0], line, width: WALK, ends: [-14, 273], id: "millennium-bridge", name: "Millennium Bridge", building: "w7225371",
      paths: [
        ["Millennium Bridge", WALK, line],
        // Two arms lead down to a landing, and a ramp between them back to the river bank.
        ...[-1, 1].map((w) => ["Millennium Bridge", 2.5, [[-12, w * 1.2, 9.5], [-16, w * 2, 9.4], [-27, w * 2.8, 8.9], [-39, w * 3.6, 8.4], [-51, w * 4.4, 8]]]),
        ["Millennium Bridge", 3, [[-52, -5.7, 8], [-52, 5.7, 8]]],
        ["Millennium Bridge", 2.5, [[-51, 0, 8], [-20, 0, null]]],
        // The terrace that leads on to St Paul's, 6 m above the river bank
        ["Peter's Hill", 13, [[272, 0, 11.3], [330, 0, 11.3], [366, 0, null]], true],
      ],
      notes: "The deck, the outer cables and the spots of the piers are measured. The foot of the piers, the inner cables and the arms are estimated, and only every second arm is drawn.",
    };
  },
  ...[-1, 1].map((side) => function jubilee() {
    // Seen from the railway between them, `v` counts outward on both sides: the southwestern path is the right one here, and the northeastern one is its mirror.
    const west = side > 0, f0 = frame([51.505359, -0.118406], [51.506653, -0.122574]), axis = west ? 0 : -49.6, V = (v) => axis + side * v, f = f0;
    const WHITE = "paint #eceeed", ROD = "metal #d3d7d9", GREY = "stone #aeaba3", LIFT = "metal #aab2b7", DECK = 12, TOP = 29, end = west ? 322 : 317, mid = 160, d = drawing(f, [mid, V(0)], DECK - 0.2);
    // A white edge under the deck
    for (const v of [-2.1, 2.1]) for (const [a, b] of steps(0, west ? end - 2.4 : end, 40).slice(1).map((u, i, l) => [i ? l[i - 1] : 0, u])) d.rod(WHITE, [a, V(v), DECK - 0.75], [b, V(v), DECK - 0.75], 0.3, 0.55);
    const SIZES = [[0, 0.5], [0.4, 0.95], [1, 0.4]];
    /** The rods from the top of a mast to both edges of the deck. */
    const fan = (u, tip) => { for (const v of [-2.2, 2.2]) for (const far of [7, 11.5, 16]) for (const w of [-1, 1]) d.rod(ROD, tip, [u + w * far, V(v), DECK - 0.5], 0.09); };
    // Each mast stands on the side of the railway and leans outward, over the path.
    for (const u of [23, 128, 179, 229]) {
      const tip = [u, V(2.3), TOP];
      d.pier(GREY, u, V(-5.6), [[-4, 1.6, 1.6], [5, 1.6, 1.6]]); d.pole(WHITE, [u, V(-5.6), 4.8], tip, SIZES); fan(u, tip);
      for (const w of [-1, 1]) d.rod(ROD, tip, [u + w * 0.7, V(-6.8), 4.9], 0.12);
    }
    // On the old brick pier two masts share a foot and lean the other way, toward the railway.
    d.pier(GREY, 76, V(9.3), [[-4, 1.8, 1.8], [6.7, 1.8, 1.8]]);
    for (const w of [-1, 1]) { const tip = [76 + w * 6.8, V(2.1), TOP]; d.pole(WHITE, [76 + w * 0.5, V(9.3), 6.5], tip, SIZES); fan(76 + w * 6.8, tip); d.rod(ROD, tip, [76 + w, V(10.5), 6.6], 0.12); }
    // On the Embankment, two legs meet at the top.
    { const tip = [293, V(2.3), TOP]; for (const w of [-1, 1]) d.pole(WHITE, [293 + w * 4, V(-5.4), 1], tip, SIZES); fan(293, tip); d.rod(ROD, tip, [293, V(-7), f.land(293, V(-7)) - 0.2], 0.12); }
    // The lifts beside the stairs
    d.block(LIFT, -2, 2, ...[V(-2.8), V(-6)].sort((a, b) => a - b), 1, 16.5); if (west) d.block(LIFT, 318, 322, V(-6), V(-2.8), 1, 16.5);
    // The round end of a raised path reaches on by half its width, so it stops that much before the stairs begin.
    const line = [[0, V(0), DECK], [mid, V(0), DECK], [west ? end - 2.4 : end, V(0), DECK]], name = "Golden Jubilee Bridges";
    return {
      f, d, middle: [mid, V(0)], line, width: WIDE, ends: [2, end - 2], id: `golden-jubilee-bridge-${west ? "southwest" : "northeast"}`, name, building: west ? "w4254123" : "w4254120",
      paths: [[name, WIDE, line], [name, 4, [[0, V(1), DECK], [0, V(2.5), DECK], [0, V(18), null]]], west ? [name, 4, [[end - 2.4, V(0.2), DECK], [end, V(0.4), DECK], [end + 22, V(2.5), null]]] : [name, 4, [[end - 0.2, V(-0.6), DECK], [end - 0.2, V(2.5), DECK], [end + 0.2, V(16), null]]]],
      notes: "The deck and the spots of the masts on the river's piers are measured. The height of the masts, the two legs on the Embankment, the lifts and the rods are estimated, with far fewer rods than the real bridge has.",
    };
  }),
];

const made = BRIDGES.map((b) => b());
for (const m of made) m.paths = m.paths.map(([name, width, line, bank]) => ({ name, width, bank, line: line.map(([u, v, y]) => [u, v, y ?? m.f.land(u, v) + 0.05]) }));
for (const { f, d, middle, line, width, ends, id, name, building, notes } of made) {
  const file = join(tmpdir(), `${id}.glb`), at = f.spot(...middle), high = (y) => +(y + LOW).toFixed(2), deck = line.reduce((a, q) => (abs(q[0] - middle[0]) < abs(a[0] - middle[0]) ? q : a))[2], v = middle[1];
  writeFileSync(file, glb(d.s)); console.log(id, d.count(), "triangles");
  await addLandmark(folder, file, {
    id, name, building, at, by: "jasoncartwright", source: "https://environment.data.gov.uk/survey", license: "ODbL-1.0", credit: "Environment Agency, National LIDAR Programme",
    road: { height: high(deck), width, ends: ends.map((u) => f.spot(u, v)), along: line.map(([u, w, y]) => [...f.spot(u, w), high(y)]) },
    notes: `A plain shape on purpose, because the design is recent. Drawn in code by site/scripts/art/london-footbridges.mjs. ${notes}`,
  }, console.log);
}

// ---------- The raised paths ----------
const scene = read("scene.json"), facts = read("road-facts.json");
if (facts.fits !== fingerprint(scene)) throw new Error("road-facts.json was made for other roads. Run npm run road-facts first.");
const laid = made.flatMap(({ f, paths }) => paths.map(({ name, width, line, bank }) => ({ name, bank, deck: [width, ...line.flatMap(([u, v, y]) => [...f.flat(u, v), y + LOW].map((k) => round(k * 20) / 10))] })));
/** Whether a raised path runs along one of these, so it is an older version of it, or the plain one that `npm run roads` makes. */
const near = ([w, ...l], [, ...o]) => { for (let i = 0; i < l.length; i += 3) { let best = Infinity; for (let j = 0; j + 5 < o.length; j += 3) { const dx = o[j + 3] - o[j], dy = o[j + 4] - o[j + 1], t = max(0, min(1, ((l[i] - o[j]) * dx + (l[i + 1] - o[j + 1]) * dy) / (dx * dx + dy * dy || 1))); best = min(best, hypot(o[j] + dx * t - l[i], o[j + 1] + dy * t - l[i + 1])); } if (best > 8) return false; } return w <= 13; };
const drop = new Set(scene.decks.flatMap((d, i) => (laid.some((o) => near(d, o.deck)) ? [i] : []))), place = new Map(); let n = 0;
scene.decks.forEach((_, i) => { if (!drop.has(i)) place.set(i, n++); });
const keep = (list) => list.filter((_, i) => !drop.has(i)), moved = (list) => list.filter((i) => place.has(i)).map((i) => place.get(i)), nameOf = (name) => { const i = facts.names.indexOf(name); return i < 0 ? facts.names.push(name) - 1 : i; }, plain = facts.kinds.findIndex((k) => !Object.keys(k).length);
scene.decks = [...keep(scene.decks), ...laid.map((l) => l.deck)];
if (scene.deckColors) scene.deckColors = [...keep(scene.deckColors), ...laid.map(() => "")];
scene.banks = [...moved(scene.banks ?? []), ...laid.flatMap((l, i) => (l.bank ? [n + i] : []))];
if (scene.oneWay) scene.oneWay.decks = moved(scene.oneWay.decks);
scene.deckPaths = Object.fromEntries([...Object.entries(scene.deckPaths ?? {}).filter(([i]) => place.has(+i)).map(([i, k]) => [place.get(+i), k]), ...laid.map((_, i) => [n + i, "walk"])]);
facts.decks.name = [...keep(facts.decks.name), ...laid.map((l) => nameOf(l.name))]; facts.decks.kind = [...keep(facts.decks.kind), ...laid.map(() => plain)];
facts.fits = fingerprint(scene);
writeFileSync(join(folder, "scene.json"), JSON.stringify(scene)); writeFileSync(join(folder, "road-facts.json"), `${JSON.stringify(facts)}\n`);
console.log(`${laid.length} raised paths laid, ${drop.size} older ones taken out.`);
