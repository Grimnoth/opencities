// Three landmarks of Pattaya, Thailand, drawn in code: the Sanctuary of Truth, the Big Buddha and the Pattaya Park Tower.
// The outlines and spots come from OpenStreetMap. `notes` says where each height comes from and what is estimated.
// Run with: node site/scripts/art/pattaya.mjs places/th/pattaya GITHUB_USERNAME [sanctuary|buddha|tower]
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join as path } from "node:path";
import { addLandmark } from "../../../packages/opencities/src/builder/landmark.mjs";
import { abs, ball, cos, egg, hypot, join, lighten, max, mesh, min, PI, rod, sin } from "./sculpt.mjs";
import { glb, mix, round, shape } from "./tools.mjs";

/** Stacks rings from [height, radius] pairs. */
const lathe = (g, m, list, n = 32, x = 0, z = 0) => g.skin(m, list.map(([h, r]) => round(r, h, n, x, z)), { base: true });

/** A flat piece whose corners may come in either order: `from` is a point it faces away from. */
const flat = (g, m, from, ...q) => {
  const [x, y, z] = q, e = y.map((c, i) => c - x[i]), f = z.map((c, i) => c - x[i]), n = [e[1] * f[2] - e[2] * f[1], e[2] * f[0] - e[0] * f[2], e[0] * f[1] - e[1] * f[0]];
  if (n.reduce((t, c, i) => t + c * (x[i] - from[i]), 0) < 0) q.reverse();
  for (let i = 1; i + 1 < q.length; i++) g.tri(m, q[0], q[i], q[i + 1]);
};

/** The Sanctuary of Truth: a cross of four carved wooden halls under curved, layered roofs, with a tall spire and four lesser ones over the middle. */
function sanctuary() {
  const g = shape(), WOOD = "paint #6f4c37", DARK = "paint #3b2a21", CARVED = "paint #86624a", ROOF = "slate #7d7167", EDGE = "paint #5a3f30", TOP = 75;
  // The halls point about northeast, northwest, southwest and southeast on the map.
  const turn = (47 * PI) / 180, MID = [-0.5, 1.5];
  /** `s` runs out along a hall, `w` across it, for hall `k` of four. */
  const spot = (k) => { const a = turn + (k * PI) / 2; return (s, h, w) => [MID[0] + s * cos(a) - w * sin(a), h, -(MID[1] + s * sin(a) + w * cos(a))]; };
  const block = (p, m, s0, s1, half, y0, y1) => {
    const c = p((s0 + s1) / 2, (y0 + y1) / 2, 0), k = [[s0, -half], [s1, -half], [s1, half], [s0, half]];
    k.forEach(([s, w], i) => { const [t, v] = k[(i + 1) % 4]; flat(g, m, c, p(s, y0, w), p(t, y0, v), p(t, y1, v), p(s, y1, w)); });
    flat(g, m, c, ...k.map(([s, w]) => p(s, y1, w)));
  };
  /** A carved figure on the end of a ridge: a body, raised arms and a pointed crown. */
  const figure = (at, tall) => { const [x, y, z] = at; lathe(g, EDGE, [[y - 0.4, 0.5], [y + tall * 0.35, 0.42], [y + tall * 0.6, 0.6], [y + tall * 0.7, 0.25], [y + tall, 0.04]], 6, x, z); g.bar(EDGE, [x - 0.9, y + tall * 0.75, z], [x, y + tall * 0.5, z], 0.24); g.bar(EDGE, [x + 0.9, y + tall * 0.75, z], [x, y + tall * 0.5, z], 0.24); };
  /** One layer of curved roof. Its ridge and eaves sweep upward toward the outer end, `s1`. */
  const roof = (p, s0, s1, half, low, high, sweep) => {
    const N = 7, side = [[half, 0], [half * 0.72, 0.2], [half * 0.45, 0.47], [half * 0.22, 0.75], [0.15, 1]];
    const up = (s) => sweep * ((s - s0) / (s1 - s0)) ** 2.2, y = (s, t) => low + (high - low) * t + up(s) * (0.45 + 0.55 * t);
    for (let i = 0; i < N; i++) {
      const a = mix(s0, s1, i / N), b = mix(s0, s1, (i + 1) / N), under = p((a + b) / 2, low - 6, 0);
      for (const w of [-1, 1]) {
        for (let j = 0; j + 1 < side.length; j++) { const [x, t] = side[j], [v, r] = side[j + 1]; flat(g, ROOF, under, p(a, y(a, t), w * x), p(b, y(b, t), w * x), p(b, y(b, r), w * v), p(a, y(a, r), w * v)); }
        g.bar(CARVED, p(a, y(a, 0), w * half), p(b, y(b, 0), w * half), 0.5, 0.6);
      }
      g.bar(EDGE, p(a, y(a, 1) + 0.1, 0), p(b, y(b, 1) + 0.1, 0), 0.4, 0.6);
    }
    // The gable, carved, with a dark frame.
    const inner = p(s0, low, 0), face = [...side.map(([x, t]) => p(s1 - 0.4, y(s1, t), -x)), ...side.toReversed().map(([x, t]) => p(s1 - 0.4, y(s1, t), x))], foot = p(s1 - 0.4, y(s1, 0) - 0.3, 0);
    for (let i = 0; i + 1 < face.length; i++) flat(g, CARVED, inner, foot, face[i], face[i + 1]);
    for (const w of [-1, 1]) for (let j = 0; j + 1 < side.length; j++) g.bar(EDGE, p(s1, y(s1, side[j][1]), w * side[j][0]), p(s1, y(s1, side[j + 1][1]), w * side[j + 1][0]), 0.55);
    figure(p(s1, y(s1, 1), 0), 3.4);
    for (const w of [-1, 1]) figure(p(s1, y(s1, 0), w * half), 1.9);
  };
  const LONG = [43, 41, 45, 38];
  for (let k = 0; k < 4; k++) {
    const p = spot(k), L = LONG[k];
    // The plinth, the wall and its pointed windows between columns.
    block(p, DARK, 4, L, 9.2, -7, 0.9); block(p, WOOD, 4, L - 1, 8.4, 0.9, 2.6); block(p, WOOD, 4, L - 6, 6.6, 2.6, 11.6); block(p, WOOD, 4, L - 2, 5, 2.6, 9.4);
    for (const w of [-1, 1]) for (let s = 14; s < L - 7; s += 3.8) {
      const c = p(s, 6, 0);
      flat(g, DARK, c, p(s - 0.95, 3.6, w * 6.66), p(s + 0.95, 3.6, w * 6.66), p(s + 0.95, 7.2, w * 6.66), p(s, 9.2, w * 6.66), p(s - 0.95, 7.2, w * 6.66));
      g.bar(CARVED, p(s + 1.9, 2.6, w * 7.5), p(s + 1.9, 11, w * 7.5), 0.75);
      g.bar(CARVED, p(s - 1.15, 3.4, w * 6.8), p(s - 1.15, 7.4, w * 6.8), 0.28); g.bar(CARVED, p(s + 1.15, 3.4, w * 6.8), p(s + 1.15, 7.4, w * 6.8), 0.28);
      g.bar(CARVED, p(s - 1.15, 7.4, w * 6.8), p(s, 9.9, w * 6.8), 0.28); g.bar(CARVED, p(s + 1.15, 7.4, w * 6.8), p(s, 9.9, w * 6.8), 0.28);
    }
    // The open porch at the end, with a door.
    for (const w of [-4.4, -1.8, 1.8, 4.4]) g.bar(CARVED, p(L - 1.6, 2.4, w), p(L - 1.6, 9.8, w), 0.8);
    flat(g, DARK, p(L - 8, 5, 0), p(L - 1.94, 2.7, -1.3), p(L - 1.94, 2.7, 1.3), p(L - 1.94, 7, 1.3), p(L - 1.94, 8.6, 0), p(L - 1.94, 7, -1.3));
    for (let i = 0; i < 5; i++) block(p, WOOD, L - 1, L + 3 - i * 0.7, 2.8, -7, 0.5 * (i + 1));
    // Three layers of roof along the hall, the highest and shortest on top, over a skirt.
    roof(p, 5, L, 6.2, 8.6, 14.2, 2.4); roof(p, 5, L - 4, 7.6, 10.2, 17.2, 3.2); roof(p, 5, L - 8.5, 7.4, 12.6, 20.4, 3.8);
    // The middle climbs in steep gables, each higher and shorter than the one below.
    roof(p, 1, 18, 10.4, 15.5, 27, 3); roof(p, 1, 14.5, 9, 21, 33, 2.8); roof(p, 1, 11, 7, 27.5, 39, 2.4); roof(p, 0.5, 7.8, 5, 34, 44.5, 2);
    // A tall porch in each corner of the cross.
    const q = ((a) => (s, h, w) => [MID[0] + s * cos(a) - w * sin(a), h, -(MID[1] + s * sin(a) + w * cos(a))])(turn + (k * PI) / 2 + PI / 4);
    block(q, DARK, 6, 21, 7, -0.6, 1.2); block(q, WOOD, 4, 16, 6, 1.2, 15);
    for (const w of [-5.4, -2, 2, 5.4]) { g.bar(CARVED, q(18.6, 1.2, w), q(18.6, 13.4, w), 1); }
    flat(g, DARK, q(8, 5, 0), q(16.06, 1.4, -1.6), q(16.06, 1.4, 1.6), q(16.06, 7.6, 1.6), q(16.06, 10, 0), q(16.06, 7.6, -1.6));
    roof(q, 3, 20, 7.4, 12.8, 20.6, 1.8); roof(q, 2, 15, 6.6, 18.5, 27, 2);
    // A lesser spire over each corner of the tower.
    const [x, , z] = q(7.4, 0, 0);
    spire(x, z, 30, 56, 2.9);
  }
  // The core under the roofs, then the main spire.
  lathe(g, WOOD, [[10, 9.5], [30, 7], [40, 5], [46, 3.8]], 8, MID[0], -MID[1]);
  spire(MID[0], -MID[1], 41, TOP, 4);
  /** Shrinking tiers with small gables, then a bell, a figure and a point. */
  function spire(x, z, from, to, r) {
    const tall = to - from, tiers = 7;
    for (let i = 0; i < tiers; i++) {
      const y = from + (tall * 0.58 * i) / tiers, h = (tall * 0.58) / tiers, w = r * (1 - (i / tiers) * 0.72);
      lathe(g, i % 2 ? WOOD : EDGE, [[y, w * 0.82], [y + h * 0.55, w * 0.78], [y + h * 0.62, w], [y + h * 0.78, w * 1.02], [y + h, w * 0.7]], 8, x, z);
      for (let k = 0; k < 4; k++) { const a = turn + (k * PI) / 2 + PI / 4, c = [x + w * cos(a), y + h * 0.7, z - w * sin(a)]; g.bar(CARVED, c, [c[0] + 0.12 * r * cos(a), y + h * 1.35, c[2] - 0.12 * r * sin(a)], 0.09 * r + 0.1); }
    }
    const y = from + tall * 0.58, k = r * 0.3;
    lathe(g, WOOD, [[y, k], [y + tall * 0.07, k * 1.05], [y + tall * 0.1, k * 0.6], [y + tall * 0.13, k * 0.75], [y + tall * 0.24, k * 0.8], [y + tall * 0.28, k * 0.4], [y + tall * 0.31, k * 0.5], [y + tall * 0.36, k * 0.3], [to, 0.05]], 8, x, z);
  }
  return g;
}

/** The Big Buddha: golden, seated with crossed legs, one hand in the lap and one over the knee. Sculpted facing +x, then turned to face the stairs. */
function buddha() {
  const GOLD = "gold #c99a35", RED = "paint #a8322a", WHITE = "stone #ddd8cc", FOOT = 1.6, TOP = 18;
  const body = (x, y, z) => {
    const s = abs(z);
    // The hips and crossed legs, with the knees out to the sides.
    let d = join(egg(x + 0.4, y - 1.4, z, 2.5, 1.6, 3.1), rod(x, y, s, [0, 1.3, 1.6], [1.9, 1.05, 4.1], 1.25, 1.05), 0.8);
    d = join(d, rod(x, y, z, [1.9, 0.9, 4.1], [3, 0.95, -1.4], 0.95, 0.62), 0.5);
    d = join(d, rod(x, y, z, [1.9, 0.8, -4.1], [2.6, 0.75, 1.4], 0.95, 0.62), 0.5);
    d = join(d, egg(x - 3, y - 1.45, z + 2, 0.55, 0.38, 1.1), 0.3);
    // The waist widens to the chest and shoulders.
    d = join(d, rod(x, y, z * 0.72, [-0.3, 1.8, 0], [-0.4, 4.4, 0], 1.55, 1.4), 1.1);
    d = join(d, egg(x + 0.35, y - 6.3, z, 1.55, 2.1, 2.45), 1);
    d = join(d, rod(x, y, s, [-0.4, 7.5, 0], [-0.4, 7.2, 2.55], 0.95, 0.88), 0.7);
    // The left arm bends into the lap, and the right hand reaches over the knee.
    d = join(d, rod(x, y, z, [-0.4, 7.1, -2.75], [-0.5, 3.6, -3.35], 0.86, 0.68), 0.35);
    d = join(d, rod(x, y, z, [-0.5, 3.6, -3.35], [1.7, 2.5, -0.9], 0.68, 0.48), 0.35);
    d = join(d, egg(x - 2, y - 2.3, z - 0.1, 0.62, 0.28, 1.15), 0.3);
    d = join(d, rod(x, y, z, [-0.4, 7.1, 2.75], [-0.1, 3.9, 3.5], 0.86, 0.68), 0.35);
    d = join(d, rod(x, y, z, [-0.1, 3.9, 3.5], [2.4, 2.5, 3.5], 0.68, 0.44), 0.35);
    d = join(d, rod(x, y, z, [2.5, 2.5, 3.5], [3.15, 1.2, 3.4], 0.42, 0.2), 0.3);
    // The robe's edge crosses the chest, over the left shoulder.
    d = join(d, rod(x, y, z, [1, 7.7, -1.5], [1.35, 4.4, 1.2], 0.2), 0.25);
    // The neck, the head, a small nose and long ears.
    d = join(d, rod(x, y, z, [-0.3, 7.8, 0], [-0.15, 9.4, 0], 0.88, 0.8), 0.45);
    let h = egg(x, y - 10.55, z, 1.3, 1.65, 1.22);
    h = join(h, rod(x, y, z, [1.22, 10.95, 0], [1.42, 10.35, 0], 0.1, 0.19), 0.2);
    h = join(h, egg(x - 1.1, y - 9.85, z, 0.25, 0.12, 0.42), 0.15);
    for (const e of [0.48]) h = join(h, egg(x - 1.1, y - 10.95, s - e, 0.16, 0.12, 0.34), 0.12);
    h = join(h, rod(x, y, s, [-0.05, 11, 1.22], [0, 9.3, 1.2], 0.2, 0.24), 0.12);
    // Curled hair, a round crown and a flame.
    const curl = 0.07 * (sin(x * 9) * sin(y * 9) * sin(z * 9));
    h = join(h, egg(x + 0.25, y - 11.35, z, 1.32, 1.2, 1.3) + curl, 0.12);
    h = join(h, ball(x + 0.25, y - 12.6, z, 0.74) + curl, 0.25);
    h = join(h, rod(x, y, z, [-0.25, 13, 0], [-0.25, 15, 0], 0.5, 0.07), 0.25);
    return max(join(d, h, 0.25), -y);
  };
  const m = mesh(body, [-3.6, -0.3, -6, 4.6, 15.6, 6], 0.12, 0.05);
  let high = 0; for (let i = 1; i < m.position.length; i += 3) high = max(high, m.position[i]);
  return lighten({ ...m, name: "skin", color: Array.from({ length: m.position.length / 3 }, () => [1, 1, 1]) }, 0.018).then((light) => {
    // The stairs come up from the north-northwest, so it looks that way: a compass bearing of 333 degrees.
    const g = shape(), pos = [], nor = [], k = (TOP - FOOT) / high, a = ((90 - 333) * PI) / 180, c = cos(a), s = sin(a), at = (x, z) => [x * c + z * s, -x * s + z * c];
    for (const i of light.index) { const [x, y, z] = [0, 1, 2].map((j) => light.position[i * 3 + j]), [p, q, r] = [0, 1, 2].map((j) => light.normal[i * 3 + j]), [u, v] = at(x * k, z * k), [n, o] = at(p, r); pos.push(u, y * k + FOOT, v); nor.push(n, q, o); }
    g.sets.set(GOLD, pos);
    lathe(g, WHITE, [[-4, 8], [0.5, 8], [0.5, 7.4], [0.9, 7.4]], 32);
    lathe(g, RED, [[0.9, 6.6], [1.35, 6.6]], 32); lathe(g, GOLD.replace("c99a35", "b98a2c"), [[1.35, 6.9], [FOOT + 0.02, 6.9]], 32);
    g.normals = new Map([[GOLD, nor]]);
    return g;
  });
}

/** The Pattaya Park Tower: a white hotel block, a round shaft, an eight-sided lookout with bands of glass, and a mast. East and north in meters from its shaft. */
function tower() {
  const g = shape(), WHITE = "paint #ecebe7", SHADE = "paint #cfcfca", GLASS = "glass #39444c", METAL = "metal #b9bcbc", BLOCK = 71, ROOF = 180, TOP = 240;
  // The block follows its outline on the map, without the bay that the shaft fills.
  const line = [[-7.3, 19.4], [-41.1, -6.8], [-18.4, -36.7], [15.8, -10.8]], up = (h) => line.map(([e, n]) => [e, h, -n]);
  g.skin(WHITE, [up(-0.6), up(BLOCK)], { base: true });
  line.forEach(([x, y], i) => {
    const [u, v] = line[(i + 1) % 4], long = hypot(u - x, v - y), a = [(u - x) / long, (v - y) / long], o = [a[1], -a[0]], p = (t, out, h) => [x + a[0] * t + o[0] * out, h, -(y + a[1] * t + o[1] * out)];
    // Rooms with balconies on the two long sides, and small windows at the ends.
    const wide = i % 2 === 0, bay = wide ? 3.05 : 6.2, count = Math.floor((long - 2) / bay), start = (long - count * bay) / 2;
    for (let f = 0; f < 23; f++) {
      const h = 3.6 + f * 2.9;
      for (let b = 0; b < count; b++) { const t = start + b * bay, w = wide ? 0.35 : 2.1; g.quad(GLASS, p(t + w, 0.06, h), p(t + bay - w, 0.06, h), p(t + bay - w, 0.06, h + 1.9), p(t + w, 0.06, h + 1.9)); }
      if (wide) g.bar(WHITE, p(start, 0.45, h - 0.1), p(long - start, 0.45, h - 0.1), 0.9, 0.75);
    }
  });
  lathe(g, WHITE, [[-0.6, 7], [138, 6.6]], 24);
  for (let h = 78; h < 134; h += 5.2) for (let i = 0; i < 6; i++) { const a = (i / 6) * 2 * PI + 0.4, at = (r, y) => [r * cos(a), y, -r * sin(a)]; g.bar(GLASS, at(6.72, h), at(6.72, h + 1.8), 0.9, 0.25); }
  const eight = (r, y) => Array.from({ length: 8 }, (_, i) => { const a = (i / 8) * 2 * PI + PI / 8; return [r * cos(a), y, -r * sin(a)]; }), ring = (m, list) => g.skin(m, list.map(([y, r]) => eight(r, y)), { base: true });
  ring(SHADE, [[136, 6.8], [146, 13.4]]);
  for (let i = 0; i < 6; i++) { const y = 146 + i * 4, r = i < 4 ? 14 : 13.2 - (i - 4) * 1.4; ring(WHITE, [[y, r], [y + 2, r]]); ring(GLASS, [[y + 2, r - 0.9], [y + 4, r - 0.9]]); }
  ring(WHITE, [[170, 11.8], [171.2, 11.8], [171.2, 8.4], [175, 7.2], [175, 5], [ROOF, 3.2]]);
  lathe(g, WHITE, [[ROOF, 1.7], [196, 1.2], [196, 0.8], [215, 0.6]], 10);
  lathe(g, METAL, [[215, 0.45], [TOP, 0.1]], 6);
  return g;
}

const COMMONS = "https://commons.wikimedia.org/wiki/File:", MAP = { credit: "OpenStreetMap contributors", license: "ODbL-1.0" };
const ALL = {
  sanctuary: [sanctuary, { id: "sanctuary-of-truth", name: "Sanctuary of Truth", building: "w223698118", at: [12.9727748, 100.8891393], source: "https://www.openstreetmap.org/way/223698118", notes: `The outline is the map's. It is drawn about 75 m tall, not the 105 m that is often repeated. Two photos that recorded where they were taken, ${COMMONS}Sanctuary_of_Truth_2017_IMG_6172.jpg and ${COMMONS}202307_Sanctuary_of_Truth.jpg, both give about 73 m above the trees at its foot. The roofs, spires, carvings and colors are estimated from them and from ${COMMONS}1K1A4573.jpg.` }],
  buddha: [buddha, { id: "big-buddha", name: "Big Buddha", building: "w322626265", at: [12.914185, 100.8686548], source: "https://www.openstreetmap.org/way/322626265", notes: `The spot is the map's. It is drawn about 18 m tall with its base, which is an estimate. It faces the stairs on the map. The pose, base and colors are estimated from ${COMMONS}Big_Buddha_in_Pattaya.jpg and ${COMMONS}Wat_Khao_Phra_Yai_-_Pattaya_-_Golden_Buddha_Statue.jpg.` }],
  tower: [tower, { id: "pattaya-park-tower", name: "Pattaya Park Tower", building: "w445129636", replaces: ["w311141625", "w311141627", "w445129828"], at: [12.90627, 100.86316], source: "https://www.openstreetmap.org/way/445129636", notes: `The roof is 180 m up (https://www.skyscrapercenter.com/building/pattaya-park-beach-hotel/2289), and the map gives 240 m to the tip of the mast. The outlines are the map's. The heights of the hotel block and the lookout, the windows and the colors are estimated from ${COMMONS}Pattaya_Park_Tower.jpg and ${COMMONS}Pattaya_Park_(1).jpg.` }],
};
const [folder, by, only] = process.argv.slice(2);
if (!folder || !by) throw new Error("Give the place's folder and your GitHub username.");
const out = mkdtempSync(path(tmpdir(), "pattaya-"));
try {
  for (const [key, [draw, about]] of Object.entries(ALL)) {
    if (only && only !== key) continue;
    const file = path(out, `${key}.glb`);
    writeFileSync(file, glb(await draw()));
    await addLandmark(folder, file, { ...MAP, ...about, by }, console.log);
  }
} finally { rmSync(out, { recursive: true }); }
