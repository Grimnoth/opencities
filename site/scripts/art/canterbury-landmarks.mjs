// The Westgate, Christ Church Gate, the Norman castle, St George's Tower and the friars' house on the river, drawn in code.
// Run: node site/scripts/art/canterbury-landmarks.mjs places/gb/canterbury [westgate,castle]
// Plans and heights are measured from the Environment Agency's laser scan of 2017. Arches, windows and carving follow photos of about
// 1900 that are out of copyright, in Hartley Withers' book on the cathedral (gutenberg.org/ebooks/22832), so their sizes are estimates.
import { BLUE, FLINT, GOLD, M, RAG, RED, WHITE, around, bays, box, canterbury, cross, long, ring } from "./canterbury-kit.mjs";

const { stone, trim, worn, dark, lead, oak, path } = M, { PI, cos, sin, min, abs } = Math, [folder, only] = process.argv.slice(2);
const SCAN = "Plan and heights are measured from the Environment Agency's laser scan of 2017.", GUESS = "Arches, windows and carving follow photos of about 1900 that are out of copyright, so their sizes are estimates.";
/** A way through a wall, open at both ends. */
const road = (c, w, h, rise, deep) => ({ u0: c - w / 2, u1: c + w / 2, y0: 0, y1: h, arch: true, rise, deep, open: true });
/** A keyhole for guns, a round hole under a slit. */
const loop = (d, f, c, y) => { d.k.pane(dark, f, c - 0.09, c + 0.09, y + 0.3, y + 1.2, 0.03); d.k.slab(dark, f, Array.from({ length: 8 }, (_, i) => [c + 0.2 * cos((i * PI) / 4), y + 0.15 + 0.2 * sin((i * PI) / 4)]), 0, 0.03); };

const PLACES = {
  // The last of the city's gates, of about 1380: two round towers on the river, with the road between them.
  westgate() {
    const d = canterbury(), { k } = d, m = RAG, V = 1.7, B = box(1.4, 12.4, -3.5, 5.9);
    around(B).forEach((f, i) => {
      const c = f.x ? 0 : i === 1 ? V + 3.5 : 5.9 - V; k.wall(m, f, 0, f.long, 0, 13, 0, i % 2 ? [road(c, 3.4, 4.6, 1.9, 5.5), ...(i === 1 ? [d.window(f, c, 1.7, 7.2, 10.6, { lights: 2 }), d.light(f, c - 3, 0.9, 7.6, 9.4), d.light(f, c + 3, 0.9, 7.6, 9.4)] : [d.window(f, c, 0.9, 7.6, 9.8, { lights: 1 })])] : [d.light(f, 7.6, 0.9, 7.6, 9.4), d.light(f, 4.4, 0.7, 3.4, 4.8)]);
      d.hood(f, { u0: c - 1.7, u1: c + 1.7, y1: 4.6, rise: 1.9 }, trim, 0.35, 0.18); d.band(trim, f, 0, f.long, 6.3, 0.3, 0.16); d.band(trim, f, 0, f.long, 12.8, 0.35, 0.2); d.battlements(m, f, 0, f.long, 13, { low: 0.6, h: 0.9, w: 1.2, gap: 0.8 });
      // Between the towers a battlement stands out on brackets, with a slot behind it for dropping stones.
      if (i === 3) { for (const u of bays(c - 2, c + 2, 6)) k.block(trim, f, u - 0.16, u + 0.16, 10.4, 11.6, 0, 0.9); k.block(m, f, c - 2.1, c + 2.1, 11.6, 12.4, 0, 0.95); const q = { ...f, at: (s, y, e = 0) => f.at(s, y, e + 0.95) }; d.battlements(m, q, c - 2.1, c + 2.1, 12.4, { low: 0.2, h: 0.8, w: 0.8, gap: 0.6 }); }
    });
    k.lid(lead, B, 13); d.slopes(lead, box(2.6, 11.4, -2.4, 4.8), 13.2, [7.8, 1.2], 15.6);
    for (const c of [[1, -4], [1, 7.4]]) {
      const r = 3.7; k.turned(m, ...c, [[r + 0.55, 0], [r + 0.3, 1.6], [r, 2], [r - 0.12, 16.6]], 28); for (const y of [5.6, 11.4, 16.4]) k.turned(trim, ...c, [[r - 0.1, y - 0.25], [r + 0.14, y - 0.05], [r + 0.14, y + 0.08], [r - 0.12, y + 0.3]], 28);
      around(ring(c, r - 0.12, 28)).forEach((f, i) => { const on = i % 4 < 2 ? 0 : 0.95; k.block(m, f, 0, f.long, 16.6, 17.3 + 0.95 - on, -0.5, 0.05); d.back(m, f, 0, f.long, 16.6, 17.3 + 0.95 - on, -0.5); });
      k.lid(lead, ring(c, r - 0.3, 28), 16.7); const s = around(ring(c, r - 0.03, 12, 15)); for (const [y, list] of [[2.6, [3, 5, 7]], [7.4, [4, 6, 8]], [12.6, [3, 5, 7]]]) for (const i of list) loop(d, s[i], s[i].long / 2, y);
    }
    k.turned(m, 5, 6.9, [[1.25, 13], [1.25, 19.4], [1.4, 19.5], [1.4, 19.8]], 8); k.turned(lead, 5, 6.9, [[1.3, 19.8], [0.05, 20.4]], 8);
    for (const v of [-3.7, 6.1]) d.prism(m, lead, box(11.3, 12.9, v - 0.8, v + 0.8), 0, 14.6);
    k.turned("paint #e4e1d6", 1, -4, [[0.05, 16.7], [0.05, 23]], 6);
    return { d, home: [51.2815168, 1.0757379], turn: -36.84, name: "Westgate", building: "w151490626", gates: [{ width: 3.2, height: 4.2, ends: [[-1, V], [13.6, V]] }], notes: `${SCAN} ${GUESS}` };
  },
  // The way into the cathedral's grounds, finished about 1520, with its painted shields and angels.
  "christ-church-gate"() {
    const d = canterbury(), { k } = d, B = box(-2.6, 7.7, -4.3, 4.2), H = 13.5;
    around(B).forEach((f, i) => {
      // Along the front u grows to the right, so the large arch is on the right and the small one on the left.
      const at = (u) => (i === 0 ? u + 2.6 : 7.7 - u), big = road(at(3.85), 3.3, 5.4, 1.5, 4.25), small = { ...road(at(0.4), 1.5, 3, 0.75, i === 0 ? 0.8 : 0.5), open: false, fill: (h, e) => k.pane(oak, f, h.u0, h.u1, h.y0, h.y1, e) };
      const lights = (y0, y1) => [0.4, 4.9].map((u) => d.light(f, at(u), 1.9, y0, y1, { across: 4, up: 2, m: trim, deep: 0.4 }));
      k.wall(stone, f, 0, f.long, 0, H, 0, i % 2 ? [] : [big, small, ...lights(8, 9.9), ...lights(11.1, 12.7)]);
      if (i % 2) return;
      d.hood(f, { u0: big.u0, u1: big.u1, y1: 5.4, rise: 1.5 }, trim, 0.4, 0.3); d.hood(f, { u0: small.u0, u1: small.u1, y1: 3, rise: 0.75 }, trim, 0.3, 0.25);
      for (const y of [6.2, 7.6, 10.4, 13.3]) d.band(trim, f, 0, f.long, y, 0.35, 0.3); d.battlements(stone, f, 0, f.long, H, { low: 0.6, h: 0.8, w: 1, gap: 0.75 });
      if (i) return;
      // Shields in a row, angels that hold more of them, and the bronze figure of Christ in the middle.
      bays(0.9, f.long - 0.9, 13).forEach((c, j) => { const p = [RED, BLUE, GOLD, WHITE][j % 4]; k.slab(p, f, [[c, 6.45], [c + 0.26, 6.8], [c + 0.26, 7.25], [c - 0.26, 7.25], [c - 0.26, 6.8]], 0, 0.14); k.block(j % 4 === 2 ? RED : GOLD, f, c - 0.05, c + 0.05, 6.65, 7.2, 0.14, 0.18); });
      bays(1.1, f.long - 1.1, 9).forEach((c, j) => { const [u, v] = f.plan(c, 0.18); k.turned(trim, u, v, [[0.1, 9.95], [0.2, 10.2], [0.16, 10.5], [0.13, 10.66], [0.02, 10.8]], 6); for (const g of [-1, 1]) d.rib(GOLD, f, [[c + g * 0.12, 10.4], [c + g * 0.36, 10.75]], 0.14, 0.05, 0.12); k.block([RED, BLUE][j % 2], f, c - 0.14, c + 0.14, 10, 10.25, 0.3, 0.42); });
      for (const u of [-1.2, 1.7, 2.5, 3.6, 6.2]) d.flat(f, at(u), 0.62, 7.9, 9.9, { lights: 1, glass: worn }); for (const u of [-1.2, 1.7, 3.6, 6.2]) d.flat(f, at(u), 0.62, 11, 12.9, { lights: 1, glass: worn });
      const c = at(2.6); d.flat(f, c, 1.3, 9.2, 12.6, { lights: 1, glass: worn }); k.block(trim, f, c - 0.7, c + 0.7, 8.9, 9.2, 0, 0.7); const [u, v] = f.plan(c, 0.38); k.turned("metal #5f7568", u, v, [[0.34, 9.2], [0.4, 9.9], [0.3, 10.6], [0.34, 10.9], [0.12, 11.1], [0.17, 11.3], [0.03, 11.5]], 8); d.gablet(f, c, 1.7, 12.2, 13.8, trim, 0.4);
    });
    k.lid(lead, B, H);
    for (const u of [-1.6, 6.7]) {
      const c = [u, -3.5], r = 1.35; k.turned(stone, ...c, [[r + 0.2, 0], [r + 0.2, 1.4], [r, 1.7], [r, 16.4], [r + 0.2, 16.6], [r + 0.2, 16.9]], 8); for (const y of [6.2, 7.6, 10.4, 13.3]) k.turned(trim, ...c, [[r, y - 0.35], [r + 0.22, y - 0.1], [r + 0.22, y], [r, y + 0.2]], 8);
      for (const f of around(ring(c, r, 8, 0))) { for (const [a, b] of [[2, 5.8], [8, 9.9], [10.8, 12.9], [13.9, 16]]) { k.pane(worn, f, f.long * 0.2, f.long * 0.8, a, b, 0.02); d.rib(trim, f, [[f.long * 0.16, a], [f.long * 0.16, b - 0.4], [f.long * 0.5, b], [f.long * 0.84, b - 0.4], [f.long * 0.84, a]], 0.09, 0.02, 0.06); } }
      around(ring(c, r + 0.18, 8, 22.5)).forEach((f) => { k.block(stone, f, 0.1, f.long * 0.6, 16.9, 17.6, -0.3, 0); d.back(stone, f, 0.1, f.long * 0.6, 16.9, 17.6, -0.3); }); k.turned(lead, ...c, [[r, 16.9], [r * 0.9, 17.8], [r * 0.5, 18.5], [0.1, 18.9], [0.06, 20]], 8); k.turned(GOLD, ...c, [[0.05, 19.9], [0.16, 20.1], [0.03, 20.4]], 6);
    }
    return { d, home: [51.2793114, 1.0811507], turn: -35.27, name: "Christ Church Gate", building: "w151291016", gates: [{ width: 3.1, height: 4.8, ends: [[3.85, -6], [3.85, 5.4]] }], notes: `${SCAN} ${GUESS} The colors of the shields don't follow the real ones.` };
  },
  // The walls of the Norman keep, one of the first three royal castles in Kent. It has no roof or floors.
  castle() {
    const d = canterbury(), { k } = d, [U0, U1, V0, V1] = [-6.2, 17.6, -14, 12.6], T = 2.7, m = "cliff #a0978a";
    // How high the broken walls stand, about every 2 m, read from the scan. Sides run south, east, north and west.
    const TOPS = [[13.6, 12.4, 11.4, 11.3, 11.4, 11.5, 11.4, 11.6, 11.8, 11.5, 11.4, 10.8], [10.6, 11.4, 11.6, 11.8, 11.5, 11.2, 11.4, 11.7, 11.8, 11.6, 11.9, 12, 11.2], [10.7, 11.4, 11.6, 11.5, 11.8, 11.4, 10.6, 9.4, 11.2, 11.4, 11, 10.4], [9.8, 9, 8.2, 7.2, 6.4, 6.6, 7.4, 8.4, 9.6, 10.2, 12.2, 14, 14.2]];
    around(box(U0, U1, V0, V1)).forEach((f, i) => {
      const tops = TOPS[i], n = tops.length, w = f.long / n, inner = { ...f, at: (s, y, e = 0) => f.at(f.long - s, y, -T - e) }, floor = min(...tops) - 0.6;
      const holes = (g, flip) => bays(3, f.long - 3, 4).flatMap((c, j) => { const u = flip ? f.long - c : c; return [d.norman(g, u, 1.1, 5, 7.4, { glass: dark, lights: 1, m: worn, deep: 0.9 }), ...(j % 2 || i === 3 ? [] : [d.norman(g, u, 0.7, 1.6, 3, { glass: dark, lights: 1, m: worn, deep: 0.9 })])]; }).filter((h) => h.y1 < floor);
      const door = i === 3 ? [road(f.long / 2, 2.2, 3.4, 1.1, T / 2)] : [];
      k.wall(m, f, 0, f.long, 0, floor, 0, [...holes(f), ...door]); k.wall(m, inner, 0, f.long, 0, floor, 0, [...holes(inner, true), ...(i === 3 ? [road(f.long / 2, 2.2, 3.4, 1.1, T / 2)] : [])]);
      tops.forEach((h, j) => { k.block(m, f, j * w, (j + 1) * w, floor, h, -T, 0); d.back(m, f, j * w, (j + 1) * w, floor, h, -T); k.block(m, f, (j + 0.3) * w, (j + 0.8) * w, h, h + 0.5, -T * 0.8, -T * 0.25); d.back(m, f, (j + 0.3) * w, (j + 0.8) * w, h, h + 0.5, -T * 0.8); });
      // Flat buttresses with squared stone at their edges, and a sloping foot.
      for (const c of [1.3, f.long / 3, (f.long * 2) / 3, f.long - 1.3]) if (abs(c - f.long / 2) > 2) { const h = min(floor, tops[min(n - 1, Math.floor(c / w))]) - 0.4; k.block(m, f, c - 0.9, c + 0.9, 0, h, 0, 0.5); for (const e of [-0.9, 0.9]) k.block(stone, f, c + e - 0.14, c + e + 0.14, 0, h, 0.4, 0.54); }
      if (i !== 3) k.mould(worn, f, 0, f.long, [[1, 0], [0, 1.5]]);
    });
    k.lid(path, box(U0 + T, U1 - T, V0 + T, V1 - T), 0.12);
    return { d, home: [51.2756949, 1.0745732], turn: -33.57, name: "Canterbury Castle", building: "w121814606", hollow: true, gates: [{ width: 2, height: 3, ends: [[U0 - 1, -0.7], [U0 + T + 1, -0.7]] }], notes: `${SCAN} The openings in the walls, and the door through the west wall, are estimated.` };
  },
  // All that the bombs of 1942 left of the church where Christopher Marlowe was baptized.
  "st-georges-tower"() {
    const d = canterbury(), { k } = d, B = box(-1.9, 2.9, -3.1, 2);
    d.tower([-1.9, 2.9], [-3.1, 2], 12.6, { m: FLINT, stages: [4.4, 8.6], bell: [1.3, 9.4, 11.6, 2], low: [1.6, 5, 7.8, 2], props: 0.6, door: "w" });
    for (const f of around(B)) { for (const u of [0.18, f.long - 0.18]) for (let y = 0.8; y < 12; y += 0.8) k.block(trim, f, u - 0.18, u + 0.18, y, y + 0.42, 0, 0.04); }
    // The clock hangs out over the street.
    const f = around(B)[0], c = f.long / 2; k.block(oak, f, c - 0.1, c + 0.1, 8.2, 8.5, 0, 1.6);
    for (const g of [1, -1]) { const q = cross(g, f.plan(c)[0] + g * 0.2, -5.7, -3.7); k.slab("lamp #f3ead0", q, Array.from({ length: 16 }, (_, i) => [1 + 0.8 * cos((i * PI) / 8), 7.7 + 0.8 * sin((i * PI) / 8)]), -0.05, 0); k.hoop(oak, q, [1, 7.7], [[0.98, -0.21], [0.98, 0.04], [0.76, 0.04], [0.76, 0]], 16); for (const [a, l] of [[1.2, 0.65], [2.8, 0.45]]) d.rib(oak, q, [[1, 7.7], [1 + l * cos(a), 7.7 + l * sin(a)]], 0.08, 0, 0.03); }
    k.turned(oak, 1.9, 1, [[0.75, 12.6], [0.75, 14.6], [0.85, 14.7], [0.05, 15.8]], 8);
    return { d, home: [51.2774487, 1.082785], turn: -28.94, name: "St George's Tower", building: "w150466030", notes: `${SCAN} Windows and the clock are estimated.` };
  },
  // The house of the Franciscans, which stands on arches over an arm of the river.
  "greyfriars-chapel"() {
    const d = canterbury(), { k } = d; d.part([-3.7, 8.8], [-5.3, 0], [2.6, 6, 9.2], { m: FLINT, win: [1, 3.4, 5.4, 2], n: 4 });
    for (const g of [-1, 1]) { const f = long(g, g < 0 ? -5.3 : 0, -3.7, 8.8); k.wall(FLINT, f, 0, f.long, 0, 2.6, 0, [2.6, 6.6, 10.2].map((c) => ({ u0: c - 1.3, u1: c + 1.3, y0: 0, y1: 2.1, arch: true, rise: 0.9, deep: 1, fill: (h, e) => k.pane(dark, f, h.u0, h.u1, h.y0, h.y1, e) }))); } for (const u of [-3.7, 8.8]) { const f = around(box(-3.7, 8.8, -5.3, 0))[u < 0 ? 3 : 1]; k.wall(FLINT, f, 0, f.long, 0, 2.6); }
    return { d, home: [51.278977, 1.0767775], turn: 28.27, name: "Greyfriars Chapel", building: "w1030134174", notes: `${SCAN} Windows and arches are estimated.` };
  },
};
for (const id of only?.split(",") ?? Object.keys(PLACES)) {
  const { d, home, turn, gates, ...o } = PLACES[id](), a = (turn * PI) / 180; d.count(id); if (process.env.KEEP) process.env.KEEP = `/tmp/w/${id}.glb`;
  const spot = ([u, v]) => [+(home[0] + (u * sin(a) + v * cos(a)) / 111320).toFixed(6), +(home[1] + (u * cos(a) - v * sin(a)) / (111320 * cos((home[0] * PI) / 180))).toFixed(6)];
  await d.place(folder, { home, turn, id, ...o, ...(gates && { gates: gates.map((g) => ({ ...g, ends: g.ends.map(spot) })) }) });
}
