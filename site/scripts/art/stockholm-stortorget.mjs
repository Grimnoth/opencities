// The houses around Stortorget, the oldest square in Stockholm, and the Stock Exchange on its north side, drawn in code.
// Outlines are from OpenStreetMap. Heights, gables, windows and colors are read by eye from the openly licensed photos listed in SOURCES.md in Stockholm's folder.
// Run with: node site/scripts/art/stockholm-stortorget.mjs. Run it after npm run new. Add names from ROWS, or stock-exchange, to draw only some.
import * as THREE from "three";
import { bow, fluted, kit, read, spread } from "./stockholm-kit.mjs";

const { PI, cos, sin, hypot, abs, max, min, round } = Math, SELF = "https://github.com/william-wei-zhu/opencities/blob/main/site/scripts/art/stockholm-stortorget.mjs", CREDIT = "OpenCities, landmarks of Stockholm's old town drawn in code";
const scene = read("scene.json"), STONE = "stone #b9ac94", BLACK = "metal #34373a", HOLE = "paint #2b2623", IRON = "metal #26282a", GREEN = "copper #73987f", GOLD = "gold #c79b45", BASE = -3;
const pairs = (flat) => Array.from({ length: flat.length / 2 }, (_, i) => [flat[i * 2] / 2, flat[i * 2 + 1] / 2]);
const rings = () => [...Object.entries(OUTLINES).map(([id, line]) => [id, pairs(line.split(" ").map((v) => v * 2))]), ...[...scene.buildings.map(([id, , ...r]) => [id, pairs(r)]), ...scene.parts.filter((p) => !p[1]).map((p) => [p[9], pairs(p.slice(10))])].filter(([id]) => !OUTLINES[id])];
/** OpenStreetMap's outlines of the houses drawn here, in meters from the middle of the map. They leave the scene once the models are on it. */
const OUTLINES = {
  w406181935: "-83 -146 -80 -153.5 -68.5 -147.5 -70.5 -140.5 -80 -144.5",
  w406181936: "-82.5 -137.5 -80 -144.5 -70.5 -140.5 -73 -134.5",
  w41078586: "-105 -137 -102 -143 -93.5 -140 -94.5 -137 -91 -135.5 -90 -138.5 -73.5 -132.5 -76 -125.5 -98.5 -134",
  w1097711786: "-76 -125.5 -78.5 -118 -94 -123.5 -108.5 -130.5 -105 -137 -91 -131",
  w1097711779: "-65.5 -156.5 -67.5 -150 -90.5 -161.5 -88 -166.5",
  w41078582: "-88 -166.5 -79 -180.5 -69.5 -176 -75 -168 -71.5 -166.5 -68 -167.5 -65.5 -174 -58.5 -170.5 -65.5 -156.5",
  w1097711774: "-44.5 -170.5 -52 -154.5 -59.5 -159 -54.5 -168.5 -52 -174.5",
  w1097711773: "-42 -163.5 -44 -160 -37 -156.5 -35.5 -160 -31 -157 -32 -154.5 -25.5 -152 -30 -142 -52 -154.5 -49 -161.5 -46.5 -165.5",
  w170139121: "1 -124.5 -16 -124.5 -15.5 -136.5 -16.5 -137 -15 -140 3 -139.5",
  w41079301: "-5 -156.5 -3.5 -156 -5.5 -146.5 -12.5 -148.5 -15 -140 -16.5 -137 -25.5 -140 -20.5 -152 -16 -161",
  w1097711767: "-7.5 -105 -4 -104.5 -4 -98 0 -98 -0.5 -89 -17.5 -89 -16 -119.5 -7.5 -119.5",
};
const holds = (ring, [x, y]) => ring.reduce((is, a, i) => { const b = ring[(i + 1) % ring.length]; return a[1] > y !== b[1] > y && x < ((b[0] - a[0]) * (y - a[1])) / (b[1] - a[1]) + a[0] ? !is : is; }, false);

/** Outlines of gables from foot to tip: [half the width, height], both as shares of the whole. */
const GABLES = {
  // Tiers with scrolls between them, and a stone on the tip
  steps: [[1, 0], [1, 0.1], [0.9, 0.12], [0.8, 0.2], [0.72, 0.32], [0.7, 0.4], [0.74, 0.42], [0.62, 0.46], [0.52, 0.56], [0.46, 0.68], [0.5, 0.7], [0.36, 0.74], [0.28, 0.84], [0.2, 0.88], [0.2, 0.9], [0.05, 1]],
  // A neck with a round top between two hollow curves
  neck: [[1, 0], [0.98, 0.08], [0.82, 0.14], [0.7, 0.26], [0.63, 0.42], [0.6, 0.6], [0.64, 0.62], [0.64, 0.67], [0.52, 0.68], [0.46, 0.82], [0.32, 0.93], [0.14, 0.99], [0.03, 1]],
  // Half a circle on a straight foot
  round: [[1, 0], [1, 0.1], [0.86, 0.1], [0.82, 0.35], [0.7, 0.6], [0.52, 0.8], [0.3, 0.94], [0.1, 0.99], [0.03, 1]],
  // A broad curve with a smaller round top on it
  double: [[1, 0], [1, 0.12], [0.9, 0.12], [0.85, 0.28], [0.72, 0.44], [0.6, 0.55], [0.62, 0.55], [0.62, 0.66], [0.52, 0.66], [0.48, 0.78], [0.36, 0.9], [0.2, 0.96], [0.18, 1], [0.03, 1]],
};

/** One house. `front` is its left and right corner seen from the square, in meters from the middle of the map. */
function house(h, into) {
  const known = rings(), outline = known.find(([id]) => id === h.id)[1], [a, b] = h.front, w = hypot(b[0] - a[0], b[1] - a[1]);
  const k = kit({ into, o: [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], u: [(b[0] - a[0]) / w, (b[1] - a[1]) / w], trim: h.trim ?? STONE, pane: "glass #3a464e", bars: h.sash ?? "paint #4e342b" }), { s, P, front } = k;
  const area = outline.reduce((n, p, i) => { const q = outline[(i + 1) % outline.length]; return n + p[0] * q[1] - q[0] * p[1]; }, 0), ring = (area < 0 ? [...outline].reverse() : outline).map(k.local), E = h.eave, half = w / 2, wall = h.wall, n = h.n, roof = h.roof ?? BLACK;
  const V = ring.map((p) => new THREE.Vector2(...p)), cover = (m, list, up) => { for (const t of THREE.ShapeUtils.triangulateShape(list.map((p) => new THREE.Vector2(...p)), [])) s.tri(m, ...t.map((i) => P(...list[i], up(list[i])))); };
  const others = known.filter(([id]) => id !== h.id && !h.id.startsWith("r"));
  // The roof: a ridge behind the gable, or a steep black mansard with nearly flat metal above.
  let up = () => E;
  if (h.gable) {
    const us = ring.map((p) => p[0]), side = max(...us.map(abs)), ridge = h.ridge ?? h.peak - 1.2; up = ([u]) => E + (ridge - E) * max(0, 1 - abs(u) / side);
    const cut = ring.flatMap((p, i) => { const q = ring[(i + 1) % ring.length]; return p[0] * q[0] < -1e-6 ? [p, [0, p[1] + ((q[1] - p[1]) * p[0]) / (p[0] - q[0])]] : [p]; });
    for (const j of [1, -1]) { const part = cut.filter((p) => p[0] * j > -1e-3); if (part.length > 2) cover(roof, part, up); }
  } else {
    const c = V.reduce((p, q) => p.add(q), new THREE.Vector2()).divideScalar(V.length), high = h.attic ?? 3, tiers = [[E, 1.02], [E + high, 0.86], [E + high + 1.3, 0.35]].map(([z, q]) => ring.map(([u, v]) => P(c.x + (u - c.x) * q, c.y + (v - c.y) * q, z))); s.skin(roof, tiers, { cap: false }); cover(roof, ring.map(([u, v]) => [c.x + (u - c.x) * 0.35, c.y + (v - c.y) * 0.35]), () => E + high + 1.3);
  }
  for (const [u, v] of h.stacks ?? [[half * 0.55, 6], [-half * 0.55, 9]]) { const z = h.gable ? up([u, v]) : E + 2; s.skin(h.stack ?? "metal #2e3133", [z - 1, z + 3.2].map((y) => [[-0.55, -0.9], [0.55, -0.9], [0.55, 0.9], [-0.55, 0.9]].map(([p, q]) => P(u + p, v + q, y)))); }

  /** Rows of windows on one front, from the ground up. */
  const rows = (f, count, t0, t1, plain) => {
    const at = spread(count, t0, t1); h.rows.forEach(([z0, z1, o = {}]) => { for (const t of at) { const ww = min(o.w ?? h.w ?? 1.15, ((t1 - t0) / count) * 0.72); if (h.frame && !plain) f.slab(h.frame, t - ww / 2 - 0.32, t + ww / 2 + 0.32, z0 - 0.32, z1 + 0.32, 0, 0.08); f.window(t, z0, z1, { w: ww, top: plain ? null : (o.top ?? null), arch: o.arch }); } });
  };
  ring.forEach((p, i) => {
    const q = ring[(i + 1) % ring.length], f = front(p, q), main = abs(p[1]) < 0.6 && abs(q[1]) < 0.6 && f.long > w * 0.6; if (f.long < 0.3) return;
    const mid = [(p[0] + q[0]) / 2 + ((q[1] - p[1]) / f.long) * 1.2, (p[1] + q[1]) / 2 - ((q[0] - p[0]) / f.long) * 1.2], world = [a, b].reduce((n, c) => [n[0] + c[0] / 2, n[1] + c[1] / 2], [0, 0]), ux = (b[0] - a[0]) / w, uy = (b[1] - a[1]) / w, spot = [world[0] + mid[0] * ux - mid[1] * uy, world[1] + mid[0] * uy + mid[1] * ux];
    const free = !others.some(([, r]) => holds(r, spot)), zp = up(p), zq = up(q);
    s.quad(wall, f.at(0, BASE), f.at(f.long, BASE), f.at(f.long, zq), f.at(0, zp));
    if (h.gable && p[0] * q[0] < -1e-6) { const t = (f.long * abs(p[0])) / (abs(p[0]) + abs(q[0])); s.tri(wall, f.at(0, zp), f.at(f.long, zq), f.at(t, up([0, 0]))); }
    if (!free) return;
    f.slab(h.base ?? STONE, 0, f.long, BASE, main ? (h.ground ?? 0.8) : 0.8, 0, 0.12); if (!h.gable || !main) f.slab(h.trim ?? STONE, -0.1, f.long + 0.1, E - 0.45, E, 0, 0.45);
    if (!main) { if (f.long > 3) rows(f, max(1, round(f.long / 2.7)), 0.5, f.long - 0.5, true); return; }
    rows(f, n, h.edge ?? 0.45, f.long - (h.edge ?? 0.45));
    if (h.bands) for (const z of h.bands) f.slab(h.trim ?? STONE, 0, f.long, z, z + 0.28, 0, 0.18);
    if (h.pilasters) for (let j = 0; j <= h.pilasters; j++) { const t = 0.35 + ((f.long - 0.7) * j) / h.pilasters; f.slab(h.white, t - 0.35, t + 0.35, h.ground ?? 0.8, E - 0.3, 0, 0.12); }
    // Shops and doors on the ground floor
    const g = h.ground ?? 0.8, list = spread(h.shops ?? n, 0.5, f.long - 0.5); if (g > 2) list.forEach((t, j) => { const ww = ((f.long - 1) / list.length) * 0.66; if (j === (h.door ?? 1)) { f.arch(STONE, t, 1.9, BASE, 3, 0.18); f.arch(HOLE, t, 1.3, BASE, 2.6, 0.22); } else { f.slab("paint #3a2f28", t - ww / 2 - 0.12, t + ww / 2 + 0.12, 0.35, 2.75, 0.12, 0.2); f.panel("glass #4a565c", t - ww / 2, t + ww / 2, 0.75, 2.65, 0.24); } if (h.awning) { const y = 3, c = [f.at(t - ww / 2 - 0.3, y + 0.35, 0.15), f.at(t + ww / 2 + 0.3, y + 0.35, 0.15), f.at(t + ww / 2 + 0.3, y - 0.35, 1.5), f.at(t - ww / 2 - 0.3, y - 0.35, 1.5)]; const under = c.map(([x, z, q]) => [x, z - 0.07, q]); s.quad(h.awning, c[0], c[3], c[2], c[1]); s.quad(h.awning, ...under); s.quad(h.awning, under[3], under[2], c[2], c[3]); } });
    if (h.irons) for (const z of h.irons) for (let j = 0; j <= n; j++) { const t = 0.35 + ((f.long - 0.7) * j) / n; s.bar(IRON, f.at(t, z - 0.35, 0.06), f.at(t, z + 0.35, 0.06), 0.09); s.bar(IRON, f.at(t - 0.2, z + 0.1, 0.06), f.at(t + 0.2, z + 0.1, 0.06), 0.08); }
    if (h.stones) for (const [z0, z1] of h.rows) for (const t of spread(n, h.edge ?? 0.45, f.long - (h.edge ?? 0.45))) for (const j of [-1, 1]) for (const z of [z0 + 0.1, z1 - 0.25]) f.slab(h.stones, t + j * 0.98 - 0.16, t + j * 0.98 + 0.16, z, z + 0.24, 0, 0.17);
    if (h.gable) {
      const m = f.long / 2, H = h.peak - E, line = GABLES[h.gable].map(([x, y]) => [x * m, E + y * H]), edge = h.coping ?? h.trim ?? STONE;
      for (let j = 0; j + 1 < line.length; j++) {
        const [x0, y0] = line[j], [x1, y1] = line[j + 1]; if (y1 - y0 > 0.01) { s.quad(wall, f.at(m - x0, y0, 0.05), f.at(m + x0, y0, 0.05), f.at(m + x1, y1, 0.05), f.at(m - x1, y1, 0.05)); s.quad(wall, f.at(m + x0, y0, -0.5), f.at(m - x0, y0, -0.5), f.at(m - x1, y1, -0.5), f.at(m + x1, y1, -0.5)); }
      }
      for (const j2 of [-1, 1]) f.band(edge, line.map(([x, y]) => [m + j2 * x, y]), 0.17, -0.62, 0.22);
      f.slab(edge, 0, f.long, E - 0.2, E + 0.1, 0, 0.3);
      for (const [z0, z1, count, ww = 1.05, step = 2] of h.top ?? []) for (const t of spread(count, m - (count * step) / 2, m + (count * step) / 2)) { if (h.frame) f.slab(h.frame, t - ww / 2 - 0.25, t + ww / 2 + 0.25, z0 - 0.25, z1 + 0.25, 0.05, 0.1); f.window(t, z0, z1, { w: ww, out: 0.06, top: null }); }
      for (const [z, x = 0, r = 0.42] of h.eyes ?? []) for (const [m2, q2, o2] of [[edge, r + 0.18, 0.1], ["glass #3a464e", r, 0.14]]) f.fan(m2, Array.from({ length: 12 }, (_, j) => [m + x + q2 * cos((j / 12) * 2 * PI), z + q2 * sin((j / 12) * 2 * PI)]), o2);
      if (h.tip) f.lathe(edge, m, -0.2, [[h.peak, 0.25], [h.peak + 0.25, 0.32], [h.peak + 0.6, 0.12], [h.peak + 0.9, 0.04]], 8);
      if (h.scrolls) for (const [x, z] of [[0.86, 0.17], [0.6, 0.5], [0.33, 0.8]]) for (const j of [-1, 1]) f.fan(edge, Array.from({ length: 10 }, (_, q2) => [m + j * x * m + 0.42 * cos((q2 / 10) * 2 * PI), E + z * H + 0.42 * sin((q2 / 10) * 2 * PI)]), 0.16);
    } else {
      // A raised middle over the cornice, and windows in the roof.
      if (h.crown) { const { w: cw, h: ch, n: cn, round: arc } = h.crown, m = f.long / 2; f.box(wall, m, cw, E, E + ch, -3, 0.05); for (const t of spread(cn, m - cw / 2 + 0.2, m + cw / 2 - 0.2)) f.window(t, E + 0.7, E + ch - 0.6, { w: 0.95, out: 0.06, top: null }); f.box(h.trim ?? STONE, m, cw + 0.5, E + ch, E + ch + 0.3, -3.2, 0.35); const g2 = arc ? bow(m, cw + 0.3, E + ch + 0.3 + (cw + 0.3) / 2, 8).map(([t, z]) => [t, E + ch + 0.3 + (z - E - ch - 0.3) * 0.45]) : [[m - cw / 2, E + ch + 0.3], [m + cw / 2, E + ch + 0.3], [m, E + ch + 1.5]]; f.fan(wall, g2, 0.1); f.fan(wall, [...g2].reverse(), -0.4); }
      for (const t of spread(h.dormers ?? 0, 0.5, f.long - 0.5)) { f.box(roof, t, 1.5, E + 0.4, E + 2.3, -2.6, -0.35); f.panel("glass #4a565c", t - 0.5, t + 0.5, E + 0.75, E + 2, -0.31); }
    }
  });
  return k;
}

const RED = "paint #ad4a3b", FOUR = [[3.9, 5.6], [6.8, 8.6], [9.6, 11.1]];
const HOUSES = [
  { id: "w406181935", front: [[-68.5, -147.5], [-70.5, -140.5]], wall: RED, n: 3, eave: 12.6, gable: "steps", peak: 19.4, tip: true, scrolls: true, rows: [[3.9, 5.7], [7, 8.8], [10.1, 11.5]], top: [[13.5, 14.8, 2, 1, 2.3], [16, 17.2, 1]], ground: 3.2, base: "paint #a34a3a", stones: "stone #c4b594", trim: "stone #b3a68a", irons: [6.3, 9.4, 12], stacks: [[-2.4, 5], [-2.4, 8]], door: 1 },
  { id: "w406181936", front: [[-70.5, -140.5], [-73, -134.5]], wall: "paint #d28a48", n: 2, eave: 12, gable: "neck", peak: 17.2, rows: [[3.9, 5.7], [7, 8.7], [9.9, 11.1]], top: [[13, 14.2, 1]], eyes: [[15.8]], ground: 3.2, base: "paint #c07c42", trim: "stone #d0b98f", irons: [6.3], awning: "paint #b5622e", stacks: [[2, 6]] },
  { id: "w41078586", front: [[-73.5, -132.5], [-76, -125.5]], wall: "paint #d2ac5c", n: 3, eave: 12.4, rows: FOUR.map(([a, b]) => [a, b]), attic: 2.8, crown: { w: 4.4, h: 2.8, n: 2 }, ground: 3.2, base: "paint #bb9850", trim: "stone #c9b27c", awning: "paint #7e2f32" },
  { id: "w1097711786", front: [[-76, -125.5], [-78.5, -118]], wall: "paint #dba877", n: 3, eave: 14.2, rows: [[3.9, 5.5], [6.5, 8.2], [9.1, 10.6], [11.7, 13.1, { arch: true }]], attic: 2.2, crown: { w: 3, h: 1, n: 0, round: true }, ground: 3.2, base: "stone #8d8172", trim: "stone #c8b89a", roof: "copper #5d7468" },
  { id: "w1097711779", front: [[-65.5, -156.5], [-67.5, -150]], wall: "paint #5b6a5a", n: 3, eave: 12.4, gable: "round", peak: 16.6, rows: [[3.8, 5.8], [7, 8.9], [10.1, 11.4]], top: [[13.2, 14.3, 2, 0.95, 2.2]], eyes: [[15.4]], frame: "paint #d9d2c3", ground: 3.1, base: "paint #6a6a5c", trim: "paint #d9d2c3", awning: "paint #cdbf9f" },
  { id: "w41078582", front: [[-58.5, -170.5], [-65.5, -156.5]], wall: "paint #b0604a", n: 6, eave: 13.4, rows: [[3.7, 5.6, { top: "gable" }], [6.9, 8.6], [9.8, 11.3]], bands: [6, 11.9], attic: 3, dormers: 5, ground: 3.2, base: "stone #8f8a78", trim: "stone #a89d84" },
  { id: "w1097711774", front: [[-52, -154.5], [-59.5, -159]], wall: "paint #d6b06c", n: 3, eave: 15.6, rows: [[4, 5.9], [7.2, 9], [10.2, 11.9], [13, 14.3]], bands: [3.3], ground: 3.2, base: "stone #a5987f", trim: "stone #b1a285", attic: 2.4, awning: "paint #b9a988" },
  { id: "w1097711773", front: [[-30, -142], [-52, -154.5]], wall: "paint #d9b777", n: 9, eave: 15.6, rows: [[4, 5.9, { top: "hood" }], [7.2, 9], [10.2, 11.9], [13, 14.3]], bands: [3.3], ground: 3.2, base: "stone #a5987f", trim: "stone #b1a285", attic: 2.4, dormers: 4, door: 4, shops: 9, awning: "paint #b9a988", roof: "metal #7b3a35" },
  { id: "w170139121", front: [[-16, -124.5], [-15.5, -136.5]], wall: "paint #8d979c", n: 4, eave: 13.4, gable: "double", peak: 21.4, ridge: 18.6, rows: [[4.1, 6.1], [7.4, 9.3], [10.5, 11.8]], top: [[14.2, 15.8, 3, 1.2, 2.6]], eyes: [[17, 2.6, 0.34], [17, -2.6, 0.34], [19.5, 0, 0.5]], pilasters: 4, white: "paint #dcd8ce", ground: 3.4, base: "stone #a89f8d", trim: "paint #dcd8ce", door: 2, shops: 5 },
  { id: "w41079301", front: [[-16.5, -137], [-25.5, -140]], wall: "paint #ab8a4b", n: 3, eave: 15, rows: [[4, 5.7], [6.9, 8.6], [9.7, 11.3], [12.6, 13.6]], bands: [11.9], attic: 3, dormers: 3, ground: 3.2, base: "stone #8c7d5f", trim: "stone #a08d62", sash: "paint #5f6b5c" },
  { id: "w1097711767", front: [[-17.5, -89], [-16, -119.5]], wall: "paint #cf7f3e", n: 10, eave: 13.6, rows: [[0.9, 2.5], [4.2, 6.1], [7.3, 9.1], [10.3, 12]], bands: [3.3], ground: 0.8, base: "stone #857a67", trim: "stone #a89d84", sash: "paint #4b5148", attic: 2, w: 1.2 },
];

/** Rows of houses share one model, because the map keeps only about ten detailed models open at once. The first id is the one the model is found by. */
const ROWS = [
  { id: "stortorget-west", name: "Schantzska and Seyfridtzska huset and their neighbors", houses: ["w406181935", "w406181936", "w41078586", "w1097711786", "w1097711779", "w41078582"] },
  { id: "stortorget-south", name: "Stortorget 5–9", houses: ["w1097711773", "w1097711774", "w41079301"] },
  { id: "grillska-huset", name: "Grillska huset", houses: ["w170139121"] },
  { id: "stortorget-1", name: "Stortorget 1", houses: ["w1097711767"] },
];

// ---------------------------------------------------------------- the Stock Exchange, with the Nobel Prize Museum
async function exchange() {
  const PINK = "paint #dba989", SAND = "stone #cbb68d", BLOCKS = "ashlar #c9b48a", FOOT = "ashlar #a98f7a", DARK = "copper #33443f";
  const k = kit({ o: [-53, -100], u: [0.9655, 0.2605], trim: SAND, pane: "glass #38434a", bars: "paint #54605a" }), { s, P, front, land } = k, E = 13.4, z = land(0, -18), rect = (u0, u1, v0, v1, y) => [P(u0, v0, y), P(u1, v0, y), P(u1, v1, y), P(u0, v1, y)];
  const ring = [[-22.2, -13.2], [-21.4, -14.3], [-20.2, -14.7], [25.4, -14.7], [26.8, -14.2], [27.5, -13], [29.9, 18.8], [28.3, 20.2], [-24, 19.4], [-25.6, 18.3]], hub = [2, 2];
  const wins = (f, n, t0, t1, o = 0) => { for (const t of spread(n, t0, t1)) { f.arch(SAND, t, 2.7, z + 0.9, z + 5.5, o + 0.32); f.window(t, z + 1.3, z + 5, { w: 2, arch: true, out: o + 0.3, top: null }); f.window(t, 8, 11.2, { w: 1.55, out: o, top: "hood" }); } };
  ring.forEach((p, i) => { const f = front(p, ring[(i + 1) % ring.length]), L = f.long; f.panel(PINK, 0, L, 6, E); f.slab(BLOCKS, 0, L, BASE - 1.5, 6.1, 0, 0.28); f.slab(FOOT, 0, L, BASE - 1.5, z + 0.9, 0, 0.45); f.slab(SAND, 0, L, 6.1, 6.6, 0, 0.5); f.slab(SAND, 0, L, 12.3, 12.8, 0, 0.35); f.slab(SAND, 0, L, 12.8, E, 0, 0.95); if (L > 5) f.railing(0, L, E, 1.5, spread(round(L / 5), 0, L), { out: 0.2 }); if (L > 5 && i !== 2) wins(f, round(L / 4.6), 2, L - 2); if (L < 4 && L > 1) f.panel(SAND, 0, L, 6.6, 12.3, 0.1); });
  const S = front([-20.2, -14.7], [25.4, -14.7]), c = 22.8;
  for (const j of [-1, 1]) { const lo = j < 0 ? 0.8 : c + 9.2, hi = j < 0 ? c - 9.2 : S.long - 0.8; wins(S, 3, j < 0 ? lo + 4 : lo, j < 0 ? hi : hi - 4); const e = j < 0 ? 2.8 : S.long - 2.8; S.arch(SAND, e, 2.4, z + 0.9, z + 5.3, 0.32); S.window(e, z + 1.6, z + 4.8, { w: 1.6, arch: true, out: 0.3, top: null }); S.window(e, 8, 11.2, { w: 1.6 }); for (const t of [e - 2, e + 2]) S.slab(SAND, t - 0.45, t + 0.45, 6.6, 12.3, 0, 0.3); }
  // The middle, with two floors of columns in pairs under a pediment.
  { const o = 1.2; S.slab(BLOCKS, c - 8.6, c + 8.6, BASE - 1.5, 6.1, 0, o); S.slab(PINK, c - 8.6, c + 8.6, 6.1, E, 0, o); S.slab(SAND, c - 9.2, c + 9.2, 6.1, 6.9, 0, o + 1.7); S.slab(SAND, c - 9.2, c + 9.2, 12.3, E, 0, o + 1.6);
    for (const t of [-8, -6.9, -2.8, 2.8, 6.9, 8]) { fluted(S, c + t, o + 0.85, 0.42, z + 0.6, 6.1, SAND); fluted(S, c + t, o + 0.75, 0.36, 6.9, 12.3, SAND); }
    for (const t of [-4.85, 0, 4.85]) { S.arch(SAND, c + t, 3.2, z, z + 5.2, o + 0.05); S.arch(HOLE, c + t, 2.5, z, z + 4.8, o + 0.1); S.window(c + t, 8, 11, { w: 1.6, out: o, top: "bow" }); }
    const g = [[c - 9.2, E], [c + 9.2, E], [c, 17]]; S.fan(SAND, g, o + 1.6); S.fan(PINK, [[c - 7.4, E + 0.35], [c + 7.4, E + 0.35], [c, 16.3]], o + 1.64); S.fan(SAND, Array.from({ length: 12 }, (_, i) => [c + 1 * cos((i / 12) * 2 * PI), 14.6 + 0.9 * sin((i / 12) * 2 * PI)]), o + 1.7); for (const [p, q] of [[g[1], g[2]], [g[2], g[0]]]) { s.quad(GREEN, S.at(...p, o + 1.7), S.at(...p, -4), S.at(...q, -4), S.at(...q, o + 1.7)); }
    for (const t of [-8.6, 8.6]) S.lathe(SAND, c + t, o + 0.8, [[E + 0.6, 0.5], [E + 1.1, 0.3], [E + 1.9, 0.6], [E + 2.5, 0.35], [E + 2.9, 0.1]], 8); for (let i = 0; i < 4; i++) S.slab("stone #a2958a", c - 8.4, c + 8.4, BASE - 1.5, z + 0.55 - i * 0.16, 0, o + 1.8 + i * 0.4); }
  // The green roof, and the lantern over the middle.
  s.skin(GREEN, [[E + 0.1, 1], [E + 0.6, 0.97], [17.4, 0.6], [17.9, 0.45]].map(([y, q]) => ring.map(([u, v]) => P(hub[0] + (u - hub[0]) * q, hub[1] + (v - hub[1]) * q, y))));
  const at = [2.6, -5.5], turned = (m, list, r = 8) => s.skin(m, list.map(([y, q]) => Array.from({ length: r }, (_, i) => { const g = ((i + 0.5) / r) * 2 * PI; return P(at[0] + q * cos(g), at[1] + q * sin(g), y); })));
  s.skin(DARK, [[15, 4], [18.8, 3.6], [18.9, 4], [19.2, 4]].map(([y, q]) => rect(at[0] - q, at[0] + q, at[1] - q, at[1] + q, y))); for (let i = 0; i < 4; i++) { const c4 = [[-1, -1], [1, -1], [1, 1], [-1, 1]], [p, q] = [c4[i], c4[(i + 1) % 4]].map(([a, b]) => [at[0] + a * 3.8, at[1] + b * 3.8]); s.bar(IRON, P(...p, 20.2), P(...q, 20.2), 0.1); for (let j = 0; j < 8; j++) { const u = p[0] + ((q[0] - p[0]) * j) / 8, v = p[1] + ((q[1] - p[1]) * j) / 8; s.bar(IRON, P(u, v, 19.2), P(u, v, 20.2), 0.06); } }
  turned(DARK, [[19.2, 2.5], [20.4, 2.4], [20.4, 2]]); turned("glass #45525a", [[20.4, 1.75], [24.4, 1.75]]); for (let i = 0; i < 8; i++) { const g = ((i + 0.5) / 8) * 2 * PI; s.bar(GREEN, P(at[0] + 1.95 * cos(g), at[1] + 1.95 * sin(g), 20.4), P(at[0] + 1.95 * cos(g), at[1] + 1.95 * sin(g), 24.4), 0.4); }
  turned(GREEN, [[24.3, 2.1], [24.5, 2.7], [24.9, 2.7], [25.2, 2], [26.2, 1.4], [26.6, 0.7], [27.4, 0.5], [27.6, 0.8], [27.8, 0.2]]); turned(GOLD, [[27.7, 0.15], [28, 0.4], [28.4, 0.15]], 8); s.bar(GOLD, P(...at, 28.3), P(...at, 29.6), 0.1);
  await k.save({ id: "stock-exchange", name: "Börshuset", building: "r255059", source: SELF, credit: CREDIT, notes: "Drawn in code. The outline is from OpenStreetMap, without its two small inner courtyards. Heights, windows and colors are estimated from openly licensed photos, listed in SOURCES.md. Architect: Erik Palmstedt." });
}

const asked = process.argv.slice(2);
for (const { id, name, houses } of ROWS) if (!asked.length || asked.includes(id)) {
  const first = house(HOUSES.find((q) => q.id === houses[0])); for (const h of houses.slice(1)) house(HOUSES.find((q) => q.id === h), first);
  await first.save({ id, name, building: houses[0], replaces: houses.slice(1), ...(houses.length > 1 && { houses: true }), source: SELF, credit: CREDIT, notes: "Drawn in code. Outlines are from OpenStreetMap. The heights, windows and colors of the fronts on the square are estimated from openly licensed photos, listed in SOURCES.md. The other sides are typical." });
}
if (!asked.length || asked.includes("stock-exchange")) await exchange();
