// Glasgow's best-known landmarks, as simple sections for their files in `buildings/`: Kelvingrove, the University's main building, the City Chambers, the Cathedral and the Armadillo.
// Their walls, roofs and towers are measured from Scotland's laser scan (LiDAR for Scotland Phase 5, 2020 and 2021). Windows, arches, small ornaments and colors are estimated from openly licensed photos, which SOURCES.md lists.
// Run with: node site/scripts/art/glasgow.mjs places/gb/glasgow
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { above } from "../../../packages/opencities/src/builder/scotland.mjs";

const { PI, cos, sin, round, abs, min, max } = Math;
const SCAN = "https://www.data.gov.uk/dataset/lidar-for-scotland-phase-5-dsm", PANE = "#3b434a", LEAD = "#8d9396", GLASS = "#8b9ba1", SLATE = "#5a6066";

/**
 * A drawing board for one building. Spots are [u, v] in meters: `turn` is how far u is turned from east, counterclockwise in degrees, and v is a quarter turn further. `east` and `north` are where [0, 0] lies from `at`.
 * `lift(u, v)` says how far the ground there is above the building's average, for one on a slope, where heights were measured from the ground beside them.
 */
function board({ at, turn, east = 0, north = 0, wall, trim, lift }) {
  const sections = [], a = (turn * PI) / 180;
  const place = ([u, v]) => { const x = east + u * cos(a) - v * sin(a), y = north + u * sin(a) + v * cos(a); return [at[0] + y / 111320, at[1] + x / (111320 * cos((at[0] * PI) / 180))].map((n) => round(n * 1e7) / 1e7); };
  /** Which way a slope faces on the compass, for +u, -u, +v or -v. */
  const toward = (way) => ((90 - turn - { "+u": 0, "+v": 90, "-u": 180, "-v": 270 }[way]) % 360 + 360) % 360;
  const plan = (outline, base, top, color = wall, o = {}) => {
    const up = lift ? lift(outline.reduce((s, p) => s + p[0], 0) / outline.length, outline.reduce((s, p) => s + p[1], 0) / outline.length) : 0, meters = (v) => round(v * 100) / 100;
    if (meters(top + up) < 0.3) return; // Below the average ground, as at the foot of a slope.
    sections.push({ outline: outline.map(place), ...(base && base + up > 0 && { base: meters(base + up) }), top: meters(top + up), windows: "none", wall: color, roofColor: LEAD, ...o });
  };
  const box = (u0, u1, v0, v1, base, top, color, o) => plan([[u0, v0], [u1, v0], [u1, v1], [u0, v1]], base, top, color, o);
  const round8 = (u, v, r, base, top, color, o) => plan(Array.from({ length: 8 }, (_, i) => [u + r * cos(((i + 0.5) * PI) / 4), v + r * sin(((i + 0.5) * PI) / 4)]), base, top, color, o);
  const square = (u, v, half, base, top, color, o) => box(u - half, u + half, v - half, v + half, base, top, color, o);
  /** Something thin on a wall that faces `way`, such as a window: from a to b along the wall at `line`. */
  const on = (way, line, from, to, base, top, color = PANE, deep = 0.1) => {
    const out = way[0] === "+" ? [line, line + deep] : [line - deep, line];
    if (way[1] === "u") box(...out, from, to, base, top, color); else box(from, to, ...out, base, top, color);
  };
  /** An arched opening: straight, with a narrower top. */
  const arch = (way, line, mid, wide, base, top, color = PANE, deep = 0.1) => { const h = wide / 2; on(way, line, mid - h, mid + h, base, top - h * 0.8, color, deep); on(way, line, mid - h * 0.8, mid + h * 0.8, top - h * 0.8, top - h * 0.3, color, deep); on(way, line, mid - h * 0.45, mid + h * 0.45, top - h * 0.3, top, color, deep); };
  /** The same thing on all four sides of a square tower. */
  const around = (u, v, half, draw) => { for (const [way, line, mid] of [["+u", u + half, v], ["-u", u - half, v], ["+v", v + half, u], ["-v", v - half, u]]) draw(way, line, mid); };
  return { sections, plan, box, round8, square, on, arch, around, toward, wall, trim: trim ?? wall };
}
const spread = (from, to, count, draw) => { const s = (to - from) / count; for (let i = 0; i < count; i++) draw(from + (i + 0.5) * s, s, i); };
const gable = (roofHeight, o) => ({ roof: "gable", roofHeight, roofColor: SLATE, ...o }), tent = (roofHeight, o) => ({ roof: "pointed", roofHeight, roofColor: SLATE, ...o }), dome = (roofHeight, o) => ({ roof: "dome", roofHeight, roofColor: LEAD, ...o });

/** Red sandstone: u runs along the front toward the southeast, and the front faces -v, across the bowling greens. */
function kelvingrove() {
  const b = board({ at: [55.8686, -4.2906], turn: -57.2, east: -1.8, north: -1.9, wall: "#b06b55", trim: "#bd7c66" }), DARK = "#8f5747", { box, round8, square, on, arch, around, trim } = b, M = 2;
  for (const k of [-1, 1]) {
    const span = (p, q) => (k > 0 ? [M + p, M + q] : [M - q, M - p]), at = (p) => M + k * p;
    // The galleries: tall arched windows below, and glass roofs along both sides of a higher nave.
    const [g0, g1] = span(19, 52);
    box(g0, g1, -21, 21, 0, 16.4); box(g0, g1, -21.4, -21, 14.8, 15.6, trim); box(g0, g1, 21, 21.4, 14.8, 15.6, trim);
    for (const s of [-1, 1]) box(g0, g1, ...(s < 0 ? [-19.6, -9.6] : [9.6, 19.6]), 16.4, 19.2, DARK, gable(2.4, { roofColor: GLASS }));
    box(g0, g1, -7, 7, 16.4, 22, DARK, gable(4, { roofColor: GLASS }));
    for (const [way, line] of [["-v", -21], ["+v", 21]]) spread(g0 + 1, g1 - 1, 5, (u, s) => {
      arch(way, line, u, 4.6, 3.2, 12.4, trim, 0.25); arch(way, line + (way === "-v" ? -0.25 : 0.25), u, 3.7, 3.6, 7, PANE); arch(way, line + (way === "-v" ? -0.25 : 0.25), u, 3.7, 7.6, 12, DARK);
      on(way, line, u - s / 2 - 0.4, u - s / 2 + 0.4, 0, 16.4, trim, 0.6);
    });
    spread(g0, g1, 9, (u) => { for (const v of [-20.8, 20.8]) square(u, v, 0.4, 16.4, 18, DARK, tent(0.9, { roofColor: DARK })); });
    // The pavilion at each end, with a domed tower on its two outer corners and a small lantern beside each.
    const [e0, e1] = span(52, 67.6);
    box(e0, e1, -25, 25, 0, 16.4); box(e0, e1, -12, 12, 16.4, 20, DARK, gable(3.2, { ridge: "short" }));
    for (const v of [-25, 25]) {
      const way = v < 0 ? "-v" : "+v", out = v < 0 ? -1 : 1, p = at(58.5);
      b.plan([[p - 4.6, v], [p - 3, v + out * 2], [p + 3, v + out * 2], [p + 4.6, v]], 0, 9.6, trim);
      for (const [y0, y1] of [[2.4, 5], [5.7, 8.4]]) for (const d of [-1.9, 0, 1.9]) on(way, v + out * 2, p + d - 0.7, p + d + 0.7, y0, y1);
      for (const d of [-2.4, 0, 2.4]) arch(way, v, p + d, 1.5, 11.4, 14.2);
      box(at(58.5) - 4.6, at(58.5) + 4.6, v < 0 ? -24.6 : 15.4, v < 0 ? -15.4 : 24.6, 16.4, 22, DARK, tent(5, { roofColor: LEAD }));
      round8(p, v - out * 5, 1.5, 20.6, 23.2, trim); round8(p, v - out * 5, 1.8, 23.2, 25.2, trim, dome(1.8));
    }
    for (const s of [-1, 1]) {
      const u = at(66), v = s * 17.4;
      square(u, v, 2.9, 0, 19.6); square(u, v, 3.2, 18.8, 19.6, trim);
      round8(u, v, 2.5, 19.6, 24.6); around(u, v, 2.35, (way, line, mid) => arch(way, line, mid, 1.3, 20.4, 24));
      round8(u, v, 3, 24.6, 25.3, trim); round8(u, v, 2.5, 25.3, 28.2, trim, dome(2.6, { roofColor: "#a9acab" })); round8(u, v, 0.7, 27.6, 30.2, trim, dome(0.8, { roofColor: "#a9acab" }));
    }
    for (const v of [-9, -4.5, 0, 4.5, 9]) arch(k > 0 ? "+u" : "-u", at(67.6) , v, 2.2, 3.4, 9.6, PANE);
  }
  // The great hall in the middle, whose steep gable stands over the front.
  box(M - 20, M + 20, -24, 20, 0, 18); box(M - 12, M + 12, -21, 17, 18, 36, b.wall, gable(11));
  for (const [way, line] of [["-v", -21], ["+v", 17]]) { spread(M - 9, M + 9, 5, (u) => arch(way, line, u, 2, 20.4, 24)); on(way, line, M - 12, M + 12, 24.6, 25.3, trim, 0.4); spread(M - 5, M + 5, 3, (u) => arch(way, line, u, 1.5, 26.6, 29.4)); }
  for (const u of [M - 12, M + 12]) for (const v of [-21, 17]) square(u, v, 0.8, 24, 28.5, trim, tent(2, { roofColor: DARK }));
  // The front block, between two slim towers, behind a porch of three arches.
  box(M - 17.5, M + 17.5, -31, -22, 0, 21.4, b.wall, tent(4.2, { roofColor: LEAD })); box(M - 17.8, M + 17.8, -31.3, -31, 16.4, 17.2, trim); box(M - 17.6, M + 17.6, -31.25, -31, 9.4, 10, trim);
  spread(M - 14, M + 14, 5, (u) => { for (const d of [-1.45, 0, 1.45]) { arch("-v", -31, u + d, 1.2, 10.6, 13); on("-v", -31, u + d - 0.45, u + d + 0.45, 14, 15.6); } });
  for (const u of [M - 17, M + 17]) {
    square(u, -27.6, 3, 0, 21.4); square(u, -27.6, 3.3, 20.7, 21.4, trim); on("-v", -30.6, u - 0.6, u + 0.6, 10, 14); on("-v", -30.6, u - 0.6, u + 0.6, 16, 19);
    square(u, -27.6, 2.2, 21.4, 26); around(u, -27.6, 2.2, (way, line, mid) => arch(way, line, mid, 1.7, 22, 25.2)); square(u, -27.6, 2.5, 26, 26.5, trim); square(u, -27.6, 1.9, 26.5, 31.2, trim, tent(4.2));
  }
  box(M - 9.4, M + 9.4, -37.4, -31, 0, 8.6); box(M - 9.8, M + 9.8, -37.8, -31, 8.6, 9.3, trim); spread(M - 8.6, M + 8.6, 3, (u) => arch("-v", -37.4, u, 4.3, 0.8, 7, "#2f2a2a")); box(M - 7.4, M + 7.4, -41, -37.4, 0, 0.8, "#a9a096");
  // The two tall towers at the back.
  for (const u of [M - 8.4, M + 8.4]) {
    square(u, 23, 3.4, 0, 33); for (const y of [18, 26, 32.3]) square(u, 23, 3.65, y, y + 0.7, trim);
    around(u, 23, 3.4, (way, line, mid) => { for (const d of [-1, 1]) { arch(way, line, mid + d, 1, 20, 24.6); arch(way, line, mid + d, 1, 27.6, 31.4); } });
    square(u, 23, 2.9, 33, 39.4); around(u, 23, 2.9, (way, line, mid) => arch(way, line, mid, 2.6, 33.8, 38.4)); square(u, 23, 3.3, 39.4, 40.1, trim);
    for (const [p, q] of [[-1, -1], [-1, 1], [1, -1], [1, 1]]) square(u + p * 2.8, 23 + q * 2.8, 0.4, 40.1, 42.4, trim, tent(1.2, { roofColor: DARK }));
    round8(u, 23, 2.2, 40.1, 44.6); around(u, 23, 2.05, (way, line, mid) => arch(way, line, mid, 1, 40.8, 43.8)); round8(u, 23, 2.5, 44.6, 45.1, trim); round8(u, 23, 2.1, 45.1, 48, trim, dome(2.4, { roofColor: "#a9acab" })); round8(u, 23, 0.5, 47.4, 50, trim, tent(1.2, { roofColor: LEAD }));
  }
  box(M - 17, M + 17, 26, 34, 0, 19.6, b.wall, tent(3.4)); spread(M - 15, M + 15, 7, (u) => { arch("+v", 34, u, 2, 3, 8); arch("+v", 34, u, 2, 10, 14.6); });
  return { id: "w26605473", name: "Kelvingrove Art Gallery and Museum", b, says: "The windows, arches, cornices and domes, and all colors, are estimated from photos." };
}

/** Weathered pale sandstone: u runs east along the south front, which looks over Kelvingrove Park. */
function university() {
  const b = board({ at: [55.8716, -4.2883], turn: -12.9, east: -12.2, north: -17.2, wall: "#a08d70", trim: "#b09d80" }), { box, round8, square, on, arch, around, trim } = b, ROWS = { windows: "separate" };
  /** A long range under a slate roof, with a row of dormers and chimneys. */
  const range = (u0, u1, v0, v1, eaves, ridge, { dormers = "" } = {}) => {
    box(u0, u1, v0, v1, 0, ridge, b.wall, { ...ROWS, ...gable(ridge - eaves) });
    const long = u1 - u0 > v1 - v0, [p0, p1] = long ? [u0, u1] : [v0, v1], [q0, q1] = long ? [v0, v1] : [u0, u1];
    for (const side of dormers) spread(p0, p1, round((p1 - p0) / 6.5), (p) => { const q = side === "-" ? q0 + 1.2 : q1 - 1.2; if (long) box(p - 1.1, p + 1.1, q - 1.2, q + 1.2, eaves - 0.4, eaves + 3, trim, gable(1.4, { ridge: "short" })); else box(q - 1.2, q + 1.2, p - 1.1, p + 1.1, eaves - 0.4, eaves + 3, trim, gable(1.4)); });
  };
  const turret = (u, v, r, eaves, top) => { round8(u, v, r, 0, eaves, trim); round8(u, v, r + 0.2, eaves, top, trim, tent(top - eaves - 0.4)); };
  range(-68, -17, -44, -29, 14.5, 19.5, { dormers: "-" }); range(17, 68, -44, -29, 14.5, 19.5, { dormers: "-" });
  range(-17, 17, -44, -29, 20, 27); for (const u of [-17, 17]) for (const v of [-44, -29]) turret(u, v, 1.5, 22, 29);
  // The pavilions at the corners.
  for (const [u0, u1, v0, v1, eaves, ridge, high] of [[-82, -68, -44, -30, 21, 27.6, 31], [68, 81, -44, -29, 24, 30, 33.5], [-81, -66, 29, 43, 22, 30, 32], [71, 84, 27, 43, 22, 30, 32]]) { box(u0, u1, v0, v1, 0, ridge, b.wall, { ...ROWS, ...tent(ridge - eaves) }); for (const u of [u0, u1]) for (const v of [v0, v1]) turret(u, v, 1.3, eaves + 1, high); }
  range(-81, -67, -30, 29, 18, 22.5, { dormers: "-" }); range(70, 81, -29, 27, 18, 22.5, { dormers: "+" }); range(-67, -48, -6, 6, 16, 23.5);
  range(-60, -17, 28, 45, 19.5, 27, { dormers: "+-" }); range(17, 58, 28, 45, 19.5, 27, { dormers: "+-" }); box(-66, -60, 31, 42, 0, 18.5, b.wall, ROWS); box(58, 71, 31, 42, 0, 18.5, b.wall, ROWS); box(-17, -9, 30, 43, 0, 18, b.wall, ROWS); box(9, 17, 30, 43, 0, 18, b.wall, ROWS);
  box(-9, 9, 22, 44, 0, 30, b.wall, { ...ROWS, ...gable(11) }); b.plan([[-9, 44], [9, 44], [7, 49], [3, 51.5], [-3, 51.5], [-7, 49]], 0, 26, b.wall, { ...ROWS, ...tent(8) });
  // Bute Hall, on open arches between the two courts.
  box(-12.6, 12.6, -18, 20, 0, 34, b.wall, gable(11.5)); box(-7, 9, -30, -18, 0, 31, b.wall, { ...ROWS, ...gable(7) });
  for (const [way, line] of [["-u", -12.6], ["+u", 12.6]]) spread(-16, 18, 6, (v, s) => { arch(way, line, v, 3.4, 9.5, 20.4); arch(way, line, v, 3.8, 0, 6, "#4a443c"); on(way, line, v - s / 2 - 0.5, v - s / 2 + 0.5, 0, 23.5, trim, 1); });
  arch("+v", 20, 0, 8, 10, 27); for (const u of [-12.6, 12.6]) for (const v of [-18, 20]) { round8(u, v, 1.7, 0, 29, trim); round8(u, v, 1.9, 29, 38, trim, tent(8)); }
  // The tower over the gate, with its open spire.
  square(0, -39, 6, 0, 55, b.wall); on("-v", -45, -6.3, 6.3, 26.6, 27.4, trim, 0.3); arch("-v", -45, 0, 5, 0, 8.4, "#35312c", 0.12); arch("-v", -45, 0, 4.4, 11.5, 21);
  for (const y of [27, 41.5, 53.6]) square(0, -39, 6.35, y, y + 0.8, trim);
  for (const [p, q] of [[-1, -1], [-1, 1], [1, -1], [1, 1]]) { round8(p * 5.8, -39 + q * 5.8, 1.6, 0, 56, trim); round8(p * 5.8, -39 + q * 5.8, 1.4, 56, 63, trim, tent(5.6, { roofColor: trim })); }
  around(0, -39, 6, (way, line, mid) => { for (const d of [-2, 2]) { arch(way, line, mid + d, 2.2, 30, 39.6); arch(way, line, mid + d, 2.5, 43.4, 52.4); } });
  for (let i = 0; i < 8; i++) { const q = ((i + 0.5) * PI) / 4; square(4.2 * cos(q), -39 + 4.2 * sin(q), 0.55, 55, 62.6, trim, tent(2, { roofColor: trim })); }
  round8(0, -39, 3.6, 55, 61, PANE); round8(0, -39, 4.4, 60.2, 61, trim); round8(0, -39, 3.7, 61, 84.7, trim, tent(23.7, { roofColor: "#8f8068" })); for (const [y, r] of [[66.5, 3.2], [72, 2.4]]) round8(0, -39, r, y, y + 0.7, trim);
  return { id: "r11951", name: "Gilbert Scott Building", b, says: "The spire's open tracery is drawn solid. Windows, dormers, turrets and colors are estimated from photos." };
}

/** Pale sandstone, darkened by soot: the front faces -u, over George Square. */
function cityChambers() {
  const b = board({ at: [55.8612, -4.2486], turn: -11.8, east: 20.5, north: -30.6, wall: "#b8a98c", trim: "#c6b89c" }), { box, round8, square, on, arch, around, trim } = b, ROWS = { windows: "separate" }, DOME = "#a59c80";
  box(-35, -14, -36, 36, 0, 22.5); box(16, 40, -36, 36, 0, 22.5, b.wall, ROWS); box(-14, 16, 12, 36, 0, 22.5, b.wall, ROWS); box(-14, 16, -36, -12, 0, 22.5, b.wall, ROWS); box(-14, 16, -12, 12, 0, 9);
  for (const [u0, u1, v0, v1] of [[-31, -18, -28, -8], [-31, -18, 8, 28], [20, 36, -29, 29], [-16, 18, 16, 32], [-16, 18, -32, -16]]) box(u0, u1, v0, v1, 22.5, 27.6, SLATE, gable(4.2));
  // Its front: a plain ground floor, two rows of columns, and a pediment in the middle.
  for (const [y, deep] of [[7.2, 0.4], [14.2, 0.5], [21, 0.7], [23.6, 0.3]]) on("-u", -35, -36, 36, y, y + 0.7, trim, deep);
  box(-37, -35, -10, 10, 0, 23, trim); box(-37.6, -25, -10.4, 10.4, 23, 29.6, trim, gable(5.6, { roofColor: LEAD, ridge: "short" }));
  spread(-29, 29, 14, (v) => {
    const mid = abs(v) < 10, line = mid ? -37 : -35;
    on("-u", line, v - 0.9, v + 0.9, 1.4, 5.6); arch("-u", line, v, 2, 8.6, 13); on("-u", line, v - 0.9, v + 0.9, 15.6, 19.8);
    for (const [y0, y1] of [[7.9, 14.2], [14.9, 21]]) on("-u", line, v + 1.72, v + 2.42, y0, y1, trim, 0.7);
  });
  for (const v of [-5, 0, 5]) arch("-u", -37.1, v, 3, 0.4, 6.6, "#37322d", 0.12);
  // A domed cupola on each corner.
  for (const [u, v] of [[-32, 32], [36.6, 32], [-32, -32], [36.6, -32]]) {
    square(u, v, 4.4, 0, 25); square(u, v, 4.7, 24.2, 25, trim); around(u, v, 4.4, (way, line, mid) => { on(way, line, mid - 1, mid + 1, 1.4, 5.6); arch(way, line, mid, 2.2, 8.6, 13); on(way, line, mid - 1, mid + 1, 15.6, 19.8); });
    round8(u, v, 3.3, 25, 31.4); around(u, v, 3.05, (way, line, mid) => arch(way, line, mid, 1.7, 26, 30.6)); round8(u, v, 3.8, 31.4, 32.1, trim); round8(u, v, 3.2, 32.1, 37.2, trim, dome(4.4, { roofColor: DOME })); round8(u, v, 0.9, 36.6, 40.2, trim, dome(1.2, { roofColor: DOME }));
  }
  // The great tower behind the front.
  const U = -19.5;
  square(U, 0, 4.9, 0, 40.4); for (const y of [30, 39.7]) square(U, 0, 5.3, y, y + 0.7, trim); around(U, 0, 4.9, (way, line, mid) => { for (const d of [-2, 2]) on(way, line, mid + d - 0.5, mid + d + 0.5, 32, 38); });
  square(U, 0, 4.3, 40.4, 49); around(U, 0, 4.3, (way, line, mid) => { arch(way, line, mid, 3, 41.2, 47.6); for (const d of [-2.7, 2.7]) on(way, line, mid + d - 0.4, mid + d + 0.4, 40.4, 48, trim, 0.5); }); square(U, 0, 5, 49, 49.8, trim);
  for (const [p, q] of [[-1, -1], [-1, 1], [1, -1], [1, 1]]) square(U + p * 4, q * 4, 0.6, 49.8, 53.4, trim, tent(1.6, { roofColor: DOME }));
  round8(U, 0, 3.4, 49.8, 56.4); around(U, 0, 3.15, (way, line, mid) => arch(way, line, mid, 1.7, 50.8, 55.6)); round8(U, 0, 3.8, 56.4, 57, trim); round8(U, 0, 3.2, 57, 62, trim, dome(4.4, { roofColor: DOME })); round8(U, 0, 1.2, 61.4, 64.6, trim); round8(U, 0, 0.9, 64.6, 68.6, trim, tent(3.6, { roofColor: DOME }));
  return { id: "r900378", name: "City Chambers", b, says: "Columns, windows, cupolas and colors are estimated from photos." };
}

/** Dark, sooty sandstone under green copper. u runs east from the great west door, down a slope of nearly 7 m. */
function cathedral() {
  const fall = (u) => 34.8 - 6.8 * min(1, max(0, (u + 20) / 60)), MEAN = 32.6;
  const b = board({ at: [55.8629, -4.2347], turn: 11.5, east: 6.6, north: 12.6, wall: "#857c6d", trim: "#948a7a", lift: () => 34.8 - MEAN }), COPPER = "#93b5a3", { box, round8, square, on, arch, around, trim } = b;
  // Everything here is measured from the ground at the west door, so the drawing board lifts it all alike.
  const from = (u, h) => h + fall(u) - 34.8, M = -2, roof = (h, o) => gable(h, { roofColor: COPPER, ...o });
  const vessel = (u0, u1, half, aisle, wallTop, ridge, low, bays) => {
    box(u0, u1, M - half, M + half, 0, ridge, b.wall, roof(ridge - wallTop));
    for (const s of [-1, 1]) {
      const [v0, v1] = s < 0 ? [M - aisle, M - half] : [M + half, M + aisle], way = s < 0 ? "-v" : "+v", out = s < 0 ? v0 : v1;
      box(u0, u1, v0, v1, 0, low + 2.4, b.wall, { roof: "slope", roofHeight: 2.4, slopeToward: b.toward(way), roofColor: COPPER });
      spread(u0, u1, bays, (u, w) => { arch(way, out, u, 2.6, low - 8, low - 1); arch(way, M + s * half, u, 2.4, low + 3, wallTop - 0.6); on(way, out, u - w / 2 - 0.5, u - w / 2 + 0.5, 0, low + 0.6, trim, 1.1); });
    }
  };
  vessel(-45, -4.5, 6, 12.6, 20.4, 26.4, 12, 8);
  vessel(7.5, 36, 6, 13, from(22, 24), from(22, 31), from(22, 16), 5);
  arch("-u", -45, M, 6.4, 8, 19, PANE); arch("-u", -45, M, 4, 0, 6.4, "#2f2b27", 0.14); arch("-u", -45, M - 9.2, 2, 4, 10); arch("-u", -45, M + 9.2, 2, 4, 10); for (const v of [M - 6, M + 6]) round8(-44.6, v, 1.1, 0, 25, trim, tent(3.4, { roofColor: trim }));
  // The crossing, its two short arms, and the spire.
  box(-4.5, 7.5, M - 14, M + 13, 0, 27.4, b.wall, roof(6.4)); arch("-v", M - 14, 1.5, 5.4, 7, 19); arch("+v", M + 13, 1.5, 5.4, 7, 19);
  square(1.5, M, 5.4, 0, 36.6); square(1.5, M, 5.7, 35.8, 36.6, trim); around(1.5, M, 5.4, (way, line, mid) => { for (const d of [-2.4, 0, 2.4]) arch(way, line, mid + d, 1.4, 28.4, 34.8); });
  for (const [p, q] of [[-1, -1], [-1, 1], [1, -1], [1, 1]]) square(1.5 + p * 4.8, M + q * 4.8, 0.55, 36.6, 40, trim, tent(2.4, { roofColor: trim }));
  round8(1.5, M, 4.7, 36.6, 62, trim, tent(25.4, { roofColor: "#7f7768" })); for (const [y, r] of [[43, 3.9], [51, 2.4]]) round8(1.5, M, r, y, y + 0.8, trim);
  // Lower parts at the east end, the chapter house, and the Blacader Aisle.
  box(36, 45, M - 12, M + 12, 0, from(40, 17.6), b.wall, { roof: "slope", roofHeight: 2.6, slopeToward: b.toward("+u"), roofColor: COPPER }); arch("+u", 36, M, 7, from(36, 19), from(36, 29.4)); for (const v of [-9, -3, 3, 9]) for (const d of [-1.2, 1.2]) arch("+u", 45, M + v + d, 1.5, from(45, 8.4), from(45, 14.6));
  box(40.4, 50.6, 9, 19.6, 0, from(45, 21), b.wall, tent(5, { roofColor: COPPER })); for (const v of [11.6, 17]) { arch("+u", 50.6, v, 1.8, from(50, 3), from(50, 8)); arch("+u", 50.6, v, 1.8, from(50, 10), from(50, 15)); }
  box(-4.5, 7.5, -27, M - 14, 0, from(2, 6.4), b.wall, { roofColor: "#8b8a84" }); spread(-24, -14, 3, (v) => arch("-u", -4.5, v, 1.6, 1, 4.6));
  return { id: "w102152591", name: "Glasgow Cathedral", b, says: "The ground falls about 7 m from the west door to the east end. Windows, buttresses and colors are estimated from photos." };
}

/** The eight silver shells, each as one simple block under one roof, because the building is recent and its architects may hold rights in its design. The outlines are OpenStreetMap's, in meters from `at`, after each shell's highest point in the scan. */
function armadillo() {
  const b = board({ at: [55.858, -4.262], turn: 0, wall: "#b4b9bd" });
  const SHELLS = [
    [14.6, [[-1662, 197.5], [-1662.5, 202.5], [-1658.5, 206.5], [-1655, 209.5], [-1652, 212], [-1663.5, 208.5], [-1667, 207], [-1669.5, 206], [-1668, 202.5], [-1665, 196.5], [-1661.5, 191]]],
    [23, [[-1660, 185.5], [-1657.5, 181.5], [-1652.5, 177.5], [-1652.5, 183], [-1652, 188.5], [-1651, 195.5], [-1650.5, 198.5], [-1648, 202.5], [-1645, 206.5], [-1642.5, 210], [-1639.5, 212.5], [-1637, 214.5], [-1644, 215], [-1646, 214.5], [-1648, 213.5], [-1652, 212], [-1655, 209.5], [-1658.5, 206.5], [-1662.5, 202.5], [-1662, 197.5], [-1661.5, 191]]],
    [31.4, [[-1652, 175], [-1651.5, 173], [-1650.5, 171.5], [-1643, 166], [-1640, 176.5], [-1637, 186], [-1634.5, 192], [-1631, 200], [-1626.5, 209], [-1622, 216.5], [-1632, 217], [-1634, 216.5], [-1635.5, 215.5], [-1637, 214.5], [-1639.5, 212.5], [-1642.5, 210], [-1645, 206.5], [-1648, 202.5], [-1650.5, 198.5], [-1651, 195.5], [-1652, 188.5], [-1652.5, 183], [-1652.5, 177.5]]],
    [39.1, [[-1643, 164], [-1642.5, 162.5], [-1642, 161], [-1630, 154], [-1628, 154.5], [-1627, 155.5], [-1623.5, 159], [-1618.5, 165.5], [-1613.5, 174.5], [-1610, 182], [-1607, 191], [-1605, 199], [-1604, 206.5], [-1604, 211.5], [-1604, 213.5], [-1604.5, 214.5], [-1605.5, 215], [-1607, 215.5], [-1619.5, 218.5], [-1621, 217.5], [-1622, 216.5], [-1626.5, 209], [-1631, 200], [-1634.5, 192], [-1637, 186], [-1640, 176.5], [-1643, 166]]],
    [35.9, [[-1619, 151], [-1615.5, 151], [-1612.5, 152], [-1607.5, 154.5], [-1603.5, 158.5], [-1599, 163.5], [-1596, 168], [-1592.5, 174.5], [-1591, 180], [-1590, 185], [-1589, 191], [-1589, 195], [-1589.5, 200], [-1591, 204.5], [-1591.5, 205.5], [-1593, 207], [-1594.5, 208.5], [-1596, 209.5], [-1597.5, 210], [-1604, 211.5], [-1604, 206.5], [-1605, 199], [-1607, 191], [-1610, 182], [-1613.5, 174.5], [-1618.5, 165.5], [-1623.5, 159], [-1627, 155.5]]],
    [32, [[-1608, 149.5], [-1603.5, 149.5], [-1599, 150.5], [-1594, 152], [-1590, 154.5], [-1586, 158], [-1583, 161.5], [-1580, 165.5], [-1578, 168.5], [-1577, 172.5], [-1576.5, 177.5], [-1576.5, 183], [-1577, 186.5], [-1578.5, 191.5], [-1580, 196], [-1581, 197.5], [-1582, 199], [-1583.5, 200.5], [-1585, 202], [-1587, 203], [-1591, 204.5], [-1589.5, 200], [-1589, 195], [-1589, 191], [-1590, 185], [-1591, 180], [-1592.5, 174.5], [-1596, 168], [-1599, 163.5], [-1603.5, 158.5], [-1607.5, 154.5], [-1612.5, 152]]],
    [27.1, [[-1565, 171], [-1565.5, 175], [-1566.5, 179], [-1568.5, 183.5], [-1569.5, 186.5], [-1571, 188.5], [-1573, 191], [-1576, 193.5], [-1579, 195], [-1580, 196], [-1578.5, 191.5], [-1577, 186.5], [-1576.5, 183], [-1576.5, 177.5], [-1577, 172.5], [-1578, 168.5], [-1580, 165.5], [-1583, 161.5], [-1586, 158], [-1590, 154.5], [-1594, 152], [-1599, 150.5], [-1594.5, 149], [-1590, 149], [-1585.5, 150], [-1581, 151.5], [-1576.5, 153.5], [-1572, 156], [-1568, 160], [-1564.5, 163], [-1564.5, 166.5]]],
    [21.2, [[-1565, 171], [-1564.5, 163], [-1568, 160], [-1572, 156], [-1576.5, 153.5], [-1581, 151.5], [-1553.6, 158.4], [-1557.4, 164.6], [-1561, 168.4]]],
  ];
  SHELLS.forEach(([top, shell], k) => b.plan(shell, 0, top, b.wall, { roof: "dome", roofHeight: round(top * 6) / 10, roofColor: k % 2 ? "#b9bec2" : "#c3c8cb" }));
  return { id: "w10759864", name: "SEC Armadillo", b, says: "Each shell is one simple block under one roof, on purpose, because the building is recent. The silver color is estimated from photos." };
}

/** Big modern buildings keep the map's outlines, with a roof that slopes as the scan says and no rows of windows, so a grandstand doesn't look like an office. Each entry is [map id, name, wall, roof, other options]. */
const PLAIN = [
  ...[["r16512125", "Celtic Park"], ["w193158443", "Celtic Park, North West Corner"], ["w193158444", "Celtic Park, South East Corner"], ["w193158446", "Celtic Park, South West Corner"], ["w193158448", "Celtic Park"], ["w193158449", "Celtic Park"], ["w193158450", "Celtic Park"], ["w193158451", "Celtic Park"]].map(([id, name]) => [id, name, "#d3d9d2", "#a4aaa9"]),
  ["w193158445", "Celtic Park, South Stand", "#8f5a4a", "#8e9494", { windows: "separate" }],
  ["w81878758", "Bill Struth Main Stand", "#9a5747", "#7f868b", { windows: "separate" }],
  ...[["w219354792", "Broomloan Stand"], ["w219354793", "Copland Road Stand"], ["w219354794", "Ibrox Stadium"], ["w219354795", "Ibrox Stadium"], ["w81878796", "Sandy Jardine Stand"]].map(([id, name]) => [id, name, "#a86a58", "#aab0b4"]),
  ...[["w202317409", "East Stand"], ["w202317413", "North Stand"], ["w202317415", "South Stand"], ["w202317417", "West Stand"]].map(([id, name]) => [id, `Hampden Park, ${name}`, "#c8ccce", "#8e979d"]),
  ["r21153720", "Glasgow Science Centre", "#a9b4ba", "#b9bfc2", { windows: "glass" }], ["w105478372", "IMAX", "#b4babd", "#bcc2c5", { roof: "dome", roofHeight: 9 }],
  // The map's guesses were 44, 60 and 30 m.
  ["w169744159", "Future City Glasgow", "#b3a48c", "#8b8d8f", { windows: "auto", height: 18.6 }], ["w646992379", "The Bridge", "#c9c0ae", "#8b8d8f", { windows: "auto", height: 41.3 }], ["w119814379", "Waterloo Street car park", "#a9a7a2", "#77797b", { windows: "bands", height: 22.6 }],
  ["r13348001", "Riverside Museum", "#a3a9ad", "#adb3b6"],
];
async function plainOnes(place) {
  const scene = JSON.parse(readFileSync(join(place, "scene.json"), "utf8")), { center } = JSON.parse(readFileSync(join(place, "place.json"), "utf8")), kx = 111320 * cos((center[0] * PI) / 180), out = [];
  const pairs = (flat) => Array.from({ length: flat.length / 2 }, (_, i) => [flat[i * 2] / 2, flat[i * 2 + 1] / 2]);
  for (const [id, name, wall, roofColor, { height, ...options } = {}] of PLAIN) {
    const rings = [...scene.parts.filter((p) => p[9] === id).map((p) => [p[0] / 2, pairs(p.slice(10))]), ...scene.buildings.filter((p) => p[0] === id).map((p) => [p[1] / 2, pairs(p.slice(2))])].filter(([top]) => top > 5), b = board({ at: center, turn: 0, wall });
    for (const [top, ring] of rings) {
      if (height) { b.plan(ring, 0, height, wall, { roofColor, ...options }); continue; }
      const xs = ring.map((p) => p[0]), ys = ring.map((p) => p[1]), mid = [(min(...xs) + max(...xs)) / 2, (min(...ys) + max(...ys)) / 2], half = Math.ceil(max(max(...xs) - min(...xs), max(...ys) - min(...ys)) / 2) + 2;
      const { up, n } = await above([center[0] + mid[1] / 111320, center[1] + mid[0] / kx], half), spots = [];
      const hold = ([x, y]) => { let c = false; ring.forEach(([ax, ay], i) => { const [bx, by] = ring[(i + 1) % ring.length]; if (ay > y !== by > y && x < ((bx - ax) * (y - ay)) / (by - ay) + ax) c = !c; }); return c; };
      for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) { const at = [c + 0.5 - half, half - r - 0.5]; if (up[r * n + c] > 60 && hold([at[0] + mid[0], at[1] + mid[1]])) spots.push([...at, up[r * n + c] / 10]); }
      // The plane that fits the roof best, found by least squares.
      let plane = [0, 0, top];
      if (spots.length > 60) {
        const m = [0, 1, 2].map((i) => spots.reduce((t, s) => t + s[i], 0) / spots.length), sum = (i, j) => spots.reduce((t, s) => t + (s[i] - m[i]) * (s[j] - m[j]), 0), d = sum(0, 0) * sum(1, 1) - sum(0, 1) ** 2;
        plane = [(sum(0, 2) * sum(1, 1) - sum(1, 2) * sum(0, 1)) / d, (sum(1, 2) * sum(0, 0) - sum(0, 2) * sum(0, 1)) / d, m[2]]; plane[2] -= plane[0] * m[0] + plane[1] * m[1];
      }
      const heights = ring.map(([x, y]) => plane[0] * (x - mid[0]) + plane[1] * (y - mid[1]) + plane[2]), high = min(max(...heights), top + 6), rise = min(max(...heights) - min(...heights), high * 0.6);
      b.plan(ring, 0, high, wall, { roofColor, ...(rise > 1 && !options.roof && { roof: "slope", roofHeight: round(rise * 10) / 10, slopeToward: round(((Math.atan2(-plane[0], -plane[1]) * 180) / PI + 360) % 360) }), ...options });
    }
    if (b.sections.length) out.push({ id, name, b, ...(height && { facts: { height: { value: height, source: SCAN, checked: "2026-12-26" } } }), says: height ? "Its colors are estimated." : "Each part is drawn with one flat slope, and its colors are estimated." });
  }
  return out;
}

/** Glasgow Tower: a slim wing of aluminium that turns with the wind, which the laser scan missed. The height of its cabin is estimated. */
function tower() {
  const b = board({ at: [55.85923, -4.29614], turn: 20, wall: "#c3c8cb", trim: "#d3d7d9" }), { box, round8, plan, trim } = b;
  round8(0, 0, 6, 0, 5, "#8f979c"); round8(0, 0, 1.6, 5, 122, b.wall, tent(8, { roofColor: trim }));
  plan([[-5.5, 0], [0, 1.2], [5.5, 0], [0, -1.2]], 8, 98, trim); plan([[-3.4, 0], [0, 1], [3.4, 0], [0, -1]], 98, 112, trim);
  round8(0, 0, 3.4, 99, 104.5, PANE, { windows: "glass" }); round8(0, 0, 3.6, 104.5, 105.5, trim); box(-0.25, 0.25, -0.25, 0.25, 122, 127, trim);
  return { id: "w222709055", name: "Glasgow Tower", b, says: "The laser scan missed the tower, so its height is OpenStreetMap's, and its shape and colors are estimated." };
}

/** The tall column with Sir Walter Scott on top, in the middle of George Square. */
function scottMonument() {
  const b = board({ at: [55.86116, -4.25016], turn: -11.8, wall: "#a89a80" });
  b.square(0, 0, 2.6, 0, 3, "#9b8e76"); b.square(0, 0, 1.7, 3, 6.4); b.round8(0, 0, 1.15, 6.4, 22.6); b.square(0, 0, 1.6, 22.6, 23.5); b.round8(0, 0, 0.55, 23.5, 27, "#8d8069", { roof: "dome", roofHeight: 0.5 });
  return { id: "w102149573", name: "Scott Monument", b, says: "Only its height is measured, and the column's shape is estimated." };
}

const folder = join(process.argv[2], "buildings"), PAGE = { w26605473: ["https://commons.wikimedia.org/wiki/File:Kelvingrove_Art_Gallery_and_Museum_-_aerial_-_2025-04-17.jpg"], r11951: ["https://commons.wikimedia.org/wiki/File:Kelvingrove_Art_Gallery_and_Museum_%26_Glasgow_University_-_aerial_-_2025-04-17.jpg"], r900378: ["https://commons.wikimedia.org/wiki/File:Glasgow_-_aerial_-_2025-04-17_03.jpg"], w102152591: ["https://commons.wikimedia.org/wiki/File:Glasgow_-_aerial_-_panorama_-_2025-04-17_01.jpg"], w10759864: ["https://www.openstreetmap.org/way/10759864"] };
mkdirSync(folder, { recursive: true });
for (const { id, name, b, says, facts = {} } of [kelvingrove(), university(), cityChambers(), cathedral(), armadillo(), tower(), scottMonument(), ...(await plainOnes(process.argv[2]))]) {
  writeFileSync(join(folder, `${id}.json`), `${JSON.stringify({ id, name, by: "jasoncartwright", facts, shapeSources: [SCAN, ...(PAGE[id] ?? [`https://www.openstreetmap.org/${{ w: "way", r: "relation" }[id[0]]}/${id.slice(1)}`])], notes: `Made by site/scripts/art/glasgow.mjs. ${id === "w222709055" ? "" : "Walls, roofs and towers are measured from LiDAR for Scotland Phase 5, a laser scan of 2020 and 2021. "}${says}`, sections: b.sections }, null, 1).replace(/\[\s+(-?[\d.]+),\s+(-?[\d.]+)\s+\]/g, "[$1, $2]")}\n`);
  console.log(`${name}: ${b.sections.length} sections`);
}
