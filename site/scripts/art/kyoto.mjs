// Kyoto's landmarks, drawn from published sizes, the map's outlines and the heights of PLATEAU, the government's open 3D city model (CC BY 4.0).
// The looks come from openly licensed photos. Run with: node site/scripts/art/kyoto.mjs OUT_FOLDER [name ...]
// Then put each on the map with npm run landmark. The commands are printed.
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { BARK, DARK, GILT, GOLD, PALE, RED, RIDGE, STONE, WHITE, WOOD, balcony, frame, gate, hall, hoop, pagoda, put, slopes, temple, torii } from "./japan-halls.mjs";
import { glb, mix, rect, round, shape } from "./tools.mjs";
import { groundFrom } from "../../../packages/opencities/src/builder/bridges.mjs";

const { PI, cos, sin, max, abs } = Math;

/** The map's own ground around a spot, in meters above it. */
function groundAt(at) {
  const folder = "places/jp/kyoto", read = (f) => JSON.parse(readFileSync(join(folder, f), "utf8")), { center } = read("place.json"), up = groundFrom(read("scene.json").hills), x0 = (at[1] - center[1]) * 111320 * cos((center[0] * PI) / 180), y0 = (at[0] - center[0]) * 111320, foot = up([x0 * 2, y0 * 2]);
  return (x, y) => up([(x0 + x) * 2, (y0 + y) * 2]) - foot;
}
const MODELS = {
  "to-ji-pagoda"() {
    // The city's model gives the eaves of the top roof at 36 m, its ends at 40.5 m and the spire at 55 m.
    const s = pagoda({ base: [14.5, 1.7], floors: [[9.4, 20.4, 9.8], [16.4, 19.9, 9.1], [23.1, 19.5, 8.5], [29.6, 19.1, 7.9], [35.9, 18.7, 7.3]], top: 40.6, total: 55 });
    return { s: s.turn(0), at: [34.979872, 135.748723] };
  },
  "yasaka-pagoda"() {
    const s = pagoda({ base: [9.5, 0.9], floors: [[7.4, 13, 6.4], [14, 12.6, 6], [20.6, 12.2, 5.6], [27, 11.8, 5.2], [33.2, 11.4, 4.8]], top: 37.4, total: 46, wall: "paint #cfc4ae" });
    return { s: s.turn(0), at: [34.99857, 135.77926] };
  },
  "kinkaku-ji"() {
    const s = shape(), gold = GOLD, w = 11.7, d = 9;
    // The stone bank by the pond, which goes on below the water, and the lowest floor of plain wood and plaster.
    s.skin("stone #c4bfb2", [rect(0.3, 0, 16.4, 13.4, -2), rect(0.3, 0, 16, 13, 0.55)]);
    s.box(DARK, 0, 0, w + 2.4, d + 2.2, 0.75, 1.0); for (let i = 0; i <= 7; i++) for (const e of [1, -1]) s.box(DARK, (i / 7 - 0.5) * (w + 2.2), e * (d / 2 + 1), 0.16, 0.16, 0.5, 0.8);
    hoop(s, WOOD, w + 2.3, d + 2.1, 1.75, 0.09); hoop(s, WOOD, w + 2.3, d + 2.1, 1.4, 0.07);
    for (let i = 0; i <= 8; i++) for (const e of [1, -1]) s.box(WOOD, (i / 8 - 0.5) * (w + 2.3), e * (d / 2 + 1.05), 0.1, 0.1, 1, 1.85);
    // An open porch faces the pond. Behind it stand dark rooms, with white plaster on the east and the north.
    s.box("paint #241c17", 0, -1.1, w - 0.4, d - 2.6, 1, 3.6);
    for (let i = 0; i <= 5; i++) { s.box(WOOD, (i / 5 - 0.5) * w, d / 2, 0.22, 0.22, 1, 3.85); s.box(WOOD, (i / 5 - 0.5) * w, -d / 2, 0.22, 0.22, 1, 3.85); }
    for (let i = 1; i < 4; i++) for (const e of [1, -1]) s.box(WOOD, (e * w) / 2, (i / 4 - 0.5) * d, 0.22, 0.22, 1, 3.85);
    s.box("paint #5a2f24", 0, d / 2 - 0.15, w * 0.96, 0.08, 1.05, 1.75);
    for (const z of [-3.35, -1.15]) s.box(WHITE, w / 2 - 0.12, z, 0.14, 2, 1.25, 3.2); s.box("paint #3f2b1f", w / 2 - 0.12, 1.1, 0.14, 2, 1, 3.2);
    for (let i = 0; i < 5; i++) s.box(WHITE, ((i + 0.5) / 5 - 0.5) * w, -d / 2 + 0.05, w / 5 - 0.35, 0.14, 1.9, 3.2);
    for (const z of [-3.35, -1.15]) s.box(WHITE, -w / 2 + 0.12, z, 0.14, 2, 1.25, 3.2);
    // White panels in dark wood, right under the gold.
    s.box(WHITE, 0, 0, w + 0.06, d + 0.06, 3.42, 3.75); hoop(s, DARK, w, d, 3.36, 0.24, 0.16); hoop(s, DARK, w, d, 3.86, 0.3, 0.2);
    for (let i = 0; i <= 10; i++) for (const e of [1, -1]) s.bar(DARK, [(i / 10 - 0.5) * w, 3.78, e * (d / 2 - 0.1)], [(i / 10 - 0.5) * w, 3.78, e * (d / 2 + 1)], 0.18);
    for (let i = 0; i <= 8; i++) for (const e of [1, -1]) s.bar(DARK, [e * (w / 2 - 0.1), 3.78, (i / 8 - 0.5) * d], [e * (w / 2 + 1), 3.78, (i / 8 - 0.5) * d], 0.18);
    // The second floor, all in gold.
    balcony(s, gold, w + 2.2, d + 2.2, 4.2, { tall: 0.8, gap: 1.15, thick: 0.1 });
    s.box(gold, 0.9, -0.5, w - 1.8, d - 1, 4.2, 6.7); s.box(gold, 0, -1.6, w, d - 3.2, 4.2, 6.7);
    for (let i = 0; i <= 5; i++) for (const e of [1, -1]) s.box(GILT, (i / 5 - 0.5) * w, (e * d) / 2, 0.2, 0.2, 4.2, 6.7);
    for (let i = 1; i < 4; i++) for (const e of [1, -1]) s.box(GILT, (e * w) / 2, (i / 4 - 0.5) * d, 0.2, 0.2, 4.2, 6.7);
    hoop(s, GILT, w, d, 6.55, 0.2, 0.26); hoop(s, GILT, w - 1.6, d - 0.9, 5.2, 0.1);
    for (const x of [-3.9, 1.5]) for (let i = 0; i < 6; i++) s.box(GILT, x + i * 0.3, d / 2 - 0.93, 0.07, 0.08, 4.9, 6.1);
    slopes(s, [16.6, 13.8], [8.6, 8.2], 7.05, 8.25, { top: BARK, under: gold, body: [w, d], deep: 0.55, lift: 0.55, thick: 0.3, sag: 1.3 });
    // The third floor, one square room with bell-shaped windows.
    const y = 8.45, b = 5.9;
    s.box(gold, 0, 0, 7.9, 7.9, 7.9, y); balcony(s, gold, 7.9, 7.9, y, { tall: 0.8, gap: 1.05, thick: 0.1 });
    s.box(gold, 0, 0, b, b, y, 10.7); hoop(s, GILT, b, b, 10.45, 0.18, 0.24);
    for (let k = 0; k < 4; k++) {
      const wall = shape(), z = b / 2 + 0.04;
      for (const x of [-1.95, 1.95]) { const p = [[-0.42, 0], [0.42, 0], [0.42, 0.75], [0.27, 1.05], [0, 1.2], [-0.27, 1.05], [-0.42, 0.75]].map(([u, v]) => [x + u, y + 0.35 + v, z]); for (let i = 1; i + 1 < p.length; i++) wall.tri("paint #f1e6c4", p[0], p[i], p[i + 1]); p.forEach((q, i) => wall.bar(GILT, q, p[(i + 1) % p.length], 0.09)); }
      for (let i = 0; i <= 4; i++) wall.box(GILT, -0.95 + i * 0.475, z, 0.07, 0.07, y, y + 1.75);
      for (const x of [-b / 2, -1.05, 1.05]) wall.box(GILT, x, z, 0.16, 0.12, y, 10.7);
      if (!k) wall.box("paint #4c2f1f", 0, z + 0.25, 0.42, 0.1, 10.2, 10.8);
      put(s, wall, { turn: k * 90 });
    }
    slopes(s, [10.3, 10.3], [0.9, 0.9], 10.95, 12.5, { top: BARK, under: gold, body: [b, b], deep: 0.5, lift: 0.6, thick: 0.28, sag: 1.45, steps: 8, cap: true });
    // The phoenix on its pedestal.
    s.box(gold, 0, 0, 1.15, 1.15, 12.4, 12.62); s.box(gold, 0, 0, 0.85, 0.85, 12.62, 12.85);
    for (const e of [-0.1, 0.1]) s.bar(gold, [e, 12.85, 0], [e, 13.25, 0], 0.05);
    s.skin(gold, [[0.05, 13.2], [0.18, 13.35], [0.17, 13.55], [0.07, 13.72], [0.05, 13.95]].map(([r, h], i) => round(r, h, 8, 0, [0, 0, 0.08, 0.2, 0.26][i]))); s.bar(gold, [0, 13.95, 0.26], [0, 13.92, 0.48], 0.07);
    for (const e of [1, -1]) { s.tri(gold, [e * 0.12, 13.35, 0.05], [e * 0.75, 13.95, -0.1], [e * 0.15, 13.6, -0.1]); s.tri(gold, [e * 0.15, 13.6, -0.1], [e * 0.75, 13.95, -0.1], [e * 0.12, 13.35, 0.05]); }
    for (const e of [-0.15, 0, 0.15]) s.bar(gold, [e * 0.4, 13.35, -0.12], [e * 2, 14 - abs(e), -0.6], 0.08);
    // The small fishing porch over the water, on the west.
    const porch = shape(); porch.box(DARK, 0, 0, 5, 2.6, 0.75, 1); for (const x of [-2.2, 0, 2.2]) for (const z of [-1.1, 1.1]) porch.box(WOOD, x, z, 0.18, 0.18, -2, 3.2);
    hoop(porch, WOOD, 4.6, 2.4, 1.6, 0.08); hall(porch, 6, 4.2, 3.4, 4.7, { top: BARK, ridge: BARK, face: WOOD, ridgeWide: 0.25, lift: 0.2, thick: 0.18, deep: 0.3, body: [4.6, 2.4] });
    put(s, porch, { x: -9, z: -0.6 });
    return { s: s.turn(-2.3), at: [35.039511, 135.728454] };
  },
  "kiyomizu-dera"() {
    // The height counts from the hall's own floor. Its south half and the stage stand on tall posts down the slope.
    const s = shape(), deep = -16, bark = BARK, hallAt = [5.3, -8.4];
    s.box(STONE, 5.3, -12, 38, 24, -9, 0.1);
    const walls = shape(); frame(walls, 30, 22, 0.6, 6, 9, 6, { wall: "paint #30241c", post: WOOD, thick: 0.55, rail: 0.35 }); put(s, walls, { x: hallAt[0], z: hallAt[1] });
    s.box(PALE, 5.3, -6.7, 36, 31.4, 0.2, 0.6);
    const roof = shape(), end = slopes(roof, [38.4, 32], [15.6, 1], 7, 17.6, { top: bark, under: WOOD, body: [30, 22], deep: 1.3, lift: 1.3, thick: 0.75, sag: 1.3, steps: 10, side: 14 });
    roof.skin(bark, [end, end.map((p) => [p[0], p[1] + 0.1, p[2] * 0.3])]); roof.bar(RIDGE, [-8.2, 18, 0], [8.2, 18, 0], 1, 1.3); for (const e of [1, -1]) roof.bar(RIDGE, [e * 8.1, 18, 0], [e * 8.7, 19.1, 0], 0.7);
    put(s, roof, { x: hallAt[0], z: hallAt[1] });
    // A lower roof on the west, and two wings with gables toward the valley.
    const side = shape(); slopes(side, [9, 15], [2, 13], 5, 7.4, { top: bark, under: WOOD, body: [6, 12], deep: 0.8, lift: 0.4, thick: 0.45, cap: true }); frame(side, 6, 12, 0.6, 4.4, 2, 4, { wall: "paint #30241c", thick: 0.4 }); put(s, side, { x: -15.4, z: -2.8 });
    for (const x of [18.5, -8.1]) {
      const wing = shape(); hall(wing, 19, 12.4, 5.3, 10.4, { gable: 0.76, deepGable: 0.62, share: 0.3, face: WOOD, top: bark, ridgeWide: 0.6, under: WOOD, body: [15, 8.6], deep: 0.9, lift: 0.7, thick: 0.6 });
      put(s, wing, { turn: 90, x, z: 4.2 });
      const room = shape(); frame(room, 9, 9, 0.6, 4.6, 3, 3, { open: true, thick: 0.45 }); balcony(room, PALE, 10.8, 10.8, 0.6, { tall: 0.95, gap: 1.5, thick: 0.16 }); put(s, room, { x, z: 7 });
    }
    // The stage. Its boards slope a little, and its rail has bronze caps.
    const w = 15.8, x0 = 5.2, z1 = 17.7, z0 = 6;
    s.box(PALE, x0, (z0 + z1) / 2, w, z1 - z0, -0.25, 0.35); s.box("paint #a58d6c", x0, (z0 + z1) / 2, w - 0.3, z1 - z0 - 0.3, 0.35, 0.4);
    for (const y of [0.85, 1.35]) { s.bar(PALE, [x0 - w / 2, y, z1 - 0.15], [x0 + w / 2, y, z1 - 0.15], 0.16); for (const e of [1, -1]) s.bar(PALE, [x0 + e * (w / 2 - 0.1), y, 12.6], [x0 + e * (w / 2 - 0.1), y, z1], 0.16); }
    for (let i = 0; i <= 8; i++) s.box(PALE, x0 + (i / 8 - 0.5) * (w - 0.3), z1 - 0.15, 0.2, 0.2, 0.35, 1.55);
    for (const e of [1, -1]) s.skin("metal #5f7f72", [round(0.17, 1.5, 8, x0 + e * (w / 2 - 0.15), z1 - 0.15), round(0.2, 1.8, 8, x0 + e * (w / 2 - 0.15), z1 - 0.15), round(0.03, 2.15, 8, x0 + e * (w / 2 - 0.15), z1 - 0.15)]);
    // The grid of posts and beams under the stage and the wings, held together without nails.
    const grid = (xs, zs, step) => {
      for (const x of xs) for (const z of zs) s.box(WOOD, x, z, 0.62, 0.62, deep, 0);
      for (let y = -1.3; y > deep; y -= step) { for (const z of zs) s.bar(PALE, [xs[0] - 0.7, y, z], [xs.at(-1) + 0.7, y, z], 0.26, 0.42); for (const x of xs) s.bar(PALE, [x, y - 0.42, zs[0] - 0.7], [x, y - 0.42, zs.at(-1) + 0.7], 0.26, 0.42); }
    };
    grid([-1.9, 1.65, 5.2, 8.75, 12.3], [1.5, 5.4, 9.3, 13.2, 17], 2.3);
    for (const x of [18.5, -8.1]) grid([x - 4.4, x, x + 4.4], [2.6, 7, 11.6], 2.3);
    return { s: s.turn(9.6), at: [34.994769, 135.784957] };
  },
  "ninomaru-palace"() {
    // Sizes of the roofs from the city's own 3D model. Meters east and north of one spot, along the palace's walls.
    const s = shape(), LOW = "paint #6a4c35";
    const room = (x0, x1, y0, y1, eave, top, { along: ew = false, gable, deepGable, share, inset = 2.3, bays = 3.4, ...more } = {}) => {
      const part = shape(), w = x1 - x0, d = y1 - y0, [long, deep] = ew ? [w, d] : [d, w];
      s.box(STONE, (x0 + x1) / 2, -(y0 + y1) / 2, w - inset, d - inset, 0, 0.7);
      frame(part, long - inset * 2, deep - inset * 2, 0.7, eave - 0.9, Math.round((long - inset * 2) / bays), Math.round((deep - inset * 2) / bays), { wall: WHITE, low: LOW, rail: 0.62, thick: 0.32 });
      hall(part, long, deep, eave, top, { gable, deepGable, share, face: "paint #5a4030", body: [long - inset * 2, deep - inset * 2], deep: 0.5, lift: 0.7, thick: 0.45, ridgeWide: 0.9, ...more });
      // Gold on the gable's boards.
      const g = (long * (gable ?? 0.62)) / 2 + max(0.4, long * 0.02) + 0.12; for (const e of [1, -1]) { part.box(GOLD, e * g, 0, 0.12, 0.8, top - 1.5, top - 0.5); for (const f of [1, -1]) part.box(GOLD, e * g, f * deep * (deepGable ?? 0.6) * 0.33, 0.12, 0.6, mix(eave, top, (share ?? 0.4) + 0.12), mix(eave, top, (share ?? 0.4) + 0.12) + 0.6); }
      put(s, part, { turn: ew ? 0 : 90, x: (x0 + x1) / 2, z: -(y0 + y1) / 2 });
    };
    room(41, 77.5, -62.5, -23.5, 7.2, 19, { gable: 0.69, deepGable: 0.8, share: 0.33 }); // Tozamurai, the guards' rooms
    room(25, 53, -43, -25, 7.6, 14, { along: true, gable: 0.8, deepGable: 0.62, share: 0.36 }); // Shikidai
    room(-5, 28, -39.5, -5, 7.2, 17, { gable: 0.74, deepGable: 0.8, share: 0.36 }); // Ohiroma, the great hall
    room(-4.5, 7, -9, 14, 6.2, 9.4, { gable: 0.85, deepGable: 0.7, share: 0.3, inset: 1.5 }); // Sotetsu-no-ma
    room(-32, 1, 5, 31, 6.4, 15, { along: true, gable: 0.74, deepGable: 0.68, share: 0.25 }); // Kuro-shoin
    room(-31.5, -11, 40, 62, 6.4, 12, { gable: 0.66, deepGable: 0.78, share: 0.16 }); // Shiro-shoin
    room(-15, -7, 29, 46, 5, 7.4, { gable: 0.9, deepGable: 0.7, share: 0.3, inset: 1 });
    // The carriage porch, with its curved gable and carved, painted panels.
    const porch = shape(), curve = (x) => 6.4 + 2.6 * cos((x / 6) * PI * 0.5) ** 2 + 0.5 * abs(x / 6) ** 3, n = 16;
    for (let i = 0; i < n; i++) { const a = mix(-6, 6, i / n), b = mix(-6, 6, (i + 1) / n), p = [[a, curve(a), 6], [b, curve(b), 6], [b, curve(b), -6], [a, curve(a), -6]]; porch.quad(BARK, ...p); porch.quad(WOOD, ...p.map(([x, y, z]) => [x, y - 0.55, z]).reverse()); for (const [z, f] of [[6, 1], [-6, 0]]) { const q = [[a, curve(a) - 0.55, z], [b, curve(b) - 0.55, z], [b, curve(b), z], [a, curve(a), z]]; porch.quad(WOOD, ...(f ? q : q.reverse())); } if (abs(a + b) < 9) { const q = [[a, 5.2, 5.2], [b, 5.2, 5.2], [b, curve(b) - 0.5, 5.2], [a, curve(a) - 0.5, 5.2]]; porch.quad("paint #7d6a45", ...q); } }
    for (const e of [1, -1]) porch.quad(WOOD, ...[[e * 6, curve(6) - 0.55, 6], [e * 6, curve(6) - 0.55, -6], [e * 6, curve(6), -6], [e * 6, curve(6), 6]].slice()[e > 0 ? "slice" : "reverse"]());
    for (const x of [-4.4, 4.4]) for (const z of [-4, 0, 4.4]) porch.box(WOOD, x, z, 0.45, 0.45, 0, 6.2); porch.bar(WOOD, [-4.8, 5.2, 4.6], [4.8, 5.2, 4.6], 0.4, 0.6); porch.box(GOLD, 0, 6.1, 1, 0.12, 7.4, 8.1); porch.box(STONE, 0, 0, 10, 10, 0, 0.5);
    put(s, porch, { x: 69, z: 65.5 });
    return { s: s.turn(2.8), at: [35.0137, 135.7496] };
  },
  "kyoto-tower"() {
    // It stands on the roof of the hotel, a shape of its own. The widths are from the city's own 3D model.
    const s = shape(), W = "lamp #eceae4", O = "lamp #d2492a", n = 32, lathe = (list) => { for (let i = 0; i + 1 < list.length; i++) s.skin(list[i][2], [round(list[i][0], list[i][1], n), round(list[i + 1][0], list[i + 1][1], n)], { cap: i + 2 === list.length, base: !i }); };
    const ring = (m, r, y, wide) => { const p = round(r, y, n); p.forEach((q, i) => s.bar(m, q, p[(i + 1) % n], wide)); };
    // A round base, and the glass bowl under the white shaft.
    lathe([[11.2, 30.8, "concrete #b9b6ae"], [11.2, 31.6, "glass #6d7f86"], [11.2, 34.4, "concrete #b9b6ae"], [11.6, 35.2, "concrete #b9b6ae"], [7.4, 36, "paint #8a6a3c"], [7.6, 37.4, "glass #3a4447"], [10.4, 40.6, "glass #3a4447"], [12.6, 45.6, "paint #a5622f"], [12.7, 46.2, "concrete #9d9a92"], [5.4, 46.6, W]]);
    for (let i = 0; i < 36; i++) { const a = (i / 36) * 2 * PI, at = (r, y) => [r * cos(a), y, r * sin(a)]; s.bar("paint #6f5c40", at(7.7, 37.4), at(10.5, 40.6), 0.13); s.bar("paint #6f5c40", at(10.5, 40.6), at(12.7, 45.6), 0.13); }
    for (const [r, y] of [[9.1, 39], [10.5, 40.6], [11.2, 42.2], [11.95, 43.9]]) ring("paint #6f5c40", r, y, 0.12);
    lathe([[5.4, 46.4, W], [4.7, 50, W], [4, 55, W], [3.5, 62, W], [3.1, 74, W], [2.9, 97, W]]);
    // The deck, with red hoops all around it.
    lathe([[3, 96.5, O], [7, 98.4, "glass #40525c"], [7.2, 100.4, W], [8, 100.8, W], [8, 101.3, "glass #40525c"], [7.2, 103.2, W], [6.4, 104.1, W], [3.2, 104.9, W]]);
    for (let i = 0; i < 24; i++) { const a = (i / 24) * 2 * PI, p = [[4, 97.2], [7.4, 98.2], [9.2, 99.8], [9.6, 101.4], [9, 103], [7.6, 104.3], [6, 104.9], [3.4, 105.2]].map(([r, y]) => [r * cos(a), y, r * sin(a)]); for (let k = 0; k + 1 < p.length; k++) s.bar(O, p[k], p[k + 1], 0.24); }
    for (const [r, y] of [[7.4, 98.2], [9.2, 99.8], [9.6, 101.4], [9, 103]]) ring(O, r, y, 0.2);
    lathe([[2.9, 104.5, W], [2.9, 110.6, W], [1.5, 110.9, O], [1.5, 115, W], [1.4, 121.2, O], [0.9, 121.8, O], [0.25, 122.6, W], [0.2, 127, O], [0.12, 131, O]]); ring(O, 2.9, 110.9, 0.2);
    return { s, at: [34.987554, 135.75933] };
  },
  "kyoto-tower-hotel"() {
    const s = shape(), plan = [[-34.3, 23.1], [18.7, 23.2], [18.8, 10.7], [18.8, -14.7], [12.2, -21.1], [-34.2, -21.2]].reverse(), at = (k, y) => plan.map(([x, north]) => { const c = [-7.7, 1], f = [x - c[0], north - c[1]], l = Math.hypot(...f); return [x - (f[0] / l) * k, y, -(north - (f[1] / l) * k)]; }).reverse();
    const band = (m, y0, y1, k) => s.skin(m, [at(k, y0), at(k, y1)], { base: true });
    band("stone #8d857b", 0, 5.6, 0.9); band("paint #ded9cf", 5.4, 6.3, -0.2);
    for (let i = 0; i < 7; i++) { const y = 6.3 + i * 3.5; band("glass #6f9396", y, y + 2.9, 1.1); band(i ? "paint #5b4a45" : "paint #ded9cf", y + 2.9, y + 3.5, -0.2); }
    band("concrete #b7b3aa", 30.7, 30.8, 0); s.box("concrete #aeb1b1", -26, -6, 13, 12, 30.8, 37); s.box("glass #59686d", -19, -9, 9, 10, 30.8, 39);
    return { s, at: [34.987512, 135.75941] };
  },
  "kiyomizu-dera-pagoda"() { return { s: pagoda({ base: [8.6, 1], floors: [[7.2, 13, 5.8], [12.8, 12.2, 5.2], [18.4, 11.4, 4.6]], top: 22.3, total: 30, wood: RED, wall: "paint #d9cdb4", under: RED, rail: RED }).turn(-19.4), at: [34.995063, 135.783837] }; },
  "ninna-ji-pagoda"() { return { s: pagoda({ base: [8.6, 0.9], floors: [[6, 12.6, 6], [10.8, 12.3, 5.7], [15.4, 12, 5.4], [19.9, 11.7, 5.1], [24.2, 11.4, 4.8]], top: 27.4, total: 36 }), at: [35.030291, 135.714318] }; },
  // Sizes of these halls are from the city's own 3D model.
  "to-ji-golden-hall"() { return { s: temple({ size: [38, 22.6], eave: 17.6, top: 24.6, gable: 0.8, deepGable: 0.68, share: 0.34, lower: [10.8, [44.5, 29], 13.6], inset: 3.2 }), at: [34.980356, 135.747702] }; },
  "to-ji-lecture-hall"() { return { s: temple({ size: [46, 26.4], eave: 7.6, top: 17.4, gable: 0.72, share: 0.24, inset: 4 }), at: [34.980757, 135.747693] }; },
  "higashi-hongan-ji-founders-hall"() { return { s: temple({ size: [71, 53], eave: 21, top: 37, gable: 0.74, deepGable: 0.72, share: 0.34, lower: [12.4, [77, 60], 16.6], inset: 6, floor: 2.6, bays: 5.2, porch: [26, 9, 9.6] }).turn(90), at: [34.991005, 135.758497] }; },
  "higashi-hongan-ji-amida-hall"() { return { s: temple({ size: [54, 50], eave: 12.6, top: 23.8, gable: 0.76, deepGable: 0.8, share: 0.2, inset: 6, floor: 2.2, porch: [16, 8, 8.6] }).turn(90), at: [34.990282, 135.758448] }; },
  "higashi-hongan-ji-gate"() { return { s: gate({ w: 22, d: 9, lower: [33, 24], first: 11, upper: [31, 24], second: 20.4, top: 28.4 }).turn(90), at: [34.991001, 135.759424] }; },
  "nishi-hongan-ji-founders-hall"() { return { s: temple({ size: [69, 53], eave: 11.6, top: 29.6, gable: 0.76, deepGable: 0.7, share: 0.2, inset: 5.6, floor: 2, bays: 4.8, porch: [24, 7, 7.6] }).turn(90), at: [34.991396, 135.751722] }; },
  "nishi-hongan-ji-amida-hall"() { return { s: temple({ size: [52, 48], eave: 10.6, top: 26.2, gable: 0.74, deepGable: 0.72, share: 0.18, inset: 5.4, floor: 1.8, porch: [15, 6, 7.2] }).turn(90), at: [34.992157, 135.751695] }; },
  "chion-in-main-hall"() { return { s: temple({ size: [58, 48], eave: 10, top: 26.6, gable: 0.7, deepGable: 0.7, share: 0.26, inset: 5.6, floor: 2, porch: [16, 6, 7] }).turn(-4), at: [35.005223, 135.783381] }; },
  "fushimi-inari-gate"() {
    // The gate faces west, with a great torii in front of it.
    const s = shape(), g = gate({ w: 10.6, d: 5.4, first: 5.6, upper: [17.4, 11.6], second: 9.7, top: 14.6, post: RED, rail: RED, bays: 3, roof: BARK, face: "paint #efe6d6", gable: 0.7 }); put(s, g, { turn: 90 });
    for (const e of [1, -1]) { const p = shape(); frame(p, 6.6, 3.6, 0.4, 3.6, 3, 1, { post: RED, wall: WHITE, thick: 0.28 }); hall(p, 8, 6, 4, 6.3, { gable: 0.98, deepGable: 0.98, share: 0.05, top: BARK, under: RED, face: WHITE, ridgeWide: 0.35, body: [6.6, 3.6], deep: 0.4, lift: 0.1, thick: 0.25 }); put(s, p, { turn: 90, x: e > 0 ? -1.6 : 0.7, z: -e * 10.9 }); }
    for (let i = 0; i < 6; i++) s.box(STONE, -5.4 - i * 0.7, 0, 1.4, 12, -2.4, 0.42 - i * 0.28);
    torii(s, [-29.8, -1.6, 0], 9, 9.6, { turn: PI / 2, deep: 2 });
    return { s: s.turn(-3.3), at: [34.967132, 135.772652] };
  },
  "fushimi-inari-main-hall"() {
    const s = shape(), worship = shape(), main = shape();
    // The hall of worship, with a curved gable to the west, and the main hall behind it with a long roof.
    frame(worship, 15, 9, 0.8, 5, 5, 3, { post: RED, wall: "paint #4a3428", low: RED, thick: 0.35 }); worship.skin(STONE, [rect(0, 0, 18, 12, -1.5), rect(0, 0, 18, 12, 0.8)]);
    hall(worship, 21.5, 14, 5.8, 10.6, { gable: 0.72, top: BARK, under: RED, face: WHITE, ridgeWide: 0.5, body: [15, 9], deep: 0.7, lift: 0.6 }); put(s, worship, { turn: 90, x: -14.4 });
    const n = 14, arc = (x) => 5.6 + 2.2 * cos((x / 4.4) * PI * 0.5) ** 2 + 0.4 * abs(x / 4.4) ** 3, ark = shape(); for (let i = 0; i < n; i++) { const a = mix(-4.4, 4.4, i / n), b = mix(-4.4, 4.4, (i + 1) / n), p = [[a, arc(a), 3], [b, arc(b), 3], [b, arc(b) + 0.6, -5], [a, arc(a) + 0.6, -5]]; ark.quad(BARK, ...p); ark.quad(RED, ...p.map(([x, y, z]) => [x, y - 0.4, z]).reverse()); ark.quad(GOLD, [a, arc(a) - 0.4, 3], [b, arc(b) - 0.4, 3], [b, arc(b), 3], [a, arc(a), 3]); } for (const x of [-3.4, 3.4]) ark.box(RED, x, 2, 0.4, 0.4, -1, 5.8); ark.box(RED, 0, 2, 7, 0.3, 4.6, 5.2); put(s, ark, { turn: -90, x: -23 });
    main.skin(STONE, [rect(0, 0, 13, 11, -2), rect(0, 0, 13, 11, 1)]); frame(main, 11, 8, 1, 6, 5, 3, { post: RED, wall: WHITE, thick: 0.35 }); hall(main, 16.6, 13.6, 6.6, 11.6, { gable: 0.98, deepGable: 0.96, share: 0.04, top: BARK, under: RED, face: WHITE, ridgeWide: 0.55, body: [11, 8], deep: 0.6, lift: 0.1, thick: 0.4 }); for (const x of [-7.6, 7.6]) for (const f of [1, -1]) main.bar(GOLD, [x, 11.4, f * 0.2], [x, 13.2, -f * 0.9], 0.25); put(s, main, { turn: 90 });
    return { s: s.turn(-3.3), at: [34.967173, 135.773355] };
  },
  "senbon-torii"() {
    // Two winding paths under vermilion gates, each standing on the map's own ground.
    const s = shape(), at = [34.966746, 135.775082], up = groundAt(at), paths = [[[-30.2, 25.9], [-22.5, 15], [-6.7, -8.5], [-0.7, -15.5], [4.9, -20.6], [17.3, -25.6], [30.2, -25.9]], [[30.3, -23.7], [21.6, -24], [15.4, -22.6], [7.5, -13.2], [1, -1], [-9.8, 8.1], [-23.5, 20.7], [-29, 26.6]]];
    for (const p of paths) { let left = 0.4; for (let i = 0; i + 1 < p.length; i++) { const [a, b] = [p[i], p[i + 1]], l = Math.hypot(b[0] - a[0], b[1] - a[1]), turn = Math.atan2(b[1] - a[1], b[0] - a[0]) - PI / 2; for (; left < l; left += 0.95) { const x = mix(a[0], b[0], left / l), y = mix(a[1], b[1], left / l); torii(s, [x, up(x, y), -y], 1.7, 2.5, { m: "paint #dc5a2c", turn, thick: 0.24, deep: 0.8, fine: false }); } left -= l; } }
    return { s, at };
  },
};

const [out, ...names] = process.argv.slice(2);
if (!out) { console.log("Say where the .glb files go."); process.exit(1); }
mkdirSync(out, { recursive: true });
for (const name of names.length ? names : Object.keys(MODELS)) {
  const { s, at } = MODELS[name]();
  let count = 0, tall = 0; for (const p of s.sets.values()) { count += p.length / 9; for (let i = 1; i < p.length; i += 3) tall = max(tall, p[i]); }
  writeFileSync(join(out, `${name}.glb`), glb(s));
  console.log(`${name}: ${count} triangles, ${tall.toFixed(1)} m, --at "${at.map((v) => v.toFixed(6)).join(", ")}"`);
}
