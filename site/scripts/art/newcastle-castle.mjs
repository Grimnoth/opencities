// What is left of the castle that gave Newcastle its name, and Grey's Monument, drawn for the map.
// Usage, from the main folder: node site/scripts/art/newcastle-castle.mjs places/gb/newcastle-and-gateshead [keep|black-gate|monument]
// Plans come from OpenStreetMap's outlines, and roofs and towers from the Environment Agency's 1 m laser scan. Windows, battlements and colors are read from open photos on Wikimedia Commons.
import { BLACK, DARK, FRESH, GLASS, LEAD, STONE, TRIM, put, sides, stonework } from "./durham-kit.mjs";
import { ngon } from "./gothic.mjs";

const { PI, cos, sin, max, min, floor, hypot } = Math, place = process.argv[2] ?? "places/gb/newcastle-and-gateshead";
const box = (a, b, c, d) => [[a, c], [b, c], [b, d], [a, d]];
/** A narrow slit with a round head. */
const slit = (k, f, u, y, tall = 1.5, w = 0.4) => k.norman(f, u, w, y, y + tall, { mould: 0, deep: 0.5, fill: BLACK, bar: false });

const LANDMARKS = {
  /** The keep of the 1170s: four corner towers, the round one taller, and a stair in its own low building on the east side. Meters from its northwest corner. */
  async keep() {
    const k = stonework(), { s } = k, FOOT = 25, MAIN = 52.4, TOWER = 54.6;
    const walls = (plan, top, holes = {}, { skip = [], bands = [], m = STONE, crown = {}, base = true } = {}) => {
      for (const [i, f] of sides(plan).entries()) {
        if (skip.includes(i)) continue; const L = f.long / 2;
        k.wall(m, f, -L, L, FOOT, top, 0, holes[i]?.(f) ?? []); for (const y of bands) k.string(f, -L - 0.05, L + 0.05, y, 0.14, 0.24);
        if (base) { k.wall(DARK, f, -L - 0.35, L + 0.35, FOOT, 30.2, 0.35); s.quad(TRIM, f.at(-L - 0.35, 30.2, 0.35), f.at(L + 0.35, 30.2, 0.35), f.at(L, 30.8, 0), f.at(-L, 30.8, 0)); }
        // The parapet stands out on small stone brackets.
        if (crown.out) k.row(DARK, f, -L, L, 0.8, 0.34, top - 0.75, top - 0.3, 0, crown.out);
        const g = { ...f, at: (u, y, d) => f.at(u, y, d + (crown.out ?? 0)) }; if (crown.out) k.block(DARK, f, -L - crown.out, L + crown.out, top - 0.32, top + 0.02, -0.3, crown.out + 0.02);
        k.battlement(DARK, g, -L - (crown.out ?? 0), L + (crown.out ?? 0), top, { low: 0.65, high: 0.7, wide: 1, pitch: 1.75, thick: 0.45, cap: DARK, ...crown });
      }
      k.lid(LEAD, plan, top + 0.1);
    };
    const double = (f, u, y) => [k.norman(f, u - 0.85, 1.15, y, y + 2.5, { fill: BLACK, bar: false, mould: 0.2, deep: 0.8 }), k.norman(f, u + 0.85, 1.15, y, y + 2.5, { fill: BLACK, bar: false, mould: 0.2, deep: 0.8 })];
    // The middle, with a flat buttress on the west and north walls
    walls(box(0.6, 17.6, -19.4, -0.9), MAIN, { 0: (f) => [...double(f, -1.4, 45.4), k.norman(f, -1.6, 1.5, 38.6, 41.8, { mould: 0.3 }), k.norman(f, -2, 1, 32, 34.2, { mould: 0.2 }), slit(k, f, 2, 41), slit(k, f, 2.2, 47.6), slit(k, f, 2, 34)], 3: (f) => [slit(k, f, -3, 35), slit(k, f, 2.9, 35), slit(k, f, -2.9, 41), slit(k, f, 2.8, 41.4), slit(k, f, -3, 47.8), k.norman(f, 2.8, 0.9, 34, 36.4, { mould: 0.18 })], 2: (f) => [k.norman(f, -1.4, 1.2, 39.6, 42.4, { mould: 0.25 }), slit(k, f, 1.6, 46), slit(k, f, -1.4, 33)], 1: (f) => [k.norman(f, -1, 1.6, 41.6, 44.6, { mould: 0.3 }), slit(k, f, -4.4, 47), slit(k, f, 4, 47)] }, { bands: [37.6, 44.6], m: STONE });
    for (const plan of [box(-0.05, 0.6, -11.8, -8.4), box(7.4, 10, -0.9, -0.3), box(9.4, 10.8, -20, -19.4)]) walls(plan, 50.6, {}, { crown: { low: 0.1, high: 0.05, wide: 0.5 }, bands: [37.6, 44.6] });
    // Three square corner towers. The one toward the river has newer, paler stone.
    walls(box(-0.2, 5.3, -20.4, -14.6), TOWER, { 0: (f) => [slit(k, f, 0.4, 33), slit(k, f, -0.4, 47), slit(k, f, 0.3, 42)], 3: (f) => [k.norman(f, 0.4, 0.7, 40.4, 42.2, { mould: 0.16 }), slit(k, f, -0.6, 33)] }, { m: FRESH, bands: [37.6, 44.6], crown: { out: 0.32 } });
    walls(box(12, 18, -20.2, -14.8), TOWER, { 0: (f) => [slit(k, f, 0, 33.4), slit(k, f, 0.4, 41), slit(k, f, -0.4, 48)], 1: (f) => [slit(k, f, 0, 46)] }, { bands: [37.6, 44.6], crown: { out: 0.32 } });
    walls(box(11.8, 18, -6, 0.3), TOWER, { 2: (f) => [slit(k, f, 0, 34), slit(k, f, 0.6, 41.4), slit(k, f, -0.3, 48)], 1: (f) => [slit(k, f, 0.4, 47)] }, { bands: [37.6, 44.6], crown: { out: 0.32 } });
    // The round one, with a turret on top that carries the flag
    walls(ngon([2.75, -3], 3.05, 10), 55, { 3: (f) => [slit(k, f, 0, 41), slit(k, f, 0, 47.6)], 4: (f) => [slit(k, f, 0, 34)], 5: (f) => [slit(k, f, 0, 44)], 6: (f) => [slit(k, f, 0, 38)] }, { bands: [37.6, 44.6], crown: { out: 0.32, wide: 0.95, pitch: 1.6 } });
    walls(ngon([2.75, -2.9], 1.75, 8), 58.9, { 4: (f) => [slit(k, f, 0, 56.6, 1.2)] }, { base: false, crown: { out: 0.18, wide: 0.8, pitch: 1.45, low: 0.5, high: 0.6 } });
    k.turned("paint #e9e7e0", 7.4, -5.4, [[0.09, 52], [0.05, 62.4]], 6); { const [x, z] = [7.4, 5.4]; for (const e of [0, 0.04]) { const q = [[x, 60.6, z + e], [x + 2.6, 60.4, z + e + 0.3], [x + 2.6, 62, z + e + 0.3], [x, 62.2, z + e]]; s.quad("paint #a5443f", ...(e ? q : q.reverse())); } }
    // The stair's own building on the east side, in three parts
    walls(box(18, 22.2, -6, 0), 41.4, { 1: (f) => [slit(k, f, 0, 34), slit(k, f, 1, 38)], 2: (f) => [slit(k, f, 0, 35)] }, { skip: [3], bands: [37] });
    walls(box(18, 21, -12.4, -6), 36.6, { 1: (f) => [k.norman(f, -1.6, 1.3, 31, 34, { mould: 0.25 }), k.norman(f, 1.4, 1.1, 32, 34.4, { mould: 0.2 })] }, { skip: [0, 2, 3], crown: { low: 0.4, high: 0.5 } });
    walls(box(18, 22.2, -18, -12.4), 39.6, { 1: (f) => [k.norman(f, 0, 1.1, 34, 36.6, { mould: 0.22 }), slit(k, f, 1.8, 31)], 0: (f) => [k.norman(f, 0, 1.6, 28.2, 31.4, { mould: 0.3, fill: BLACK, bar: false })] }, { skip: [3], bands: [36] });
    return [k, { id: "newcastle-castle-keep", name: "Newcastle Castle", building: "w91964590", from: [54.9689218, -1.6105561], middle: [10, -10], ground: 28, notes: "The plan, the towers and their heights are measured from the scan and OpenStreetMap's outline. Windows, battlements and bands of stone are read from open photos, and their sizes are estimated." }];
  },
  /** The gatehouse of 1250 with the crooked brick house that was built on top of it. Meters from the corner that OpenStreetMap starts at. */
  async "black-gate"() {
    const k = stonework(), { s } = k, BRICK = "brick #86503e", TILE = "terracotta #a5583d", WHITE = "paint #e6e2d6", FOOT = 22, EAVE = 44.2;
    const P = [[-0.6, -4.3], [2.2, -10], [3.9, -9.1], [5.6, -11.7], [7.5, -11.8], [10.9, -10.1], [14.6, -10.6], [16.1, -7.1], [15.4, -5.7], [12.7, -4.5], [11.7, -2.3], [13.1, -1.4], [15.3, 0.2], [15, 2.6], [9.5, 1.3], [8.4, 0.9], [4.1, 4.4], [0, 0]];
    const sash = (f, u, y, w = 1.3, h = 1.9) => k.window(f, u, w, y, y + h, { lights: 2, rows: 3, bar: WHITE, frame: 0.12, deep: 0.16 });
    for (const [i, f] of sides(P).entries()) {
      const L = f.long / 2, brick = i >= 5 && i <= 13, gate = i === 17 || i === 9, wide = f.long > 2.6;
      k.wall(STONE, f, -L, L, FOOT, 34.5, 0, gate ? [k.pointed(f, 0, min(2.7, f.long - 0.5), 25.6, 30.4, { rise: 1.6, deep: 1.4, lights: 1, glass: BLACK, mould: 0.3 })] : wide && i < 5 ? [slit(k, f, 0, 28), slit(k, f, 0.4, 31.6)] : []);
      k.wall(brick ? BRICK : STONE, f, -L, L, 34.5, EAVE, 0, wide ? [35.4, 38.5, 41.6].map((y) => sash(f, 0, y)) : f.long > 1.9 && i % 2 ? [38.5, 41.6].map((y) => sash(f, 0, y, 0.9)) : []);
      if (!brick) k.string(f, -L, L, 34.5, 0.16, 0.28); k.block(TRIM, f, -L - 0.1, L + 0.1, EAVE - 0.18, EAVE + 0.02, -0.1, 0.26);
    }
    // A tiled roof that slopes up from every side to one ridge, with a higher cap over the southeast corner
    const ridge = ([x, y]) => { const [a, b] = [[5, -3.4], [10.6, -6.4]], d = [b[0] - a[0], b[1] - a[1]], t = max(0, min(1, ((x - a[0]) * d[0] + (y - a[1]) * d[1]) / (d[0] ** 2 + d[1] ** 2))); return [a[0] + d[0] * t, a[1] + d[1] * t]; }, xyz = ([x, y], h) => [x, h, -y];
    P.forEach((a, i) => { const b = P[(i + 1) % P.length], c = [7.5, -4], out = ([x, y]) => { const l = hypot(x - c[0], y - c[1]); return [x + ((x - c[0]) / l) * 0.35, y + ((y - c[1]) / l) * 0.35]; }; s.quad(TILE, xyz(out(a), EAVE - 0.1), xyz(out(b), EAVE - 0.1), xyz(ridge(b), 49.2), xyz(ridge(a), 49.2)); });
    for (const [x, y, h] of [[2.6, -7.6, 50.4], [13.6, -8.6, 50], [6.4, 1.2, 49.8]]) { k.square(BRICK, x, y, [[0.75, EAVE], [0.75, h]]); k.square(TRIM, x, y, [[0.75, h - 0.2], [0.9, h], [0.9, h + 0.2]]); for (const o of [-0.35, 0.35]) k.turned(TILE, x + o, y, [[0.17, h + 0.2], [0.14, h + 0.8]], 6); }
    // The low walls beside the passage toward the castle
    for (const [i, f] of sides([[13.4, -1.2], [15, -2], [19.3, -2.9], [21.1, 0.2], [15.4, 3.6]]).entries()) if (i !== 4) { k.wall(STONE, f, -f.long / 2, f.long / 2, FOOT, 30.6, 0, f.long > 3 ? [slit(k, f, 0, 27.4)] : []); k.block(TRIM, f, -f.long / 2, f.long / 2, 30.4, 30.7, -0.3, 0.1); }
    k.lid(DARK, [[13.4, -1.2], [15, -2], [19.3, -2.9], [21.1, 0.2], [15.4, 3.6]], 30.5);
    return [k, { id: "black-gate", name: "The Black Gate", building: "w91964592", from: [54.9693744, -1.6109361], middle: [7.5, -4], ground: 25, notes: "The outline is OpenStreetMap's, and the heights of the eaves, the ridge and the low walls are measured from the scan. Windows, chimneys, the arch and where the stone gives way to brick are read from open photos." }];
  },
  /** The column to the second Earl Grey. Meters from its middle, along the square's sides. */
  async monument() {
    const k = stonework(), { s } = k, GREY = "stone #8c8272", WALL = "ashlar #857b6a", IRON = "metal #2f3236", FIGURE = "stone #8b8478", sq = (r, y) => [r, y];
    for (const [r, a, b] of [[4.6, -1.5, 0.3], [4.1, 0.3, 0.6], [3.6, 0.6, 0.9]]) k.square(GREY, 0, 0, [sq(r, a), sq(r, b)]);
    k.square(GREY, 0, 0, [sq(3.1, 0.9), sq(3.1, 1.7), sq(2.75, 2.1)]); k.square(WALL, 0, 0, [sq(2.6, 2), sq(2.55, 8)]); k.square(GREY, 0, 0, [sq(2.55, 7.7), sq(2.75, 8), sq(3.15, 8.5), sq(3.2, 8.9), sq(2.6, 9.2)]);
    for (const [i, f] of sides(box(-2.6, 2.6, -2.6, 2.6)).entries()) { k.pane("stone #9b917f", f, -1.85, 1.85, 3.2, 6.8, 0.02); if (i === 0) k.pane(BLACK, f, -0.55, 0.55, 2.1, 4.2, 0.03); }
    // The column: a round foot, 20 shallow flutes, a leaf-covered capital and a square platform with a railing
    k.square(GREY, 0, 0, [sq(2.1, 9.1), sq(2.1, 9.7)]); k.turned(GREY, 0, 0, [[2.1, 9.7], [2.2, 10], [2.05, 10.35], [1.7, 10.5], [1.8, 10.75], [1.62, 11]], 24);
    const flute = (r, y) => Array.from({ length: 80 }, (_, i) => { const a = (i / 80) * 2 * PI, q = r * (i % 4 === 0 ? 1 : i % 4 === 2 ? 0.945 : 0.965); return [q * cos(a), y, -q * sin(a)]; }); s.skin(WALL, [flute(1.6, 10.9), flute(1.58, 18), flute(1.44, 26), flute(1.34, 30.6)], { cap: false });
    k.turned(GREY, 0, 0, [[1.34, 30.5], [1.5, 30.7], [1.38, 30.95], [1.4, 31.4], [1.6, 31.6], [1.62, 31.8], [2.05, 32.6]], 24); k.square(GREY, 0, 0, [sq(1.5, 32.2), sq(2.1, 32.6), sq(2.2, 33.3), sq(2.3, 33.5)]);
    for (const f of sides(box(-2.12, 2.12, -2.12, 2.12))) { for (const y of [33.6, 34.5]) k.solid(IRON, f, -2.1, 2.1, y, y + 0.07, -0.05, 0.02); for (let u = -2.1; u <= 2.11; u += 0.3) k.bar(IRON, f.at(u, 33.5, 0), f.at(u, 34.55, 0), 0.035); }
    k.square(GREY, 0, 0, [sq(1.05, 33.4), sq(1, 33.7), sq(0.92, 35.6), sq(1.12, 35.8), sq(1.12, 36), sq(0.8, 36.2)]);
    // Earl Grey in a long cloak, looking down Grey Street
    k.turned(FIGURE, 0, 0, [[0.62, 36.1], [0.6, 36.6], [0.5, 37.6], [0.56, 38.6], [0.66, 39.4], [0.5, 39.8], [0.2, 40]], 10); k.turned(FIGURE, 0, 0, [[0.17, 39.9], [0.2, 40.1], [0.29, 40.4], [0.28, 40.75], [0.14, 41]], 10);
    for (const w of [-1, 1]) { k.bar(FIGURE, [w * 0.6, 39.5, 0], [w * 0.72, 38.5, 0.1], 0.3); k.bar(FIGURE, [w * 0.72, 38.5, 0.1], [w * 0.25, 38.4, 0.5], 0.24); }
    return [k, { id: "greys-monument", name: "Grey's Monument", building: "w694651296", from: [54.97384, -1.613165], middle: [0, 0], ground: 0, turn: 17.8, notes: "The scan holds only a few points of the column, so its height of 41 m is the published one. Its shape is read from open photos, and sizes are estimated." }];
  },
};
for (const name of process.argv[3] ? [process.argv[3]] : Object.keys(LANDMARKS)) {
  const [k, { from, middle: [x, y], ground, turn = 0, ...o }] = await LANDMARKS[name](); console.log(name, k.count());
  k.place(-x, -y, turn); k.move(0, -ground, 0);
  await put(k.save(), place, { at: [from[0] + y / 111320, from[1] + x / (111320 * cos((from[0] * PI) / 180))].map((v) => Math.round(v * 1e6) / 1e6), ...o, notes: `Drawn in code by site/scripts/art/newcastle-castle.mjs. ${o.notes}` });
}
