// The palace of Amber Fort: four courts in a row along its ridge, with the Ganesh Pol, the pillared Diwan-i-Am, the garden court and the old zenana.
// Walls, courts and gates stand where OpenStreetMap has them, and on the map's own hill, so build the place first and run this again after its ground changes.
// The lake side was compared with this photo by A.Savin (FAL): https://commons.wikimedia.org/wiki/File:Jaipur_03-2016_04_Amber_Fort.jpg
// Heights are estimates that follow Google's Open Buildings 2.5D heights (https://developers.google.com/earth-engine/datasets/catalog/GOOGLE_Research_open-buildings-temporal_v1).
//   node --experimental-strip-types site/scripts/art/jaipur-amber-fort.mjs places/in/jaipur
import { about, AMBER, behind, box, DARK, groundAt, grow, jaipur, mughal, ngon, put, sides, TIP, wings } from "./jaipur-kit.mjs";

const { abs, cos, max, PI, round, sin } = Math, folder = process.argv[2], AT = [26.986069, 75.850402], TURN = 33;
const { WALL, DEEP, TRIM, FLOOR, ROOF, DOME } = AMBER, RED = "stone #b0694c", MARBLE = "stone #ece4d6", CREAM = "stone #ead9b6", GREEN = "stone #6f8a4a", WATER = "stone #6d8f95", OCHRE = "stone #c8813f", BLUE = "stone #7f95a0", ROSE = "stone #a9543d";
const m = jaipur(mughal()), ground = groundAt(folder, AT), A = (TURN * PI) / 180;
// The palace is drawn square to its own walls: p to the east-southeast, q to the north-northeast.
const up = (p, q) => ground(p * cos(A) + q * sin(A), -p * sin(A) + q * cos(A));
const { nameOf, over, foot, wing, block, kiosk, tower, paved } = wings(m, up, AMBER);
/** A court's floor lies just above the highest ground inside it. */
const floor = (plan) => over(plan, max) + 0.25;

const COURTS = { parade: box(-26, 37.7, 73.6, 154.7), hall: box(-6.8, 38.2, 15.2, 61.4), garden: box(-10, 25.8, -38.3, 5.3), zenana: box(-7.4, 32.5, -116.6, -51.9) };
const Z = Object.fromEntries(Object.entries(COURTS).map(([k, plan]) => [k, floor(plan)]));

// ---- The parade court, Jaleb Chowk: two storeys of arcades for horses and guards, with a gate on the east and one on the west.
{ const y = Z.parade, H = 7.6; paved(box(-28, 38, 66.8, 164.8), y);
  wing(box(-28.4, 43.3, 164.7, 171.3), y, H, { court: "s" });
  wing(box(37.7, 43.8, 66.8, 104.5), y, H, { court: "w", skip: "n" }); wing(box(37.7, 43.8, 121.5, 164.7), y, H, { court: "w", skip: "ns" });
  wing(box(-42.6, -26.4, 73.6, 125.4), y, H, { court: "e" }); wing(box(-36, -26.2, 138.6, 164.7), y, H, { court: "e" });
  // Suraj Pol, the Sun Gate, looks east and is plain in the photo, with no domes above the wall. Chand Pol, the Moon Gate, looks west.
  for (const [p, q, w, d, tall] of [[40.8, 113, 16.6, 9, 9.6], [-31.4, 132, 13, 11, 12]]) {
    const plan = about(p, q, d, w), low = foot(plan), T = y + tall;
    for (const f of sides(plan)) {
      const h = f.long / 2, main = abs(f.out[0]) > 0.9;
      m.wall(WALL, f, -h, h, low, T, 0, main ? [m.niche(f, 0, 6, y, y + 8.4, { deep: 1.4, rise: 3.6, back: null, side: TRIM, frame: RED, line: 0.35 }), ...[-1, 1].flatMap((e) => [[1, 4.2], [5, 8]].map(([a, b]) => m.niche(f, e * (h - 2), 1.6, y + a, y + b, { deep: 0.4, rise: 1, back: DEEP, frame: TRIM })))] : []);
      if (main) { m.wall(CREAM, f, -3, 3, y, y + 8.4, -1.4, [{ u0: -1.9, u1: 1.9, y0: y, y1: y + 5.6, deep: 0.2, arch: true, rise: 2.2, open: true }]); m.tunnel(DEEP, f, -1.9, 1.9, y, y + 4.6, -1.6, -d / 2); if (tall > 11) m.lattice(f, -4.6, 4.6, y + 9.3, y + 11.2, 7, 1, { dark: DARK, line: TRIM, arch: true, gap: 0.35 }); }
      m.mould(DEEP, f, -h, h, [[0, T - 1], [0.9, T - 1.35], [0.9, T - 1.2], [0, T - 0.7]]); m.merlons(WALL, f, -h, h, T, { pitch: 1.2, high: 0.8 });
    }
    m.lid(ROOF, plan, T); if (tall < 11) continue; for (const e of [-1, 1]) kiosk(p, q + e * (w / 2 - 2.4), T, 1.6); m.barrel(DOME, sides(plan).find((f) => f.out[0] > 0.9), 0, 5.4, -d / 2 - 1.8, -d / 2 + 1.8, T + 1.9, 1.3, { spikes: 3, tip: TIP }); for (const e of [-1, 1]) for (const o of [-1, 1]) m.square(TRIM, p + e * 1.5, q + o * 2.2, [[0.2, T], [0.16, T + 1.9]]);
  }
}
// ---- The court of public audience, up a stair and through the Lion Gate.
{ const y = Z.hall, H = 8; paved(box(-9.6, 41, 12, 67), y);
  const w = max(y, Z.parade); block([-43.4, -6.8, 13, 67.2], [-29, -21, 36, 62], w, H, "wn"); { const f = sides(box(-43.4, -6.8, 13, 67.2)).find((g) => g.out[0] > 0.9), h = f.long / 2; m.arcade({ ...f, at: (u, v, d) => f.at(u, v, d + 0.05) }, -h, h, w, w + H / 2, 15, { wall: WALL, deep: 0.02, back: DARK, line: TRIM, spring: 0.62, head: 0.75, post: 0.24 }); m.pane(WALL, f, -h, h, y - 1, w + H, 0.02); m.lattice(f, -h, h, w + H / 2 + 0.8, w + H - 0.9, 24, 1, { dark: DARK, line: TRIM, arch: true, gap: 0.62, d: 0.05 }); for (const v of [H / 2, H]) m.mould(DEEP, f, -h, h, [[0, w + v - 0.4], [0.8, w + v - 0.65], [0.8, w + v - 0.55], [0, w + v - 0.1]]); m.merlons(WALL, f, -h, h, w + H, { pitch: 1.15, high: 0.9 }); }
  for (const q of [15.5, 33]) kiosk(-40, q, w + H, 1.6);
  wing(box(-6.8, 41.7, 61.4, 66.9), max(y, Z.parade - 3), 6.4, { court: "s", floors: 1 });
  // Sattais Kacheri: rows of open arches where clerks worked, along the edge above the lake.
  wing(box(41, 49.2, 15, 38.6), y, 5.4, { court: "w", floors: 1, crest: true }); wing(box(41, 48.6, 38.6, 61.4), y, 5.4, { floors: 1, skip: "s", blind: false });
  // Tall blind arches between the three towers on the lake side, under a row of small windows.
  { const f = sides(box(41, 48.6, 38.6, 61.4)).find((g) => g.out[0] > 0.9), low = max(y - 6.5, foot(box(41, 48.6, 38.6, 61.4)) + 3); for (const [a, b, n] of [[39.7, 45.1, 4], [51.4, 55.1, 3]]) for (let i = 0; i < n; i++) { const u = a + ((b - a) * (i + 0.5)) / n - 50; m.niche(f, u, 0.85, low, y + 1.9, { back: "stone #8b5f33", rise: 0.5, frame: TRIM, line: 0.1 }).fill({ u0: u - 0.425, u1: u + 0.425 }, 0.03); } }
  // The stair and the Lion Gate, at the northwest corner.
  { const lo = Z.parade, hi = max(y, lo) + 0.02, plan = about(-13, 68.6, 9.5, 5), T = hi + 9.4, f = sides(plan).find((g) => g.out[1] > 0.9);
    for (const g of sides(plan)) m.wall(WALL, g, -g.long / 2, g.long / 2, foot(plan), T, 0, g === f ? [m.niche(g, 0, 3.8, hi, hi + 6, { deep: 1.2, rise: 2.3, back: DARK, side: CREAM, frame: RED, line: 0.25 }), ...[-1, 1].map((e) => m.niche(g, e * 3.5, 1.2, hi + 1, hi + 4.4, { deep: 0.3, rise: 0.8, back: OCHRE, frame: TRIM }))] : []);
    m.lid(ROOF, plan, T); m.eave(DEEP, plan, T, 0.9, 0.35); for (const e of [-1, 1]) kiosk(-13 + e * 3.4, 68.6, T, 1.1); }
  // Diwan-i-Am: an open hall of paired columns under a broad eave.
  { const plan = box(19.6, 40.3, 38.8, 57.2), F = y + 1.1, T = F + 6.2, inner = grow(plan, -4.1);
    m.mass(RED, grow(plan, 0.9), y - 1, F, FLOOR); m.ledge(TRIM, grow(plan, 0.9), [[0, F - 0.2], [0.15, F - 0.1], [0.15, F], [0, F]]);
    for (const f of sides(plan)) {
      const h = f.long / 2, n = f.long > 19 ? 6 : 5, step = f.long / n;
      m.wall(RED, f, -h, h, F + 3, T, -0.25, Array.from({ length: n }, (_, i) => ({ u0: -h + step * i + 0.35, u1: -h + step * (i + 1) - 0.35, y0: F + 3, y1: F + 4.9, deep: 0.5, arch: true, rise: 1.6, open: true, side: RED })));
      m.pane(RED, behind(f, -0.75), -h, h, F + 4.9, T, 0);
      for (let i = 0; i <= n; i++) for (const e of i === 0 ? [0.35] : i === n ? [-0.35] : [-0.36, 0.36]) { const [x, , z] = f.at(-h + step * i + e, 0, -0.5); m.square(RED, x, -z, [[0.3, F], [0.3, F + 0.45], [0.19, F + 0.55], [0.17, F + 2.6], [0.33, F + 2.95], [0.33, F + 3.2]]); }
    }
    for (let i = 0; i <= 3; i++) for (let j = 0; j <= 3; j++) m.square(MARBLE, inner[0][0] + (i * (inner[1][0] - inner[0][0])) / 3, inner[0][1] + (j * (inner[2][1] - inner[1][1])) / 3, [[0.34, F], [0.34, F + 0.5], [0.22, F + 0.6], [0.2, F + 4.6], [0.5, F + 5.4], [0.5, T]]);
    m.lid(CREAM, plan, T - 0.05, true); m.mass(RED, plan, T, T + 0.5, ROOF); m.eave(DEEP, plan, T + 0.1, 2.2, 0.85, { pitch: 1.6 });
    for (const f of sides(plan)) m.parapet(CREAM, f, -f.long / 2, f.long / 2, T + 0.5, 0.95, { dark: DARK, pitch: 0.7 });
    m.barrel(CREAM, sides(plan).find((f) => f.out[1] < -0.9), 0, 12, -14, -5, T + 0.6, 2.1, { spikes: 3, tip: TIP, over: 0.2 });
  }
}
// ---- Ganesh Pol: a painted gate of three storeys between the public court and the private palace.
{ const y = Z.hall, plan = box(4.9, 23.8, 9, 18.5), F = y + 2.2, T = F + 12.4, low = foot(plan);
  for (const f of sides(plan)) {
    const h = f.long / 2, id = nameOf(f.out), holes = [];
    if (id === "n") {
      holes.push({ u0: -3.4, u1: 3.4, y0: F, y1: F + 8.6, deep: 1.7, arch: true, rise: 4, side: CREAM, open: true });
      for (const e of [-1, 1]) for (const [a, b] of [[0.7, 3.9], [4.8, 8]]) holes.push(m.niche(f, e * 6.55, 3.1, F + a, F + b, { deep: 0.9, rise: 1.7, back: CREAM, side: CREAM, frame: OCHRE, line: 0.14 }));
    }
    m.wall(id === "n" ? CREAM : WALL, f, -h, h, low, T, 0, holes);
    if (id !== "n") continue;
    // The back of the great arch, with the door.
    m.wall(CREAM, f, -3.4, 3.4, F, F + 8.6, -1.7, [m.niche(f, 0, 2.7, F, F + 4.2, { deep: 1, rise: 1.6, back: DARK, side: ROSE })]);
    for (const e of [-1, 1]) for (const [a, b] of [[0.6, 2.4], [2.8, 4.4]]) { m.outline(OCHRE, f, e * 2.5, 1.2, F + a, F + b, -1.66, 0.09); m.pane(BLUE, f, e * 2.5 - 0.42, e * 2.5 + 0.42, F + a + 0.2, F + b - 0.2, -1.67); }
    m.outline(ROSE, f, 0, 5.6, F + 4.8, F + 6, -1.66, 0.1); m.pane(OCHRE, f, -1, 1, F + 5, F + 5.8, -1.65);
    // Painted bands and flower panels around the arches.
    m.outline(ROSE, f, 0, 7.9, F + 0.1, F + 9.2, 0.03, 0.3); m.outline(BLUE, f, 0, 7.2, F + 0.1, F + 8.85, 0.04, 0.12);
    for (const e of [-1, 1]) { m.outline(ROSE, f, e * 6.55, 5, F + 0.1, F + 4.35, 0.03, 0.18); m.outline(ROSE, f, e * 6.55, 5, F + 4.4, F + 8.75, 0.03, 0.18); for (const v of [-2, 2]) for (const [a, b] of [[0.6, 1.9], [2.2, 3.8], [4.9, 6.2], [6.5, 8.1]]) m.pane(b < 5 ? OCHRE : BLUE, f, e * 6.55 + v - 0.2, e * 6.55 + v + 0.2, F + a, F + b, 0.03); for (const y1 of [3.9, 8]) for (const v of [-1.15, 1.15]) m.pane(ROSE, f, e * 6.55 + v - 0.24, e * 6.55 + v + 0.24, F + y1 - 0.55, F + y1 - 0.1, 0.035); m.pane(OCHRE, f, e * 2.5 - 0.35, e * 2.5 + 0.35, F + 7.6, F + 8.3, 0.035); }
    // Suhag Mandir on top: three lattice windows from which the women of the palace looked down.
    for (const u of [-6.3, 0, 6.3]) { const w = u ? 4.4 : 5.2; m.lattice(f, u - w / 2, u + w / 2, F + 9.75, F + 11.7, 5, 1, { dark: DARK, line: MARBLE, arch: true, gap: 0.24 }); m.outline(OCHRE, f, u, w + 0.35, F + 9.6, F + 11.85, 0.04, 0.1); }
    m.mould(DEEP, f, -h, h, [[0, F + 9.1], [0.35, F + 9.25], [0.35, F + 9.4], [0, F + 9.5]]);
  }
  // Behind the arch, toward the garden, a balcony of arches.
  m.lid(ROOF, plan, T); m.eave(DEEP, plan, T + 0.05, 1.5, 0.6, { pitch: 1.5 });
  for (const f of sides(plan)) m.parapet(CREAM, f, -f.long / 2, f.long / 2, T, 0.7, { dark: DARK, pitch: 0.7 });
  const n = sides(plan).find((f) => f.out[1] > 0.9);
  for (const e of [-1, 1]) { const p = 14.35 + e * 6.4, q = 14; m.mass(CREAM, about(p, q, 4.6, 4.6), T, T + 1.4); m.dome(DOME, p, q, T + 1.4, 2.1, 2, { tip: TIP, spike: 1.1, bulb: 0.05 }); }
  { const g = { at: (u, y0, d) => n.at(u, y0, d) }; m.mass(CREAM, box(14.35 - 3.6, 14.35 + 3.6, 12, 16.2), T, T + 1.5); m.barrel(DOME, g, 0, 7, -6.6, -2.2, T + 1.55, 1.7, { spikes: 3, tip: TIP, over: 0.45 }); }
  for (const p of [5.7, 23]) for (const q of [17.7]) kiosk(p, q, T, 0.85);
  // The stair up from the court.
  for (let i = 0; i < 11; i++) m.mass(FLOOR, box(8.4 - i * 0.12, 20.3 + i * 0.12, 18.4, 18.6 + 0.42 * (i + 1)), y - 1, F - 0.2 * (i + 0.5));
}
// ---- The garden court: the Jai Mandir with its mirror rooms on the lake side, the Sukh Niwas across from it.
{ const y = Z.garden, H = 8.4, R = max(y, Z.hall); paved(box(-14, 26, -38.4, 9.2), y);
  wing(box(-44, 4.9, 7.4, 13), R, 8.4, { court: "s", skip: "e" }); wing(box(23.8, 47.8, 5.6, 15), R, 8.4, { court: "s", skip: "w" });
  block([-44, -10, -38.5, 7.4], [-28.5, -21.5, -32, 1], y, H, "w"); for (const [p, q] of [[-13.6, -34.5], [-13.6, 3], [-40, -15]]) kiosk(p, q, y + H, 1.6);
  // Sukh Niwas: three painted arches and lattices around a channel of cool water.
  { const f = sides(box(-44, -10, -38.5, 7.4)).find((g) => g.out[0] > 0.9), h = f.long / 2; m.arcade(f, -h, h, y, y + 5, 9, { wall: CREAM, back: "stone #b98f63", deep: 1.6, line: OCHRE, cusps: 9 }); m.arcade(f, -h, h, y + 5, y + H, 13, { wall: CREAM, back: DARK, deep: 1.2, line: BLUE, spring: 0.7, head: 0.6 }); m.mould(DEEP, f, -h, h, [[0, y + 4.8], [1.4, y + 4.3], [1.4, y + 4.45], [0, y + 5.1]]); m.mould(DEEP, f, -h, h, [[0, y + H - 0.2], [0.9, y + H - 0.5], [0.9, y + H - 0.4], [0, y + H]]); m.parapet(CREAM, f, -h, h, y + H, 0.8, { dark: DARK, pitch: 0.7 }); }
  // Jai Mandir, also called Diwan-i-Khas and Sheesh Mahal: marble arches on paired columns, and the Jas Mandir on its roof.
  { const plan = box(25.8, 46.8, -28, -1.8), T = y + 6.8, low = foot(plan); m.lid(ROOF, plan, T);
    for (const f of sides(plan)) { const h = f.long / 2, id = nameOf(f.out);
      if (id === "w") { m.arcade(f, -h, h, y + 0.6, T - 0.6, 7, { wall: MARBLE, back: "stone #b9b8b0", deep: 2.6, spring: 0.6, head: 0.5, cusps: 9, post: 0.2 }); m.pane(MARBLE, f, -h, h, y, y + 0.6, 0); m.pane(MARBLE, f, -h, h, T - 0.6, T, 0); m.lattice({ at: (u, a, d) => f.at(u, a, d - 2.65) }, -h + 1, h - 1, y + 1, y + 3.4, 21, 3, { dark: "stone #d7d2c2", line: "stone #8f9a9b", d: 0.1 }); }
      else m.wall(WALL, f, -h, h, low, T, 0, id === "e" ? Array.from({ length: 7 }, (_, i) => m.niche(f, (i - 3) * 3.5, 1.9, y + 1, y + 4.6, { deep: 0.8, rise: 1.2, back: DARK, frame: TRIM })) : []); }
    m.eave(DEEP, plan, T - 0.3, 1.9, 0.75, { pitch: 1.7 }); for (const f of sides(plan)) m.parapet(MARBLE, f, -f.long / 2, f.long / 2, T, 0.9, { dark: DARK, pitch: 0.7 });
    const up1 = box(30.5, 45.8, -23.5, -6.3), t = T + 4.2;
    for (const f of sides(up1)) { const h = f.long / 2; m.arcade(f, -h, h, T, t, round(f.long / 3.1), { wall: CREAM, back: "stone #a88f70", deep: 0.9, line: OCHRE, spring: 0.62, head: 0.8 }); }
    m.lid(ROOF, up1, t); m.eave(DEEP, up1, t + 0.05, 1.3, 0.5, { pitch: 1.5 });
    const f = sides(up1).find((g) => g.out[0] < -0.9); m.mass(CREAM, box(34.6, 41.6, -20.5, -9.3), t, t + 0.9); m.barrel(DOME, f, 0, 10.6, -11, -4.2, t + 0.9, 2, { spikes: 3, tip: TIP }); for (const e of [-1, 1]) kiosk(38.1, -14.9 + e * 7.2, t, 1.15); for (const [p, q] of [[28, -26], [28, -3.8]]) kiosk(p, q, T, 1.35, { stone: MARBLE });
  }
  wing(box(25.8, 40.5, -1.8, 5.6), y, 7.4, { court: "w", skip: "ns" }); 
  // The garden, a star of beds around a pool.
  { const c = [8, -16], g = y + 0.45, N = 6, K = box(-7, 23, -33, 2); m.ledge(MARBLE, K, [[0, y], [0, y + 0.3], [-0.5, y + 0.3], [-0.5, y]]); m.lid(GREEN, grow(K, -0.6), y + 0.12);
    for (let i = 0; i < N; i++) { const a = (i / N) * 2 * PI, at = [c[0] + 9.2 * cos(a), c[1] + 9.2 * sin(a)]; m.mass(MARBLE, ngon(3.3, 6, at, (a * 180) / PI), y, g); m.lid(GREEN, ngon(2.9, 6, at, (a * 180) / PI), g + 0.05); m.mass("stone #587a3c", ngon(1.4, 6, at, (a * 180) / PI), g, g + 0.55); }
    m.mass(MARBLE, ngon(4.2, 6, c), y, g + 0.1); m.lid(WATER, ngon(3.7, 6, c), g + 0.13); m.turned(MARBLE, ...c, [[0.5, g], [0.3, g + 0.6], [1.1, g + 0.95], [1.2, g + 1.05], [0.2, g + 1.05], [0.12, g + 1.7], [0.3, g + 1.85], [0.01, g + 2]], 12); }
}
// ---- The oldest part, Man Singh's palace: rooms for his queens around a court with an open pavilion.
{ const y = Z.zenana, H = 9.2, R = max(y, Z.garden); paved(box(-7.5, 32.6, -116.7, -51.8), y);
  wing(box(-43.8, 46.8, -51.9, -38.4), max(y - 4, Z.garden), H, { court: "s", skip: "", floors: 2 });
  wing(box(-17, -7.4, -102.4, -51.9), y, H, { court: "e", skip: "" }); wing(box(-43.7, -17, -102.4, -51.9), y - 4, H - 1.2, { skip: "e" }); wing(box(-33.9, -7.4, -136, -102.4), y, H, { court: "", skip: "n" });
  wing(box(-7.4, 25.2, -136.2, -116.6), y, H, { court: "n", skip: "w" }); wing(box(25.2, 40.2, -126.6, -116.6), y, H, { skip: "w" }); wing(box(32.5, 40.3, -116.6, -51.9), y, H, { court: "w", skip: "s" });
  // The satellite heights are some 5 m higher along the west side of the court, so an upper storey stands there.
  wing(box(-15.8, -8.6, -92, -56), y + H, 4.1, { floors: 1, blind: false, pitch: 3 });
  // Baradari: the open pavilion in the middle of the court.
  { const c = [18.1, -83], plan = about(...c, 10.3, 9.4), F = y + 0.8, T = F + 4.5; m.mass(TRIM, grow(plan, 0.8), y - 0.5, F);
    for (const f of sides(plan)) { const h = f.long / 2; m.wall(CREAM, f, -h, h, F, T, 0, Array.from({ length: 5 }, (_, i) => ({ u0: -h + (f.long / 5) * i + 0.3, u1: -h + (f.long / 5) * (i + 1) - 0.3, y0: F, y1: T - 0.7, deep: 0.5, arch: true, rise: 1.3, open: true }))); m.pane(CREAM, behind(f, -0.5), -h, h, T - 0.7, T, 0); }
    for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) if (i % 3 === 0 || j % 3 === 0) m.square(CREAM, c[0] + (i - 1.5) * 2.1, c[1] + (j - 1.5) * 1.9, [[0.3, F], [0.2, F + 0.4], [0.18, F + 2.8], [0.4, T - 0.1]]);
    m.lid(CREAM, plan, T - 0.05, true); m.lid(ROOF, plan, T); m.eave(DEEP, plan, T, 1.3, 0.5); for (const f of sides(plan)) m.parapet(CREAM, f, -f.long / 2, f.long / 2, T, 0.7, { dark: DARK, pitch: 0.7 }); for (const [p, q] of grow(plan, -1.2)) kiosk(p, q, T, 0.8); }
  // The bastion at the lake side.
  { const plan = box(46.6, 68, -69.8, -58.6), t = max(over(plan, max) + 1, Z.garden - 6); m.range(WALL, FLOOR, plan, foot(plan), t, { rail: 1, trim: DEEP }); for (const f of sides(plan)) m.merlons(WALL, f, -f.long / 2, f.long / 2, t + 1, { pitch: 1.2, high: 0.8 }); wing(box(40.3, 46.7, -69, -51.9), y, 6, { floors: 1, skip: "w" }); }
}
// ---- Eight-sided towers where the outline on the map bulges.
for (const [p, q, r, k, h] of [[-45.4, 9.6, 2.7, "garden", 11.5], [-45.4, -39.8, 2.8, "garden", 11.5], [49.6, 38.6, 2.8, "hall", 8.5], [49.8, 58, 2.9, "hall", 8.5], [49.9, 48.3, 3, "hall", 9.2], [46.6, 9.2, 3.2, "garden", 11], [-44.4, 121.5, 4, "parade", 10]]) tower(p, q, r, Z[k], h);
console.log("Floors in meters above the ground in the middle:", Object.entries(Z).map(([k, v]) => `${k} ${v.toFixed(1)}`).join(", "));

m.turn(-TURN);
await put(folder, m, {
  id: "amber-fort", name: "Amber Fort", building: "r2591473", at: AT, terrainFit: true,
  notes: "The outer walls, the four courts, the Diwan-i-Am and the places of the gates follow OpenStreetMap. Every height is an estimate that follows Google's Open Buildings 2.5D heights, which are blurred to about 4 m. The lake side, its towers and the color were compared with a photo on Wikimedia Commons. The courts' insides, rooms and garden beds weren't. The ramps and outworks below the palace aren't drawn. The courts stand on the ground of the world's terrain tiles, about 90 m between readings, so real steps between them differ.",
});
