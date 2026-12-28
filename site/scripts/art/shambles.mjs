// The Shambles, a lane of old shops, drawn in code. Run: node site/scripts/art/shambles.mjs places/gb/york
// The width of the lane is from OpenStreetMap, and the depth and height of each house from the Environment Agency's laser scan.
// Which houses are timber, plaster or brick follows openly licensed photos on Geograph (https://www.geograph.org.uk/photo/8232175, /6736334, /6726820 and /5625822).
// The u axis runs up the lane, from Pavement to King's Square, and the v axis points west.
import { M, bays, mix, side, york } from "./york-kit.mjs";

const { max, min, round } = Math, d = york(), { k } = d, { s } = k;
const BRICK = ["brick #94604a", "brick #a3705a", "brick #80574a"], CREAM = "paint #e4dac2", OCHRE = "paint #d2b988", WHITE = "paint #efebe0", WOOD = "paint #40342b", GLASS = "slate #39424a", GLOW = "lamp #d9a95c";
const GREEN = "paint #33513d", NAVY = "paint #33465a", RED = "paint #6f3438", BLACK = "paint #343231", GRAY = "paint #79807a", ROOFS = ["slate #9a6146", "slate #865a47"], FLAG = "stone #a39c90", COBBLE = "stone #77736d";

/** A window with a white frame and small panes, flat on the wall. */
const sash = (f, c, w, y0, h, e = 0, [n, m] = [3, 4], frame = WHITE) => {
  k.block(frame, f, c - w / 2, c + w / 2, y0, y0 + h, e, e + 0.05); const a = w - 0.16, b = h - 0.16;
  for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) k.pane(GLASS, f, c - a / 2 + (i * a) / n + 0.025, c - a / 2 + ((i + 1) * a) / n - 0.025, y0 + 0.08 + (j * b) / m + 0.025, y0 + 0.08 + ((j + 1) * b) / m - 0.025, e + 0.06);
  k.block(frame, f, c - w / 2 - 0.08, c + w / 2 + 0.08, y0 - 0.1, y0, e, e + 0.14);
};
/** A shop: a painted front with a sign board, a door and a window of small panes, some of them lit. */
const shop = (f, paint, i) => {
  const L = f.long, door = i % 2 ? 0.75 : L - 0.75, [a, b] = i % 2 ? [1.45, L - 0.3] : [0.3, L - 1.45], n = max(2, round((b - a) / 0.5)), lit = i % 3 !== 1;
  k.block(paint, f, 0, L, 0, 2.75, 0, 0.12); k.block(paint, f, 0, L, 2.3, 2.7, 0.12, 0.24); d.band(paint, f, 0, L, 2.78, 0.1, 0.36);
  k.block(i % 2 ? CREAM : OCHRE, f, L * 0.24, L * 0.76, 2.4, 2.6, 0.24, 0.26);
  k.pane(BLACK, f, door - 0.45, door + 0.45, 0.05, 2.1, 0.14); k.pane(GLASS, f, door - 0.3, door + 0.3, 1.05, 1.95, 0.16);
  k.block(paint, f, a, b, 0.65, 0.75, 0.12, 0.3);
  for (let u = 0; u < n; u++) for (let j = 0; j < 3; j++) k.pane(lit && (u + j) % 4 ? GLOW : GLASS, f, mix(a, b, u / n) + 0.03, mix(a, b, (u + 1) / n) - 0.03, 0.8 + j * 0.47, 1.24 + j * 0.47, 0.15);
};
/** A sign that hangs over the lane from an iron arm. */
const sign = (f, c, y, paint, e) => { k.block(M.iron, f, c - 0.02, c + 0.02, y + 0.75, y + 0.8, e, e + 1); k.block(paint, f, c - 0.03, c + 0.03, y, y + 0.65, e + 0.25, e + 0.95); s.bar(M.iron, f.at(c, y + 1.15, e), f.at(c, y + 0.8, e + 0.8), 0.035, -0.035); };

/** One house. `west` says on which side of the lane it stands, `f0` and `f1` are the fronts at both ends, and `gable` turns its ridge to the lane. */
let count = 0;
function house(west, u0, u1, f0, f1, depth, eave, ridge, kind, paint, { gable = false, floors = max(1, round((eave - 2.8) / 2.6)), color = 0, n } = {}) {
  const i = count++, f = west ? side([u0, f0], [u1, f1]) : side([u1, f1], [u0, f0]), L = f.long, one = (eave - 2.8) / floors, old = kind !== "brick", wall = kind === "timber" ? [CREAM, OCHRE, WHITE][color % 3] : kind === "plaster" ? [WHITE, CREAM][color % 2] : BRICK[color % 3], rough = old ? BRICK[2] : wall;
  const step = kind === "timber" ? 0.42 : kind === "plaster" ? 0.25 : 0, out = (j) => (old ? step * min(j + 1, 2) : 0), last = out(floors - 1), windows = n ?? max(1, round(L / (old ? 2.9 : 2.4)));
  k.pane(rough, f, 0, L, 0, 2.8, 0); if (paint) shop(f, paint, i);
  // Side and back walls.
  const A = f.plan(0, 0), B = f.plan(L, 0), C = f.plan(L, -depth), D = f.plan(0, -depth);
  for (const [p, q] of [[B, C], [C, D], [D, A]]) { const w = side(p, q); k.pane(rough, w, 0, w.long, 0, eave, 0); }
  { const b = side(C, D); for (const c of bays(0.4, b.long - 0.4, max(1, round(b.long / 3)))) for (let y = 3.6; y + 1.5 < eave; y += 2.7) sash(b, c, 0.9, y, 1.3, 0, [2, 2]); }
  for (let j = 0; j < floors; j++) {
    const y = 2.8 + j * one, e = out(j), top = y + one;
    if (old) {
      k.block(wall, f, 0, L, y, top, 0, e);
      if (step > 0.3) { const m = round(L / 0.5); for (const c of bays(0.05, L - 0.05, m)) k.block(WOOD, f, c - 0.08, c + 0.08, y - 0.16, y, 0, e); }
      k.block(WOOD, f, 0, L, y, y + 0.22, e, e + 0.06);
    } else { k.pane(wall, f, 0, L, y, top, 0); if (j) d.band(wall, f, 0, L, y - 0.05, 0.14, 0.05); }
    const mids = bays(0.35, L - 0.35, windows), w = min(old ? 1.7 : 1.05, (L - 0.9) / windows - 0.45), h = min(old ? 1.35 : 1.6, one - 0.95);
    for (const c of mids) sash(f, c, w, y + 0.62, h, e, old ? [4, 3] : [3, 4], kind === "timber" && color % 2 ? WOOD : WHITE);
    if (kind === "timber") {
      const post = (c, g = 0.09) => k.block(WOOD, f, c - g, c + g, y + 0.22, top, e, e + 0.05); post(0.1, 0.1); post(L - 0.1, 0.1);
      const cuts = mids.flatMap((c) => [c - w / 2 - 0.13, c + w / 2 + 0.13]); for (const c of cuts) if (c > 0.35 && c < L - 0.35) post(c, 0.07);
      k.block(WOOD, f, 0, L, top - 0.16, top, e, e + 0.06);
      const gaps = [[0.2, cuts[0]], [cuts.at(-1), L - 0.2]]; gaps.forEach(([a, b], q) => { if (b - a > 0.35) d.rib(WOOD, f, q ? [[a + 0.08, y + 0.25], [b - 0.08, top - 0.2]] : [[a + 0.08, top - 0.2], [b - 0.08, y + 0.25]], 0.13, e, 0.05); });
    }
  }
  // The roof, with its ridge along the lane or pointing at it.
  const tile = ROOFS[i % 5 === 2 ? 1 : 0], p = (u, q, z) => f.at(u, z, q), g = 0.28, face = (m, dir, ...c) => d.face(m, dir, ...c), away = [f.t[0], 0, -f.t[1]], less = away.map((x) => -x), toward = [f.out[0], 0, -f.out[1]], aft = toward.map((x) => -x);
  if (gable) {
    face(wall, toward, p(0, last, eave), p(L, last, eave), p(L / 2, last, ridge)); face(rough, aft, p(0, -depth, eave), p(L, -depth, eave), p(L / 2, -depth, ridge));
    for (const u of [0, L]) face(tile, [0, 1, 0], p(u, last + g, eave), p(L / 2, last + g, ridge), p(L / 2, -depth, ridge), p(u, -depth, eave));
    if (old) { for (const u of [0, L]) d.rib(WOOD, f, u ? [[L / 2, ridge - 0.12], [L - 0.05, eave]] : [[0.05, eave], [L / 2, ridge - 0.12]], 0.22, last, g); k.block(WOOD, f, L / 2 - 0.08, L / 2 + 0.08, eave, ridge - 0.3, last, last + 0.05); }
  } else {
    const mid = (last - depth) / 2, z = (ridge - eave) / (last - mid), low = eave - g * z;
    face(tile, [0, 1, 0], p(0, last + g, low), p(L, last + g, low), p(L, mid, ridge), p(0, mid, ridge)); face(tile, [0, 1, 0], p(0, -depth - g, low), p(L, -depth - g, low), p(L, mid, ridge), p(0, mid, ridge)); face(WOOD, [0, -1, 0], p(0, last + g, low), p(L, last + g, low), p(L, last, low), p(0, last, low));
    for (const [u, dir] of [[0, less], [L, away]]) face(rough, dir, p(u, last, eave), p(u, -depth, eave), p(u, mid, ridge));
    k.block(old ? WOOD : BLACK, f, 0, L, low - 0.12, low - 0.01, last + g - 0.05, last + g + 0.07);
  }
  if (i % 3 !== 1) { const c = f.plan(i % 2 ? 0.55 : L - 0.55, gable ? -depth * 0.6 : (last - depth) / 2); k.square(BRICK[2], ...c, [[0.42, eave], [0.42, ridge + 0.9], [0.5, ridge + 0.95], [0.5, ridge + 1.1], [0.05, ridge + 1.12]]); k.square(ROOFS[0], ...c, [[0.13, ridge + 1.1], [0.1, ridge + 1.6], [0.02, ridge + 1.6]]); }
  if (paint && i % 4 !== 3) sign(f, i % 2 ? L - 0.5 : 0.5, 3, [GREEN, RED, NAVY, BLACK][i % 4], old ? out(0) : 0);
}
/** A plain building behind the shops. */
const behind = (u0, u1, v0, v1, eave, ridge, along = "u", color = 1) => {
  for (const f of [side([u0, v0], [u1, v0]), side([u1, v0], [u1, v1]), side([u1, v1], [u0, v1]), side([u0, v1], [u0, v0])]) { k.pane(BRICK[color], f, 0, f.long, 0, eave, 0); if (f.long > 3) for (const c of bays(0.5, f.long - 0.5, max(1, round(f.long / 3.2)))) for (let y = 0.9; y + 1.7 < eave; y += 2.9) sash(f, c, 1, y, 1.45, 0, [2, 2]); }
  if (ridge > eave) d.ridged(ROOFS[1], u0, u1, v0, v1, eave, ridge, { along, wall: BRICK[color] }); else k.lid(M.lead, [[u0, v0], [u1, v0], [u1, v1], [u0, v1]], eave);
};

// The west side, from the south. Its front is on a straight line.
const W = (u0, u1, ...o) => house(true, u0, u1, 3.7, 3.7, ...o);
W(-42.6, -36.6, 9, 11.4, 14.4, "brick", BLACK, { color: 1 }); W(-36.6, -30.6, 9, 11.4, 14.4, "brick", GREEN, { color: 1 });
W(-30.6, -25.4, 6.8, 8.4, 10.3, "timber", NAVY, { color: 0 }); W(-25.4, -20.6, 8.5, 8, 10.2, "timber", GREEN, { color: 1, gable: true }); W(-20.6, -16, 6.6, 7.6, 9.2, "plaster", BLACK, { color: 0 });
W(-16, -10.6, 7, 7.8, 9.4, "timber", RED, { color: 0 }); W(-10.6, -5.4, 7.6, 7.6, 9.6, "plaster", GRAY, { color: 1 });
W(-5.4, 1.2, 10.4, 9.8, 13.2, "timber", GREEN, { color: 2, gable: true }); W(1.2, 8, 5.2, 7.2, 8.6, "plaster", NAVY, { color: 0 });
W(8, 13.8, 8.5, 6.4, 8.4, "timber", BLACK, { color: 1 }); W(13.8, 20, 10.5, 6.8, 9, "plaster", RED, { color: 1 });
W(20, 25.4, 5, 8, 9.6, "timber", GREEN, { color: 0 }); W(25.4, 31.2, 5, 8.1, 9.8, "timber", GRAY, { color: 1 });
W(33.7, 41.6, 7.5, 8.8, 10.6, "timber", BLACK, { color: 1 }); W(41.6, 49, 9.5, 8.9, 10.8, "plaster", NAVY, { color: 0 }); W(49, 58.8, 11, 9.8, 12.6, "brick", GREEN, { color: 0 });
behind(-5, 8, 10, 14, 10.6, 11.8); behind(26.5, 31, 8.8, 12.6, 8, 9.8);

// The east side. Its front bends in the middle.
const front = (u) => (u < -1.8 ? mix(-0.9, 0.9, (u + 34.6) / 32.8) : u < 31.1 ? mix(0.9, -1.9, (u + 1.8) / 32.9) : -1.9) - 0.1, E = (u0, u1, ...o) => house(false, u0, u1, front(u0), front(u1), ...o);
E(-36.8, -30, 10, 10.6, 13.6, "brick", BLACK, { color: 2 }); E(-30, -23, 12, 10.4, 13.2, "brick", GREEN, { color: 0 }); E(-23, -16.4, 13, 9, 11.6, "brick", NAVY, { color: 1 }); E(-16.4, -10, 13, 9.4, 12, "brick", RED, { color: 2 });
E(-10, -5.6, 9, 7.8, 9.4, "timber", BLACK, { color: 2, gable: true }); E(-5.6, 3.2, 8, 9.6, 11.8, "brick", GRAY, { color: 0, n: 3 }); E(3.2, 9.8, 6.5, 7.4, 8.8, "brick", GREEN, { color: 1 });
E(9.8, 15.6, 8.5, 9, 10.6, "brick", NAVY, { color: 2 }); E(15.6, 21, 9, 9.2, 10.8, "brick", BLACK, { color: 0 }); E(21, 27.4, 8, 7.6, 9, "plaster", RED, { color: 0 }); E(27.4, 34, 8, 7.4, 8.8, "timber", GREEN, { color: 0 });
E(34, 40, 11.5, 8.4, 9.9, "brick", GRAY, { color: 1 }); E(40, 47.6, 7.5, 8.6, 11, "brick", BLACK, { color: 2 }); E(47.6, 54.6, 9, 9.8, 12.2, "brick", NAVY, { color: 1 }); E(54.6, 62, 8.5, 9.8, 12.2, "brick", GREEN, { color: 0 });
// The yards behind it, and the houses on the next street.
behind(-30.4, -25, -22, -12.4, 10, 12, "v", 2); behind(-6, 9.6, -12.4, -8.2, 8.2, 9.8); behind(-6, 3.4, -22.8, -12.4, 6, 6); behind(3.4, 10, -20, -12.4, 4, 4); behind(41, 53, -15, -11.6, 4.4, 4.4); behind(53, 64.2, -23, -15.6, 9.8, 12, "u", 0); behind(41, 53, -22.8, -15.6, 2.6, 2.6);
[[-16.6, -9, 7.6, 8.6, 2], [-9, -1, 9.4, 12, 0], [-1, 6, 8.4, 11, 1], [6, 13, 9, 11, 2], [13, 20, 8.4, 10.4, 0], [20, 25, 6.4, 8, 1], [25, 31, 11.6, 14, 2], [31, 40, 7.6, 9.6, 1], [40, 46, 8, 10.6, 0], [46, 53, 10.4, 12, 2], [53, 64, 7.6, 9, 1]].forEach(([a, b, e, r, c]) => { const v = mix(-40.1, -34.6, (a + 16.5) / 80.3) + 0.2; behind(a, b, v, a < 6 ? -30.6 : a < 20 ? -28.4 : a < 40 ? -25.4 : -23.2, e, r, "u", c); });

// The paving: flagstones on both sides, and a strip of cobbles between two gutters.
{ const mid = (u) => (3.7 + front(u)) / 2, spots = [-42, -34.6, -18, -1.8, 14, 31.1, 46, 60]; for (let i = 0; i + 1 < spots.length; i++) { const [a, b] = [spots[i], spots[i + 1]]; for (const [m, lo, hi, z] of [[FLAG, (u) => front(u) + 0.02, () => 3.68, 0.07], [COBBLE, (u) => mid(u) - 0.75, (u) => mid(u) + 0.75, 0.09]]) d.roof(m, [a, lo(a), z], [b, lo(b), z], [b, hi(b), z], [a, hi(a), z]); } }

let total = 0; for (const p of s.sets.values()) total += p.length / 9; console.log(round(total), "triangles", s.sets.size, "colors");
await d.place(process.argv[2], { home: [53.9593, -1.08], turn: 109.5, id: "shambles", name: "The Shambles", building: "w402955086", replaces: ["w59290020", "w59090956"], open: true, notes: "The width of the lane is from OpenStreetMap, and the depth and height of the houses are read from the Environment Agency's laser scan. Where one house ends and the next begins, and which are timber, plaster or brick, is estimated from openly licensed photos on Geograph. The shop colors, signs and windows are made up, and no real shop is shown." });
