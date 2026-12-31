// The Chandra Mahal, Albert Hall Museum, Jal Mahal, the great sundial of the Jantar Mantar, and the Madhavendra Bhawan in Nahargarh Fort.
// Outlines are OpenStreetMap's. The sundial is 27 m high (https://en.wikipedia.org/wiki/Jantar_Mantar,_Jaipur). No published height was found for the others.
//   node --experimental-strip-types site/scripts/art/jaipur-palaces.mjs places/in/jaipur [name]
import { about, behind, box, DARK, facet, groundAt, grow, jaipur, lift, mughal, ngon, put, sides, spot, TIP, wings } from "./jaipur-kit.mjs";

const { PI, abs, cos, max, round, sin, tan } = Math, [, , folder, only] = process.argv;
const LOOK = "are estimates that haven't been compared with photos yet";
const SAT = "Google's Open Buildings 2.5D heights, which are blurred to about 4 m";

/** Arched windows along a side, one row for each [foot, head] pair. */
const windows = (m, f, pitch, rows, w, o) => { const n = max(1, round(f.long / pitch)), step = f.long / n; return rows.flatMap(([a, b]) => Array.from({ length: n }, (_, i) => m.niche(f, -f.long / 2 + step * (i + 0.5), w, a, b, { deep: 0.35, rise: w * 0.6, back: DARK, ...o }))); };

const list = {
  // Seven storeys: an arcade, a storey of red niches, two of open galleries, a narrow closed block two storeys high, and the Mukut Mahal, a pavilion like a crown.
  // Compared with this photo by A.Savin (FAL): https://commons.wikimedia.org/wiki/File:Jaipur_03-2016_22_City_Palace_complex.jpg. It shows one long side, and the other is drawn the same.
  async "chandra-mahal"(id) {
    const m = jaipur(mughal()), WALL = "stone #e9d3a0", TRIM = "stone #f4e8c8", EDGE = "stone #dfc48c", ROOF = "stone #d3c3a4", RED = "stone #b4553f", RAIL = "stone #9c4436", GREEN = "stone #2b6a55", PINK = "stone #cf8a70";
    const Y = [-0.3, 4.6, 9.2, 12.6, 16, 21.6, 24.6], [A, B, C, D] = [[47, 22], [45.6, 19.4], [20.5, 14.5], [10.6, 8.6]].map(([w, d]) => about(0, 0, w, d));
    const long = (f) => abs(f.out[1]) > 0.9, eave = (f, l, y, out = 0.9) => m.mould(EDGE, f, -l, l, [[0, y - 0.35], [out, y - 0.55], [out, y - 0.45], [0, y - 0.05]]);
    const thin = (f, u0, u1, y, d = -0.1) => { for (const h of [0.35, 0.65, 0.95]) m.block(RAIL, f, u0, u1, y + h - 0.035, y + h + 0.035, d - 0.05, d); const n = max(1, round((u1 - u0) / 1.6)); for (let i = 0; i <= n; i++) { const u = u0 + ((u1 - u0) * i) / n; m.block(RAIL, f, u - 0.05, u + 0.05, y, y + 1.05, d - 0.08, d + 0.02); } };
    for (const f of sides(A)) {
      const l = f.long / 2;
      if (long(f)) m.arcade(f, -l, l, Y[0], Y[1] - 0.6, 11, { wall: WALL, back: "stone #8a6f4e", deep: 2.4, line: TRIM, cusps: 9, post: 0.24, spring: 0.62 });
      else m.wall(WALL, f, -l, l, Y[0], Y[1] - 0.6, 0, windows(m, f, 3, [[0.8, 3.3]], 1.3, { frame: TRIM, side: WALL }));
      m.pane(WALL, f, -l, l, Y[1] - 0.6, Y[1], 0); m.mould(PINK, f, -l, l, [[0, Y[1] - 0.45], [1.3, Y[1] - 0.85], [1.3, Y[1] - 0.75], [0, Y[1] - 0.05]]);
      // Red niches with small green shutters, over two red lines.
      const n = max(1, round(f.long / 3.4)), step = f.long / n, y = Y[1];
      m.wall(WALL, f, -l, l, y, Y[2], 0, Array.from({ length: n }, (_, i) => m.niche(f, -l + step * (i + 0.5), 2.3, y + 1.55, Y[2] - 0.75, { deep: 0.2, rise: 0.6, back: RED, side: RED, frame: TRIM })));
      for (let i = 0; i < n; i++) { const u = -l + step * (i + 0.5); m.pane(TRIM, f, u - 0.42, u + 0.42, y + 1.65, y + 2.75, -0.17); m.pane(GREEN, f, u - 0.3, u + 0.3, y + 1.75, y + 2.6, -0.15); }
      for (const h of [0.35, 1.25]) m.pane(RAIL, f, -l, l, y + h, y + h + 0.13, 0.03);
      m.parapet(TRIM, f, -l, l, Y[2], 0.55, { dark: "stone #b99f6d", pitch: 0.5, thick: 0.2 });
      if (!long(f)) continue;
      // The closed balcony in the middle, with a bent roof between two small domes.
      const w = 10.6, T = Y[2] - 0.2; m.block(WALL, f, -w / 2, w / 2, y + 1, T, 0, 1.7); for (let i = -3; i <= 3; i++) m.block(EDGE, f, i * 1.6 - 0.12, i * 1.6 + 0.12, y + 0.2, y + 1, 0, 1.3);
      for (const [u, q] of [[-3.95, 1.8], [-1.75, 1.3], [0, 1.3], [1.75, 1.3], [3.95, 1.8]]) { m.niche(f, u, q, y + 1.35, T - 0.35, { back: RED, rise: 0.55, frame: TRIM, line: 0.09 }).fill({ u0: u - q / 2, u1: u + q / 2 }, 1.72); m.pane(TRIM, f, u - q * 0.36, u + q * 0.36, y + 1.45, y + 2.65, 1.74); m.pane(GREEN, f, u - q * 0.28, u + q * 0.28, y + 1.55, y + 2.55, 1.76); }
      eave({ ...f, at: (u, v, d) => f.at(u, v, d + 1.7) }, w / 2 + 0.2, T + 0.35, 0.7); m.block(TRIM, f, -w / 2, w / 2, T, T + 0.35, 0, 1.7);
      m.bent(TRIM, { ...f, at: (u, v, d) => f.at(u, v, d + 1) }, 0, 5.6, T + 0.35, { out: 1.3, deep: 1, rise: 1.5, thick: 0.22, parts: 16 });
      for (const e of [-1, 1]) { const [x, q] = spot(f, e * 3.95, 0.85); m.dome(TRIM, x, q, T + 0.35, 1.05, 1.05, { tip: TIP, spike: 0.6, parts: 18 }); }
    }
    m.lid(ROOF, A, Y[2]);
    // Two storeys of open galleries: five arches in the middle and three near and at the ends, on shallow bays, with railed balconies between.
    for (const f of sides(B)) for (const j of [2, 3]) {
      const l = f.long / 2, [y, T] = [Y[j], Y[j + 1]]; m.wall(WALL, f, -l, l, y, T, 0);
      const bays = long(f) ? [[0, 8.6, 5], [-11.6, 5.6, 3], [11.6, 5.6, 3], [-20.7, 4.2, 3], [20.7, 4.2, 3]] : [[-6.6, 5, 3], [6.6, 5, 3]], ends = bays.map(([u, w]) => [u - w / 2, u + w / 2]).sort((p, q) => p[0] - q[0]);
      for (const [u, w, n] of bays) { m.arcade({ ...f, at: (v, h, d) => f.at(v, h, d + 0.8) }, u - w / 2, u + w / 2, y + 0.35, T - 0.45, n, { wall: WALL, back: j === 3 && n === 3 ? "stone #7d3a30" : DARK, deep: 0.5, line: TRIM, cusps: 5, post: 0.2, head: 0.3 }); m.block(TRIM, f, u - w / 2, u + w / 2, y, y + 0.35, 0, 0.82); m.pane(WALL, f, u - w / 2, u + w / 2, T - 0.45, T, 0.8); for (const e of [-1, 1]) { const g = facet(f, ...(e < 0 ? [[u - w / 2, 0], [u - w / 2, 0.8]] : [[u + w / 2, 0.8], [u + w / 2, 0]])); m.pane(WALL, g, -0.4, 0.4, y, T, 0); } eave({ ...f, at: (v, h, d) => f.at(v + u, h, d + 0.8) }, w / 2 + 0.3, T, 0.7); }
      for (let i = 0; i + 1 < ends.length; i++) { const [u0, u1] = [ends[i][1], ends[i + 1][0]], c = (u0 + u1) / 2; m.block(TRIM, f, u0, u1, y, y + 0.12, 0, 0.75); thin(f, u0, u1, y + 0.1, 0.72); m.niche(f, c, 1.1, y + 0.2, T - 0.7, { back: EDGE, rise: 0.4, frame: TRIM, line: 0.1 }).fill({ u0: c - 0.55, u1: c + 0.55 }, 0.02); }
      eave(f, l, T, 0.6);
      if (j === 3) { m.block(TRIM, f, -l, l, T, T + 0.7, -0.2, 0); m.pane(TRIM, behind(f, -0.2), -l, l, T, T + 0.7, 0); thin(f, -l, l, T + 0.6); }
    }
    m.lid(ROOF, B, Y[4]);
    // The closed block, two storeys high, stands out a little in the middle.
    for (const [plan, wide] of [[C, true], [about(0, 0, 9.6, 15.6), false]]) { for (const f of sides(plan)) { const l = f.long / 2; m.wall(WALL, f, -l, l, Y[4], Y[5], 0); if (long(f) !== wide || !wide) for (let i = -2; i <= 2 && !wide && long(f); i++) { m.pane(TRIM, f, i * 1.75 - 0.6, i * 1.75 + 0.6, Y[4] + 2.6, Y[4] + 4.4, 0.03); m.pane(abs(i) === 2 ? "stone #a89a80" : "stone #e2dac2", f, i * 1.75 - 0.48, i * 1.75 + 0.48, Y[4] + 2.7, Y[4] + 4.3, 0.04); } if (wide) for (const u of [-l + 1.6, l - 1.6]) { m.pane(TRIM, f, u - 0.5, u + 0.5, Y[4] + 2.9, Y[4] + 3.9, 0.03); m.pane(DARK, f, u - 0.32, u + 0.32, Y[4] + 3, Y[4] + 3.8, 0.04); } eave(f, l, Y[5], 0.9); if (wide) { m.parapet(TRIM, f, -l, l, Y[5], 0.55, { thick: 0.2 }); thin(f, -l, l, Y[5] + 0.45); } } m.lid(ROOF, plan, Y[5]); }
    // The Mukut Mahal, under a bent roof with a small dome at each end, and the flag.
    for (const f of sides(D)) { const l = f.long / 2; m.arcade(f, -l, l, Y[5], Y[6], long(f) ? 5 : 3, { wall: WALL, back: DARK, deep: 0.8, line: TRIM, cusps: 7, spring: 0.6, head: 0.45, post: 0.2 }); eave(f, l + 0.2, Y[6] + 0.1, 1.2); }
    m.mass(TRIM, D, Y[6], Y[6] + 0.3); m.barrel(TRIM, sides(D).find((g) => g.out[1] < -0.9), 0, 5.8, -8.6, 0, Y[6] + 0.3, 1.8, { over: 0.4, droop: 0.4, spikes: 3, spike: 0.9, tip: TIP, parts: 16 });
    for (const x of [-4.1, 4.1]) for (const n of [-2.9, 2.9]) m.dome(TRIM, x, n, Y[6] + 0.3, 1.1, 1.15, { tip: TIP, spike: 0.6, parts: 16 });
    m.turned(TIP, 1.2, 0, [[0.05, Y[6] + 2], [0.04, Y[6] + 4.6]], 6); { const y = Y[6] + 4.5; for (const q of [[[1.2, y, 0], [1.2, y - 0.8, 0], [2.6, y - 0.55, 0]], [[1.2, y - 0.8, 0], [1.2, y, 0], [2.6, y - 0.55, 0]]]) m.s.tri("stone #e0b040", ...q); }
    m.turn(-14.3);
    await put(folder, m, { id, deep: 2.3, name: "Chandra Mahal", building: "w521002319", at: [26.926938, 75.823504], notes: `Outline from OpenStreetMap. Its seven storeys are in https://www.incredibleindia.gov.in/en/rajasthan/jaipur/city-palace. No published height was found, so about 27 m to the roof follows ${SAT}. The storeys, galleries, red niches, railings and colors of the court side were compared with a photo on Wikimedia Commons. The other long side is drawn the same, and the short sides are estimates.` });
  },

  // A museum in the Indo-Saracenic style: two storeys of arcades, kiosks at every corner, and a hall that rises in tiers to a dome.
  async "albert-hall"(id) {
    const m = jaipur(mughal()), WALL = "ashlar #d8bf95", TRIM = "stone #eee3cb", EDGE = "stone #c3a478", ROOF = "stone #cbb592", DOME = "stone #ece2cd", RED = "stone #b98a63";
    const kiosk = (x, n, y, r, o = {}) => m.chhatri(x, n, y, { r, h: r * 1.5, rise: r, stone: TRIM, dome: DOME, eave: EDGE, tip: TIP, sides: 8, out: r * 0.4, spike: r * 0.6, arches: r > 1.3, parts: 18, ...o });
    const part = (plan, y0, T, { floors = 1, pitch = 3.4, skip = () => false, open = true, rail = true } = {}) => {
      const one = (T - max(y0, 0.9)) / floors;
      for (const f of sides(plan)) {
        if (skip(f)) continue;
        const l = f.long / 2, n = max(1, round(f.long / pitch));
        if (y0 < 0.9) m.wall(RED, f, -l, l, y0, 0.9, 0.12);
        for (let j = 0; j < floors; j++) { const a = max(y0, 0.9) + one * j; if (open && f.long > 5) m.arcade(f, -l, l, a, a + one, n, { wall: WALL, back: "stone #7a6047", deep: 1.7, line: TRIM, cusps: 7, spring: 0.58, head: 0.95, post: 0.22 }); else m.wall(WALL, f, -l, l, a, a + one, 0, windows(m, f, 3, [[a + 0.9, a + one - 1.1]], 1.4, { frame: TRIM, side: WALL })); m.mould(EDGE, f, -l, l, [[0, a + one - 0.55], [1, a + one - 0.85], [1, a + one - 0.72], [0, a + one - 0.25]]); m.row(EDGE, f, -l, l, 1.1, 0.16, a + one - 1.05, a + one - 0.62, 0, 0.6); m.mould(TRIM, f, -l, l, [[0.02, a + 0.02], [0.1, a + 0.1], [0.1, a + 0.24], [0.02, a + 0.3]]); }
        if (rail) m.parapet(TRIM, f, -l, l, T, 0.85, { dark: "stone #8a755a", pitch: 0.75 });
      }
      m.lid(ROOF, plan, T);
    };
    // The lower wings around two light courts, then the taller hall between them.
    part([[-33.2, -17], [32.4, -17], [32.4, 18.4], [-33.2, 18.4]], -0.3, 8.6);
    part(box(-12.6, 10.7, 18.4, 26.6), -0.3, 9.8, { skip: (f) => f.out[1] < -0.9 });
    // The carriage porch on the south.
    { const p = box(-4.5, 2.1, -29, -17), T = 6.6; for (const f of sides(p)) { if (f.out[1] > 0.9) continue; const l = f.long / 2, n = f.long > 8 ? 2 : 1, step = f.long / n; m.wall(WALL, f, -l, l, 0, T, 0, Array.from({ length: n }, (_, i) => ({ u0: -l + step * i + 0.9, u1: -l + step * (i + 1) - 0.9, y0: 0, y1: 5.2, deep: 0.9, arch: true, rise: 2.6, open: true, side: TRIM }))); m.pane(WALL, behind(f, -0.9), -l, l, 5.2, T, 0); m.mould(EDGE, f, -l, l, [[0, T - 0.4], [1, T - 0.75], [1, T - 0.62], [0, T - 0.1]]); m.parapet(TRIM, f, -l, l, T, 0.8, { dark: "stone #8a755a", pitch: 0.75 }); } m.lid(TRIM, p, T - 0.05, true); m.lid(ROOF, p, T); for (const e of [-1, 1]) kiosk(-1.2 + e * 2.3, -27.8, T, 0.8); }
    for (const [x, n] of [[-33.2, -17], [32.4, -17], [32.4, 18.4], [-33.2, 18.4]]) { const p = about(x * 0.945, n * 0.9, 5.4, 5.4); part(p, -0.3, 10.8, { open: false }); kiosk(x * 0.945, n * 0.9, 10.8, 1.95); }
    for (const e of [-1, 1]) { const x = e * 19; part(box(x - 7, x + 7, -9, 10.5), 8.6, 11.6, { pitch: 2.8 }); for (const a of [-1, 1]) for (const b of [-1, 1]) kiosk(x + a * 5.7, 0.75 + b * 8.4, 11.6, 0.95); kiosk(x, 0.75, 11.6, 2.3, { h: 2.2 }); }
    part(box(-10, 9.2, -12.5, 14), 8.6, 13.8, { pitch: 3.2 });
    for (const a of [-1, 1]) for (const b of [-1, 1]) kiosk(-0.4 + a * 7.9, 0.75 + b * 11.5, 13.8, 1.35);
    part(box(-7, 6.2, -6, 7.5), 13.8, 17.6, { pitch: 2.7 });
    for (const a of [-1, 1]) for (const b of [-1, 1]) kiosk(-0.4 + a * 5.3, 0.75 + b * 5.4, 17.6, 0.95);
    { const p = ngon(3.6, 8, [-0.4, 0.75]); for (const f of sides(p)) m.arcade(f, -f.long / 2, f.long / 2, 17.6, 20.8, 1, { wall: TRIM, back: "stone #7a6047", deep: 0.8, spring: 0.6, head: 0.6 }); m.lid(ROOF, p, 20.8); m.eave(EDGE, p, 20.9, 1.3, 0.5, { pitch: 1.4 }); m.mass(TRIM, grow(p, -0.2), 20.8, 21.5); m.dome(DOME, -0.4, 0.75, 21.5, 3.3, 3.2, { tip: TIP, spike: 1.6, parts: 32, bulb: 0.05 }); }
    for (const x of [-9.5, 7.6]) kiosk(x, 24.4, 9.8, 1.3);
    m.turn(-12.5);
    await put(folder, m, { id, deep: 3.7, name: "Albert Hall Museum", building: "w229590208", at: [26.91168, 75.819503], notes: `Outline from OpenStreetMap. No published height was found. The heights of the wings and of the middle, about 20 m to the terrace under the dome, follow ${SAT}, and the dome above it is estimated. The arcades, kiosks and colors ${LOOK}.` });
  },

  // Two storeys above the water, with an eight-sided tower at each corner, a pavilion on each side, and trees on the roof.
  // Compared with this photo by Jakub Hałun (CC BY-SA 4.0): https://commons.wikimedia.org/wiki/File:20191218_Jal_Mahal_Palace_in_Jaipur_1429_9234.jpg. It shows one side, and the others are drawn the same.
  async "jal-mahal"(id) {
    const m = jaipur(mughal()), { s } = m, WALL = "stone #ddb983", TRIM = "stone #e8d0a2", EDGE = "stone #c79c66", DOME = "stone #e2cda6", FLOOR = "stone #c9a27c", BACK = "stone #7b5a3c";
    const plan = box(-27.2, 27.9, -28, 29.4), T = 9.8, MID = 4.4, LOW = -5;
    for (const f of sides(plan)) {
      const l = f.long / 2, low = [[2.6, 2, 1], [5, 1.9, 1], [7.7, 2.1, 1], [10.6, 2.2, 1], [13.6, 2.2, 1], [17.4, 2.1, 1], [20.3, 1.3, 0.6]], arches = [m.niche(f, 0, 2, 0.1, 2.95, { deep: 1, rise: 0.9, back: DARK, side: WALL })];
      for (const [i, [u, w, k]] of low.entries()) for (const e of [-1, 1]) arches.push(i === 1 ? m.niche(f, e * u, 1, 0.1, 2.1, { deep: 0.3, rise: 0, back: DARK, side: WALL }) : m.niche(f, e * u, w, 0.1, 0.5 + 2.5 * k, { deep: 1, rise: w * 0.42, back: i ? BACK : DARK, side: WALL, frame: TRIM, line: 0.09 }));
      m.wall(WALL, f, -l, l, LOW, MID, 0, arches); m.block(EDGE, f, -l, l, LOW, 0.12, 0, 0.7);
      const upper = [[7.3, 1.4, 5, 7], [11.2, 1.4, 5, 7.4], [16.3, 1, 6.1, 7.1], [20.8, 1, 5.9, 6.8], [25.4, 1.1, 4.9, 6.9]];
      m.wall(WALL, f, -l, l, MID, T, 0, upper.flatMap(([u, w, a, b], i) => [-1, 1].map((e) => m.niche(f, e * u, w, a, b, { deep: 0.25, rise: i === 1 ? 0.4 : 0, back: DARK, side: WALL, frame: TRIM, line: 0.09 }))));
      m.mould(TRIM, f, -l, l, [[0, MID - 0.3], [0.9, MID - 0.05], [0.9, MID + 0.08], [0, MID + 0.12]]); m.mould(EDGE, f, -l, l, [[0, T - 0.35], [0.4, T - 0.2], [0.4, T - 0.08], [0, T]]);
      m.parapet(TRIM, f, -l, l, T, 0.8, { dark: EDGE, pitch: 0.55 });
      // Two outer stairs climb from the ledge to the roof, away from the middle and back.
      for (const e of [-1, 1]) for (let i = 0; i < 16; i++) { const u = e * (18.4 - i * 0.56), y = MID + 0.35 + i * 0.335; m.block(TRIM, f, u - 0.29, u + 0.29, y, y + 0.75, 0, 0.55); m.block(WALL, f, u - 0.29, u + 0.29, MID, y, 0, 0.5); }
      for (const e of [-1, 1]) { const [a, b] = e < 0 ? [-24.2, -18.4] : [18.4, 24.2]; m.block(TRIM, f, a, b, MID + 0.1, MID + 0.85, 0.7, 0.85); m.pane(TRIM, behind(f, 0.7), -b, -a, MID + 0.1, MID + 0.85, 0); }
      // The middle bay: three arches with a balcony, and on the roof a pavilion under a high curved roof.
      const d = 0.9, g = { ...f, at: (u, y, e = 0) => f.at(u, y, e + d) }, w = 3.95;
      for (const e of [-1, 1]) { const q = facet(f, ...(e < 0 ? [[-w, 0], [-w, d]] : [[w, d], [w, 0]])); m.pane(WALL, q, -d / 2, d / 2, MID, T + 0.9, 0); }
      m.arcade(g, -w, w, MID + 0.2, MID + 3.1, 3, { wall: WALL, back: BACK, deep: 0.7, line: TRIM, cusps: 7, spring: 0.62, head: 0.4 }); m.pane(WALL, g, -w, w, MID + 3.1, T + 0.9, 0); m.pane(WALL, g, -w, w, MID, MID + 0.2, 0); m.mould(TRIM, g, -w - 0.2, w + 0.2, [[0, MID + 3.1], [0.8, MID + 2.85], [0.8, MID + 2.95], [0, MID + 3.4]]); m.lattice(g, -w + 0.2, w - 0.2, MID + 0.3, MID + 1, 24, 1, { dark: BACK, line: TRIM, gap: 0.4, d: 0.02 });
      { const y = T + 0.9, H = y + 2.75, back = -5.2, room = [spot(f, -w, d), spot(f, w, d), spot(f, w, back), spot(f, -w, back)]; for (const q of sides(room)) { m.arcade(q, -q.long / 2, q.long / 2, y, H, 3, { wall: TRIM, back: BACK, deep: 0.8, cusps: 7, spring: 0.62, head: 0.35, post: 0.22 }); m.pane(TRIM, q, -q.long / 2, q.long / 2, T, y, 0); m.mould(TRIM, q, -q.long / 2 - 0.5, q.long / 2 + 0.5, [[0, H], [1, H - 0.3], [1, H - 0.18], [0, H + 0.2]]); m.block(TRIM, q, -q.long / 2, q.long / 2, H, H + 1.1, -0.3, 0); }
        m.lid(FLOOR, room, H + 0.2); m.barrel(DOME, f, 0, w * 2, back, d, H + 1.15, 2.3, { over: 0.35, droop: 0.9, spikes: 4, spike: 1, tip: TIP, parts: 18 }); }
    }
    // Eight-sided towers at the corners, two storeys high, each with a kiosk level with the roof.
    for (const [x, n] of [[-28.4, 30.6], [29.1, 30.6], [29.1, -29.6], [-28.4, -29.6]]) {
      const p = ngon(3.2, 8, [x, n]); s.skin(WALL, [lift(p, LOW), lift(p, T)], { cap: false }); m.lid(FLOOR, p, T);
      for (const y of [MID, T]) m.ledge(TRIM, p, [[0, y - 0.35], [0.35, y - 0.15], [0.35, y], [0, y + 0.05]]);
      for (const f of sides(p)) { for (const [a, b] of [[0.2, 2.7], [5, 7.3]]) { m.niche(f, 0, 1.1, a, b, { back: BACK, rise: 0.45, frame: TRIM, line: 0.12 }).fill({ u0: -0.55, u1: 0.55 }, 0.03); m.outline(TRIM, f, 0, 2.2, a - 0.1, b + 0.7, 0.03, 0.08); } m.parapet(TRIM, f, -f.long / 2, f.long / 2, T, 0.8, { dark: EDGE, pitch: 0.55 }); }
      m.chhatri(x, n, T, { r: 2.45, h: 3, rise: 3.1, stone: TRIM, dome: DOME, eave: TRIM, tip: TIP, sides: 8, out: 1.15, spike: 1, arches: true, parts: 28, cover: 1.02 });
    }
    // The roof garden, Chameli Bagh, with its trees. The photo shows five, and their places are estimates.
    m.lid(FLOOR, plan, T);
    { const c = [0.35, 0.7]; for (const a of [-1, 1]) for (const b of [-1, 1]) { const q = about(c[0] + a * 8, c[1] + b * 8, 13.4, 13.4); m.mass(TRIM, q, T, T + 0.3); m.lid("stone #6f8a4a", grow(q, -0.35), T + 0.36); } m.mass(TRIM, ngon(2.3, 8, c), T, T + 0.6); m.lid("stone #6d8f95", ngon(1.9, 8, c), T + 0.63); }
    for (const [x, n, r, h] of [[-13, -11, 4.2, 8.2], [-7, 6, 4.3, 8.6], [-3.5, 13, 3.6, 8], [7.5, 9.5, 3.9, 8.8], [13, -8.5, 3.8, 8.3]]) {
      m.turned("stone #6b5438", x, n, [[0.24, T], [0.16, T + h * 0.5]], 7);
      for (const [a, b, k, y] of [[0, 0, 0.74, 0.46], [0.5, 0.2, 0.56, 0.38], [-0.45, 0.3, 0.56, 0.36], [0, -0.52, 0.55, 0.4], [0.1, 0.1, 0.5, 0.66]]) { const q = r * k, z = T + h * y; m.turned("stone #58713a", x + a * r, n + b * r, [[0.05, z - q * 0.5], [q * 0.75, z - q * 0.35], [q, z], [q * 0.85, z + q * 0.42], [q * 0.45, z + q * 0.72], [0.02, z + q * 0.82]], 9); }
    }
    m.turn(-7);
    await put(folder, m, { id, name: "Jal Mahal", building: "w134990320", at: [26.953427, 75.846148], terrainFit: true, notes: `Outline from OpenStreetMap. Height 0 is the map's ground at the palace, taken as the level of the lake, and the walls go on 5 m below it. The kiosks at the corners and the garden on the roof are in https://en.wikipedia.org/wiki/Jal_Mahal. No published height was found: 9.8 m from the water to the roof is worked out from the palace's width and a photo on Wikimedia Commons, taken in December 2019. Arches, stairs, pavilions, trees and colors of one side were compared with it. The other sides are drawn the same.` });
  },

  // The Vrihat Samrat Yantra: a stair that points at the pole star, and two quarter circles that catch its shadow.
  async "samrat-yantra"(id) {
    const m = jaipur(mughal()), { s } = m, WALL = "stone #dba766", TRIM = "stone #efe6d3", EDGE = "stone #c08a4c", LAT = (27 * PI) / 180, W = 1.55, Y0 = -22.3, Y1 = 21.2, up = (n) => (n - Y0) * tan(LAT) + 0.2, R = 15.15;
    const f = { at: (u, y, d) => [d, y, -u] };
    // The two long walls, with arches through them and a stair between them. Pale stone runs along each edge.
    for (const e of [-1, 1]) {
      const near = e * W, far = e * (W - 0.55), at = (n, y, x) => [x, y, -n], wall = (x, out) => {
        const holes = [[17, 2.6], [12.2, 2.2], [7.8, 1.8]], steps = 44;
        for (let i = 0; i < steps; i++) { const a = Y0 + ((Y1 - Y0) * i) / steps, b = Y0 + ((Y1 - Y0) * (i + 1)) / steps, q = [at(a, -0.5, x), at(b, -0.5, x), at(b, up(b), x), at(a, up(a), x)]; s.quad(WALL, ...(out ? q : q.reverse())); }
        if (out) for (const [n, w] of holes) for (const [y0, y1] of n > 15 ? [[0.3, 5], [6.6, 10.6], [12, 15.4]] : [[0.3, 4.4], [6, up(n - w) - 2.2]]) { if (y1 - y0 < 2) continue; const g = { long: 4, at: (u, y, d = 0) => [x + e * d, y, -(n + e * u)] }; m.pane(DARK, g, -w / 2, w / 2, y0, y1 - w * 0.6, 0.03); s.tri(DARK, g.at(-w / 2, y1 - w * 0.6, 0.03), g.at(w / 2, y1 - w * 0.6, 0.03), g.at(0, y1, 0.03)); m.outline(EDGE, g, 0, w + 0.5, y0, y1 + 0.3, 0.04, 0.14); }
      };
      wall(near, true); wall(far, true);
      { const back = [at(Y1, -0.5, near), at(Y1, -0.5, far), at(Y1, up(Y1), far), at(Y1, up(Y1), near)]; s.quad(WALL, ...(e < 0 ? back : back.reverse())); s.quad(WALL, ...back); }
      s.bar(TRIM, at(Y0, up(Y0) + 0.04, e * (W - 0.27)), at(Y1, up(Y1) + 0.04, e * (W - 0.27)), 0.6, 0.18);
      const inn = [at(Y0, -0.5, far), at(Y1, -0.5, far), at(Y1, up(Y1), far), at(Y0, up(Y0), far)]; s.quad(WALL, ...inn); s.quad(WALL, ...inn.reverse());
    }
    for (let n = Y0; n < Y1 - 0.3; n += 0.42) { const y = max(0.05, up(n) - 0.95); m.pane("stone #cf9a5a", { at: (u, v, d) => [u, v, -(n - d)] }, -W + 0.5, W - 0.5, y - 0.22, y, 0); s.quad("stone #cf9a5a", [-W + 0.5, y, -n], [W - 0.5, y, -n], [W - 0.5, y, -(n + 0.43)], [-W + 0.5, y, -(n + 0.43)]); }
    m.pane(WALL, { at: (u, v, d) => [-u, v, -(Y1 + d)] }, -W, W, -0.5, up(Y1), 0);
    // The kiosk at the top.
    m.mass(TRIM, about(0, Y1 - 1.2, 3.6, 3.6), up(Y1) - 0.5, up(Y1) + 0.05);
    m.chhatri(0, Y1 - 1.2, up(Y1), { r: 1.35, h: 1.75, rise: 1.25, stone: WALL, dome: WALL, eave: EDGE, tip: TIP, sides: 8, out: 0.5, spike: 27 - (up(Y1) + 1.75 + 0.16 + 0.243 + 1.3), arches: true, parts: 20 });
    // The quarter circles lie in the plane of the equator, so their lowest point leans north of the middle.
    const low = 0.4, mid = low + R * cos(LAT), P = Y0 + (mid - 0.2) / tan(LAT), axis = [0, sin(LAT), -cos(LAT)], wide = 1.45;
    const spotOf = (r, a, w) => [r * cos(a), mid - r * sin(a) * cos(LAT) + axis[1] * w, -(P + r * sin(a) * sin(LAT)) + axis[2] * w];
    for (const e of [-1, 1]) {
      const N = 40, A = (i) => { const a = 0.0 + ((PI / 2 - 0.1) * i) / N; return e > 0 ? a : PI - a; };
      for (let i = 0; i < N; i++) {
        const [a, b] = [A(i), A(i + 1)], both = (name, ...q) => { s.quad(name, ...q); s.quad(name, ...q.reverse()); };
        // The curved scale in pale stone, a stair on each side of it, and the wall below.
        both(TRIM, spotOf(R, a, -wide), spotOf(R, b, -wide), spotOf(R, b, wide), spotOf(R, a, wide));
        for (const w of [-1, 1]) { const u = (q, r, k) => spotOf(r, q, w * k); both("stone #cf9a5a", u(a, R + 0.12, wide), u(b, R + 0.12, wide), u(b, R + 0.12, wide + 0.85), u(a, R + 0.12, wide + 0.85)); const g = (q) => { const t = u(q, R + 0.12, wide + 0.85); return [t[0], -0.4, t[2]]; }; const t0 = u(a, R - 0.35, wide + 0.85), t1 = u(b, R - 0.35, wide + 0.85); both(WALL, g(a), g(b), t1, t0); both(WALL, u(a, R + 0.12, wide + 0.6), u(b, R + 0.12, wide + 0.6), u(b, R - 0.35, wide + 0.6), u(a, R - 0.35, wide + 0.6)); both(TRIM, u(a, R - 0.35, wide + 0.6), u(b, R - 0.35, wide + 0.6), t1, t0); }
      }
      // The tall outer ends, each a small tower with a stair.
      const t = spotOf(R, e > 0 ? 0 : PI, 0), x = t[0] + e * 0.75, p = about(x, -t[2], 1.5, 5); m.mass(WALL, p, -0.4, mid - 0.2, TRIM); for (const f of sides(p)) if (abs(f.out[0]) > 0.9) for (const [a, b] of [[0.6, 4], [5.6, 9]]) { m.pane(DARK, f, -0.7, 0.7, a, b, 0.03); m.outline(EDGE, f, 0, 1.8, a - 0.1, b + 0.3, 0.04, 0.14); } m.parapet(WALL, sides(p).find((f) => f.out[0] * e > 0.9), -2.5, 2.5, mid - 0.2, 0.7);
    }
    await put(folder, m, { id, deep: 1, name: "Samrat Yantra", building: "w102878289", at: [26.924481, 75.824898], notes: `The great sundial of the Jantar Mantar. Its place follows OpenStreetMap. The height of 27 m and the slope of 27 degrees, the latitude of Jaipur, are from https://en.wikipedia.org/wiki/Jantar_Mantar,_Jaipur, and the length follows from them. The size of the quarter circles, the arches, the kiosk and the colors ${LOOK}. The sunken floor around it is drawn at street level.` });
  },

  // Suites around a long court, on the cliff above the city.
  async "madhavendra-bhawan"(id) {
    const AT = [26.937492, 75.815729], A = (41 * PI) / 180, ground = groundAt(folder, AT), m = jaipur(mughal());
    const at = (p, q) => ground(p * cos(A) + q * sin(A), -p * sin(A) + q * cos(A)), { over, wing, kiosk, paved } = wings(m, at);
    // The palace fills the southern half of the outline, and a walled yard the northern one.
    const HALL = box(-27, 23.4, -67.8, -2.7), COURT = box(-2.5, 8.5, -52, -10), y = over(HALL, max) + 0.4, H = 10.4, RED = "stone #b8754f", TRIM = "stone #efdcb4";
    paved(grow(COURT, 1), y);
    const [[a, c], [b], [, d]] = HALL, [[e, g], [f], [, h]] = COURT;
    wing(box(a, e, c, d), y, H, { court: "e", line: TRIM, pitch: 3.5 }); wing(box(f, b, c, d), y, H, { court: "w", line: TRIM, pitch: 3.5 }); wing(box(e, f, c, g), y, H, { court: "n", skip: "ew", line: TRIM, pitch: 3.5 }); wing(box(e, f, h, d), y, H, { court: "s", skip: "ew", line: TRIM, pitch: 3.5 });
    // A band of stencilled red on the outer walls.
    for (const k of sides(HALL)) { const l = k.long / 2; m.pane(RED, k, -l, l, y + H / 2 + 0.35, y + H / 2 + 0.7, 0.03); m.pane(RED, k, -l, l, y + H - 0.75, y + H - 0.5, 0.03); }
    // Each suite has its own small room and curved roof above the terrace.
    for (const [x0, w] of [[(a + e) / 2, 14], [(f + b) / 2, 9.5]]) for (let i = 0; i < 4; i++) { const q = -60 + i * 16.4, p = about(x0, q, w, 6.4), t = y + H; wing(p, t, 3.3, { floors: 1, blind: false, pitch: 2.5, crest: false }); m.barrel("stone #e3c897", sides(p).find((n) => n.out[1] < -0.9), 0, w, -6.4, 0, t + 3.3, 1.5, { spikes: 2, tip: TIP, over: 0.5 }); }
    for (const [p, q] of [[a + 1.9, c + 1.9], [b - 1.9, c + 1.9], [a + 1.9, d - 1.9], [b - 1.9, d - 1.9], [-1.8, c + 2.4], [-1.8, d - 2.4]]) kiosk(p, q, y + H, 1.75);
    // The yard: low ranges on its west and north, and a wall on the east.
    { const Y = box(-24, 21, 10, 52), v = over(Y, max) + 0.3; paved(box(-26, 25, -3, 56), v);
      wing(box(-35.4, -23.5, 9, 58.4), v, 7.2, { court: "e", line: TRIM }); wing(box(-23.5, 23, 52, 58.6), v, 4.4, { court: "s", floors: 1, skip: "w" }); wing(box(23, 30.2, -2.7, 62.5), v, 4.4, { court: "w", floors: 1, line: TRIM }); }
    m.turn(-41);
    await put(folder, m, { id, name: "Nahargarh Fort", building: "r2181610", at: AT, terrainFit: true, notes: `The Madhavendra Bhawan, the palace in Nahargarh Fort. Outline from OpenStreetMap. No published height was found, so the walls follow ${SAT}, and stand on the map's own ground. The rooms on the roof, the yard's low buildings, kiosks and colors ${LOOK}.` });
  },
};
for (const [id, draw] of Object.entries(list)) if (!only || only === id) await draw(id);
