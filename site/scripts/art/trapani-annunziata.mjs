// The Santuario dell'Annunziata in Trapani: the long church, its Gothic front of 1332 with the rose window, and the baroque bell tower:
//   node site/scripts/art/trapani-annunziata.mjs .cache/trapani/annunziata.glb
// The outline is from OpenStreetMap, which the Regione Siciliana's 1:10,000 survey of 2012-2013 (CC BY 4.0) agrees with, and the height of the roof is from that survey.
// The survey gives the bell tower no height. Its floors and its top, about 48 m, are worked out from its known width in openly licensed photos from the southwest, listed in places/it/trapani/SOURCES.md. The north and east sides and the seamen's chapel show in none of them, so they are drawn plainly.
import { DARK, arch, ccw, circle, groundAt, pairs, stones } from "./trapani-stone.mjs";

const { PI, cos, sin, max, min, round } = Math;
const HOME = [38.019074, 12.541815], ground = groundAt(HOME), ZERO = ground(0, 0);
const WALL = "ashlar #c9b08a", PALE = "ashlar #cdc2aa", GOLD = "ashlar #cba673", TRIM = "stone #d2b382", SPIRE = "ashlar #b5a184", TILE = "terracotta #b56a4a", RED = "plaster #b4553c", FLOOR = "stone #b9a684", GLASS = "glass #3b434b", BRONZE = "metal #5b6f62", IRON = "metal #3a3632";
const k = stones(31), { s, at } = k, foot = (e, n) => min(ground(e, n), 100) - ZERO - 1;

const walls = (m, ring, top, { from, open = () => [], skip = () => false } = {}) => pairs(ccw(ring)).forEach(([a, b]) => { if (skip(a, b)) return; const f = k.face(a, b), low = from ?? min(foot(...a), foot(...b)), holes = open(a, b, f.l); k.sheet(m, f, [[0, low], [f.l, low], [f.l, top], [0, top]], holes); for (const h of holes) { k.reveal(TRIM, f, h, -0.45, 0); k.sheet(GLASS, f, h, [], -0.42); } });
const cornice = (m, f, y, { h = 0.5, out = 0.45, e = 0 } = {}) => { k.block(m, f, -e - out * 0.5, f.l + e + out * 0.5, y, y + h * 0.5, -0.1, out * 0.5); k.block(m, f, -e - out, f.l + e + out, y + h * 0.5, y + h, -0.1, out); };
const box = (x, y, w, h) => [[x - w / 2, y], [x + w / 2, y], [x + w / 2, y + h], [x - w / 2, y + h]];

// ---- The church: 60 m long, with a gutter at 22.6 m and a low roof of tiles whose ridge is 24.4 m high.
const X0 = -22.8, X1 = 37, S0 = -9.4, N1 = 10.1, EAVE = 22.6, RIDGE = 24.4;
const BODY = [[X0, S0], [X1, S0 - 0.2], [36.8, N1], [X0, N1]];
walls(WALL, BODY, EAVE, { open: (a, b, l) => (l > 30 ? Array.from({ length: 7 }, (_, i) => box(((i + 0.8) * l) / 7.6, 12.2, 1.3, 2.4)) : []) });
for (const [a, b] of pairs(ccw(BODY))) { const f = k.face(a, b); cornice(TRIM, f, EAVE - 0.5, { out: 0.4 }); if (f.l > 30) for (let i = 1; i < 7; i++) k.block(WALL, f, (i * f.l) / 7 - 0.35, (i * f.l) / 7 + 0.35, foot(...a), EAVE - 0.5, -0.1, 0.14); }
{ const m = (S0 + N1) / 2, a = at(X0, m, RIDGE), b = at(X1, m, RIDGE); s.quad(TILE, at(X0, S0 - 0.3, EAVE), at(X1, S0 - 0.5, EAVE), b, a); s.quad(TILE, at(X1, N1 + 0.3, EAVE), at(X0, N1 + 0.3, EAVE), a, b); s.tri(PALE, at(X0, N1, EAVE), at(X0, S0, EAVE), a); s.tri(WALL, at(X1, S0, EAVE), at(X1, N1, EAVE), b); }

// The Gothic front, lower than the church behind it, with a rose window over a pointed doorway.
{ const f = k.face([-25.6, N1 + 0.05], [-25.6, -7.7]), mid = 8.4, rose = circle(mid, 10.6, 1.75, 32), door = arch(mid, 1.5, 0.1, 5.1, { n: 14, point: 0.5 }), top = [[0, foot(-25.6, N1)], [f.l, foot(-25.6, -7.7)], [f.l, 11.4], [13.9, 11.8], [mid, 16.4], [2.9, 11.8], [0, 10.4]];
  k.sheet(PALE, f, top, [rose, door]); k.reveal(TRIM, f, rose, -0.5, 0); k.sheet(GLASS, f, rose, [], -0.5); k.reveal(TRIM, f, door, -1.2, 0); k.sheet("wood #4d3a2b", f, door, [], -1.2);
  for (const [a, b] of [[2, 3], [3, 4], [4, 5], [5, 6]].map(([i, j]) => [top[i], top[j]])) { s.quad(FLOOR, f.p(...a, 0), f.p(...a, -2.9), f.p(...b, -2.9), f.p(...b, 0)); k.band(TRIM, f, [b, a], 0.35, 0.28, -0.05); }
  { const g = k.face([X0, N1 + 0.05], [-25.6, N1 + 0.05]); k.sheet(PALE, g, [[0, foot(X0, N1)], [g.l, foot(X0, N1)], [g.l, 10.4], [0, 10.4]]); }
  const line = (r, w, out, z = 0) => k.band(TRIM, f, [...circle(mid, 10.6, r, 36), [mid + r, 10.6]], w, out, z); line(2.3, 0.3, 0.1); line(1.9, 0.35, 0.18); line(0.45, 0.14, 0.12, -0.3);
  for (let i = 0; i < 12; i++) { const a = (i / 12) * 2 * PI, b = a + PI / 12; k.band(TRIM, f, [[mid + 0.5 * cos(a), 10.6 + 0.5 * sin(a)], [mid + 1.5 * cos(a), 10.6 + 1.5 * sin(a)]], 0.1, 0.12, -0.3); const c = [mid + 1.4 * cos(b), 10.6 + 1.4 * sin(b)]; k.band(TRIM, f, [...circle(...c, 0.26, 10), [c[0] + 0.26, c[1]]], 0.08, 0.1, -0.3); }
  // Zigzag bands around the door.
  for (const [d, w, out] of [[0.18, 0.3, 0.08], [1.05, 0.2, 0.2]]) k.band(TRIM, f, arch(mid, 1.5 + d, 0.1, 5.1 + d, { n: 18, point: 0.5 }).slice(1), w, out);
  for (const q of [0.45, 0.8]) { const o = arch(mid, 1.5 + q, 0.1, 5.1 + q, { n: 36, point: 0.5 }).slice(2); k.band(TRIM, f, o.map(([x, y], i) => { const g = i % 2 ? 0.09 : -0.09, l = Math.hypot(x - mid, y - 3.1) || 1; return [x + (g * (x - mid)) / l, y + (g * (y - 3.1)) / l]; }), 0.12, 0.14); }
  // The small statue on the point of the gable.
  const c = f.p(mid, 0, -0.35), spot = [c[0], -c[2]]; k.block(TRIM, f, mid - 0.45, mid + 0.45, 16.1, 17.3, -0.8, 0.1); k.turned(TRIM, spot, [[17.3, 0.38], [18, 0.3], [18.6, 0.34], [18.9, 0.14], [19.05, 0.17], [19.25, 0.02]], 10);
}

// ---- The bell tower on the corner, 9.3 by 7.6 m.
{ const T = [[-28.5, -15.3], [-19.2, -15.3], [-19.2, -7.7], [-28.5, -7.7]], C1 = 18, C2 = 28.4, C3 = 38.2, TOP = 47.6;
  T.forEach((a, i) => { const b = T[(i + 1) % 4], f = k.face(a, b), mid = f.l / 2, low = min(foot(...a), foot(...b)), bell = arch(mid, 1.25, 30.6, 35.6, { n: 16 }), niche = arch(mid, 0.85, 20.6, 25, { n: 12 });
    k.sheet(GOLD, f, [[0, low], [f.l, low], [f.l, C3], [0, C3]], [bell, niche]); k.reveal(TRIM, f, bell, -1.1, 0); k.reveal(TRIM, f, niche, -0.7, 0); k.sheet(GOLD, f, niche, [], -0.7); k.sheet(GOLD, { p: (x, y, z) => f.p(f.l - x, y, z) }, [[1.1, C2], [f.l - 1.1, C2], [f.l - 1.1, C3 - 0.5], [1.1, C3 - 0.5]], [bell.map(([x, y]) => [f.l - x, y])], -1.1);
    // The plain foot with rows of dressed stones at its corners.
    k.quoins([GOLD, TRIM, "ashlar #c19a66"], f, 0, 1, 0.6, C1 - 0.4, { h: 0.62, long: 1.9, short: 1.3, out: 0.08 }); k.quoins([GOLD, TRIM, "ashlar #c19a66"], f, f.l, -1, 0.6, C1 - 0.4, { h: 0.62, long: 1.9, short: 1.3, out: 0.08 }); k.block(GOLD, f, -0.2, f.l + 0.2, low, 0.7, -0.1, 0.2);
    cornice(TRIM, f, C1 - 0.6, { h: 0.7, out: 0.45 }); cornice(TRIM, f, C2 - 0.7, { h: 0.9, out: 0.85 }); cornice(TRIM, f, C3 - 0.75, { h: 0.9, out: 0.8 });
    // Pilasters in steps at the corners of the middle floor, and round columns before the belfry.
    for (const [x, d] of [[0.62, 1], [f.l - 0.62, -1]]) {
      k.block(TRIM, f, x - 0.6, x + 0.6, C1 + 0.1, C1 + 1, -0.1, 0.42); for (const [q, w, out] of [[0, 0.52, 0.3], [d * 1.05, 0.42, 0.16]]) { k.block(GOLD, f, x + q - w, x + q + w, C1 + 0.9, C2 - 1.5, -0.1, out); k.block(TRIM, f, x + q - w - 0.1, x + q + w + 0.1, C2 - 1.5, C2 - 0.7, -0.1, out + 0.12); }
      k.block(TRIM, f, x - 0.62, x + 0.62, C2 + 0.2, C2 + 2.1, -0.1, 0.62); k.block(TRIM, f, x - 0.6, x + 0.6, 36.2, C3 - 0.7, -0.1, 0.6); const c = f.p(x, 0, 0.2); k.turned(GOLD, [c[0], -c[2]], [[C2 + 2.1, 0.44], [C2 + 2.3, 0.44], [C2 + 2.4, 0.35], [35.4, 0.3], [35.6, 0.4], [36.2, 0.48]], 14); const e = f.p(x + d * 1.15, 0, 0.02); k.turned(GOLD, [e[0], -e[2]], [[C2 + 2.1, 0.34], [35.5, 0.27], [36.2, 0.4]], 12);
    }
    // The niche with its frame and broken gable, and the frame of the bell opening with its balustrade.
    for (const d of [-1, 1]) { k.block(TRIM, f, mid + d * 1.25 - 0.22, mid + d * 1.25 + 0.22, 20.2, 25.3, -0.1, 0.32); k.band(TRIM, f, d < 0 ? [[mid - 0.45, 27], [mid - 1, 26.7], [mid - 1.75, 25.75]] : [[mid + 1.75, 25.75], [mid + 1, 26.7], [mid + 0.45, 27]], 0.32, 0.62); }
    k.block(TRIM, f, mid - 1.7, mid + 1.7, 25.3, 25.7, -0.1, 0.5); k.block(TRIM, f, mid - 1.6, mid + 1.6, 19.7, 20.2, -0.1, 0.45); k.band(TRIM, f, arch(mid, 1.02, 20.6, 25.17, { n: 12 }).slice(1), 0.22, 0.14); k.block(TRIM, f, mid - 0.3, mid + 0.3, 26, 26.9, -0.1, 0.3);
    k.band(TRIM, f, arch(mid, 1.45, 30.6, 35.8, { n: 16 }).slice(1), 0.28, 0.18); k.block(TRIM, f, mid - 0.42, mid + 0.42, 35.5, 36.7, -0.1, 0.4);
    k.block(TRIM, f, mid - 1.7, mid + 1.7, C2 + 0.2, C2 + 0.5, -0.1, 0.4); k.block(TRIM, f, mid - 1.7, mid + 1.7, C2 + 1.7, C2 + 1.95, -0.1, 0.4); for (let j = 0; j < 8; j++) { const c = f.p(mid - 1.45 + (j * 2.9) / 7, 0, 0.2); k.turned(TRIM, [c[0], -c[2]], [[C2 + 0.5, 0.09], [C2 + 0.85, 0.15], [C2 + 1.35, 0.06], [C2 + 1.7, 0.1]], 8); }
    { const c = f.p(mid, 0, -1.35); k.turned(BRONZE, [c[0], -c[2]], [[31.6, 0.74], [31.7, 0.68], [32.3, 0.5], [33, 0.38], [33.3, 0.12], [33.35, 0]], 18); k.block(IRON, f, mid - 1.3, mid + 1.3, 33.35, 33.55, -1.45, -1.25); }
    if (i === 3) k.slab(TRIM, f, circle(mid, 37, 0.85, 18).map(([x, y]) => [x, 37 + (y - 37) * 1.35]), 0, 0.85);
    // The balustrade around the spire, with a turned finial on each corner.
    k.block(TRIM, f, 0.4, f.l - 0.4, C3 + 0.15, C3 + 0.4, 0.05, 0.45); k.block(TRIM, f, 0.4, f.l - 0.4, C3 + 1.35, C3 + 1.6, 0.05, 0.45); const n = round(f.l / 0.5); for (let j = 1; j < n; j++) { const c = f.p((j * f.l) / n, 0, 0.25); k.turned(TRIM, [c[0], -c[2]], [[C3 + 0.4, 0.08], [C3 + 0.7, 0.14], [C3 + 1.1, 0.06], [C3 + 1.35, 0.1]], 6); }
    for (const x of i % 2 ? [] : [0, f.l]) { const c = f.p(x, 0, 0), q = [c[0], -c[2]]; k.block(TRIM, f, x - 0.45, x + 0.45, C3 + 0.1, C3 + 1.75, -0.45, 0.45); k.turned(TRIM, q, [[C3 + 1.75, 0.34], [C3 + 2, 0.22], [C3 + 2.4, 0.42], [C3 + 2.8, 0.36], [C3 + 3.1, 0.12], [C3 + 3.3, 0.16], [C3 + 3.5, 0]], 10); }
    // One side of the spire.
    const c = [-23.85, -11.5], small = (p) => [c[0] + (p[0] - c[0]) * 0.83, c[1] + (p[1] - c[1]) * 0.83], tip = (p) => [c[0] + (p[0] - c[0]) * 0.09, c[1] + (p[1] - c[1]) * 0.11]; s.quad(SPIRE, at(...small(a), C3 + 0.1), at(...small(b), C3 + 0.1), at(...tip(b), TOP), at(...tip(a), TOP));
  });
  k.lid(FLOOR, T, C3 + 0.1); k.lid(FLOOR, T, C2 + 0.2); { const f = k.face([-24.35, -12], [-23.35, -12]); k.block(TRIM, f, -0.1, 1.1, TOP - 0.2, TOP + 0.15, -1.1, 0.1); k.block(SPIRE, f, 0.1, 0.9, TOP + 0.15, TOP + 1.1, -0.9, -0.1); k.block(IRON, f, 0.47, 0.53, TOP + 1.1, TOP + 3.3, -0.53, -0.47); }
}

// ---- The seamen's chapel on the northeast corner, a square room under a dome.
{ const C = [[18, 10], [29.8, 10], [29.8, 22.8], [18, 22.8]], c = [23.9, 16.4]; walls(PALE, C, 10.6, { open: (a, b, l) => (a[1] > 12 && b[1] > 12 ? [arch(l / 2, 0.9, 4.6, 7.6)] : []) }); k.lid(FLOOR, C, 10.6); for (const [a, b] of pairs(C)) cornice(TRIM, k.face(a, b), 10.2, { out: 0.35 });
  k.turned(PALE, c, [[10.6, 4.9], [12.6, 4.9], [12.65, 5.15], [13, 5.15], [13.05, 4.8]], 24); k.turned(RED, c, Array.from({ length: 8 }, (_, i) => { const a = (i / 7) * (PI / 2); return [13.05 + 4.4 * sin(a), 4.8 * cos(a)]; }), 24); k.turned(TRIM, c, [[17.3, 0.4], [18.1, 0.4], [18.2, 0.5], [18.8, 0]], 10); }

k.save(process.argv[2], ".cache/trapani/annunziata.glb");
console.log(`Place it at "${HOME.join(", ")}". The map's ground is ${ZERO.toFixed(1)} m above the sea there.`);
