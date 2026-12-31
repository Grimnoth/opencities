// Doe Memorial Library at UC Berkeley: the granite reading hall with its sixteen fluted columns, the red tile roof with three long skylights, the arched windows at both ends, and the plainer blocks behind it.
// The plan and every height are read from the public domain USGS 3DEP laser scan of 2021. The openings and ornament follow openly licensed photos on Wikimedia Commons. The south and west walls behind the hall are estimated from their bays.
// Drawn with the front, which faces north, at the terrace's height. Meters.
//   node site/scripts/art/berkeley-doe-library.mjs OUT.glb
import { writeFileSync } from "node:fs";
import sharp from "sharp";
import { box, grow, masonry, sides } from "./masonry.mjs";

const out = process.argv[2], { PI, cos, sin, max } = Math;
if (!out) throw new Error("Say where to save it: node site/scripts/art/berkeley-doe-library.mjs OUT.glb");
const k = masonry(), { s } = k, STONE = "ashlar #d3cfc6", TRIM = "stone #dcd8cf", FRIEZE = "stone #c9c4b8", GLASS = "glass #39454c", BRONZE = "metal #6b5a40", TILE = "clay #a4553c", COPPER = "copper #7fae99", DARK = "stone #2f2d2a", SKY = "glass #a9bbc0", BRICK = "brick #a3604e";
const LOW = -3.2, LEDGE = 5.15, ORDER = 14.9, EAVE = 17.6, RIDGE = 22.3, X = 33.9, FRONT = 7.35, BACK = -12, MID = -2.35;

/** A window of dark glass with bronze bars, `nu` by `nv` panes. */
const sash = (f, nu, nv, wide = 0.09) => (h, d) => {
  k.pane(GLASS, f, h.u0, h.u1, h.y0, h.y1, d);
  const w = h.u1 - h.u0, y = h.y1 - h.y0;
  for (let i = 0; i <= nu; i++) { const u = h.u0 + (w * i) / nu; k.block(BRONZE, f, max(h.u0, u - wide / 2), Math.min(h.u1, u + wide / 2), h.y0, h.y1, d, d + 0.08); }
  for (let i = 0; i <= nv; i++) { const v = h.y0 + (y * i) / nv; k.block(BRONZE, f, h.u0, h.u1, max(h.y0, v - wide / 2), Math.min(h.y1, v + wide / 2), d, d + 0.07); }
};
/** A fluted column with a leafy capital. `r` is half its thickness. */
function column(f, u, d, r, y0, y1, { flutes = 20, ionic = false } = {}) {
  const p = f.at(u, 0, d), x = p[0], z = p[2], n = flutes * 2, ring = (e, y) => Array.from({ length: n }, (_, i) => { const a = (i / n) * 2 * PI, q = e * (i % 2 ? 0.93 : 1); return [x + q * cos(a), y, z - q * sin(a)]; }), top = y1 - (ionic ? 0.45 : r * 2.1);
  k.square(TRIM, x, -z, [[r * 1.35, y0], [r * 1.35, y0 + r * 0.35]]);
  k.turned(TRIM, x, -z, [[r * 1.32, y0 + r * 0.35], [r * 1.36, y0 + r * 0.5], [r * 1.1, y0 + r * 0.72], [r * 1.22, y0 + r * 0.9], [r, y0 + r * 1.1]], 16);
  s.skin(TRIM, [ring(r, y0 + r * 1.1), ring(r * 0.98, y0 + (top - y0) * 0.4), ring(r * 0.86, top)], { cap: false });
  if (ionic) { k.block(TRIM, f, u - r * 1.05, u + r * 1.05, top, y1 - 0.14, d - r * 0.9, d + r * 0.9); for (const e of [-1, 1]) k.hoop(TRIM, f, [u + e * r * 1.15, top + 0.12], [[0.2, d - r * 0.9], [0.2, d + r * 0.98], [0.02, d + r * 1.05]], 12); k.block(TRIM, f, u - r * 1.4, u + r * 1.4, y1 - 0.14, y1, d - r, d + r); return; }
  k.turned(TRIM, x, -z, [[r * 0.86, top], [r * 0.95, top + r * 0.1], [r * 0.9, top + r * 0.2]], 16);
  // Two rows of leaves that curl outward, under four horns.
  for (const [y, h, e, turn] of [[top + r * 0.15, r * 0.75, 1.12, 0], [top + r * 0.55, r * 0.9, 1.25, 0.5]]) for (let i = 0; i < 8; i++) {
    const a = ((i + turn) / 8) * 2 * PI, q = (t, w, l) => [x + r * t * cos(a) - r * w * sin(a), y + l, z - r * t * sin(a) - r * w * cos(a)];
    s.quad(TRIM, q(0.9, -0.3, 0), q(0.9, 0.3, 0), q(e, 0.22, h), q(e, -0.22, h)); s.quad(FRIEZE, q(e, -0.22, h), q(e, 0.22, h), q(e + 0.12, 0.12, h * 0.82), q(e + 0.12, -0.12, h * 0.82));
  }
  k.turned(TRIM, x, -z, [[r * 0.88, top + r * 0.15], [r * 1.0, top + r * 1.4], [r * 1.25, top + r * 1.75]], 12);
  k.square(TRIM, x, -z, [[r * 1.22, y1 - r * 0.35], [r * 1.36, y1 - r * 0.22], [r * 1.36, y1]]);
}
/** The layered band over the columns, from `a` to `b` along a side. */
const crown = (f, a, b) => {
  k.mould(TRIM, f, a, b, [[-0.6, ORDER], [0.02, ORDER], [0.02, ORDER + 0.32], [0.07, ORDER + 0.34], [0.07, ORDER + 0.68], [0.16, ORDER + 0.76], [0.16, ORDER + 0.84], [0, ORDER + 0.86]]);
  k.pane(FRIEZE, f, a, b, ORDER + 0.86, ORDER + 1.75, 0);
  k.mould(TRIM, f, a, b, [[0, ORDER + 1.75], [0.1, ORDER + 1.8], [0.1, ORDER + 1.86], [0.12, ORDER + 1.88], [0.12, ORDER + 2.12], [0.3, ORDER + 2.18], [0.92, ORDER + 2.24], [0.96, ORDER + 2.5], [1.1, ORDER + 2.72], [0, ORDER + 2.75]]);
  k.row(TRIM, f, a, b, 0.42, 0.22, ORDER + 1.9, ORDER + 2.1, 0.1, 0.27); k.row(TRIM, f, a, b, 0.91, 0.3, ORDER + 2.12, ORDER + 2.26, 0.2, 0.86);
};

// ---- The reading hall ----
const hall = box(-X, X, BACK, FRONT), [, east, north, west] = sides(hall), BAY = [9.27, 13.83, 18.38, 22.93, 27.5], COLUMNS = [4.65, 7, 11.55, 16.1, 20.65, 25.2, 29.8, 32.1];
const mirrored = (list) => [...list.map((v) => -v), ...list];
// Below the ledge: small square windows, and the portal.
const DOOR = { u0: -1.55, u1: 1.55, y0: 0, y1: 5.6, deep: 0.7, fill: (h, d) => { k.pane(DARK, north, h.u0, h.u1, h.y0, h.y1, d); for (const e of [-1, 0, 1]) k.block(BRONZE, north, e * 1.02 - 0.5, e * 1.02 + 0.5, 0.05, 3.3, d, d + 0.08); k.block(BRONZE, north, -1.55, 1.55, 3.3, 3.55, d, d + 0.14); for (const e of [-1.02, 0, 1.02]) for (const y of [3.7, 4.6]) k.block(GLASS, north, e - 0.42, e + 0.42, y, y + 0.75, d, d + 0.04); } };
k.wall(STONE, north, -X, X, LOW, LEDGE, 0.2, [...mirrored(BAY).map((u) => ({ u0: u - 1.2, u1: u + 1.2, y0: 1.5, y1: 4.25, deep: 0.65, fill: sash(north, 3, 1) })), ...[-3.2, 3.2].map((u) => ({ u0: u - 0.45, u1: u + 0.45, y0: 0.5, y1: 3.6, deep: 0.5, fill: sash(north, 1, 2) }))]);
for (const f of [east, west]) k.wall(STONE, f, -f.long / 2, f.long / 2, LOW, LEDGE, 0.2, []);
k.ledge(STONE, hall, [[0.2, LOW], [0.42, LOW], [0.42, 0.75], [0.2, 0.9]]);
for (const f of [north, east, west]) k.mould(TRIM, f, -f.long / 2 - 0.4, f.long / 2 + 0.4, [[0.2, LEDGE - 0.5], [0.3, LEDGE - 0.4], [0.5, LEDGE - 0.2], [0.5, LEDGE], [-0.75, LEDGE + 0.02]]);
// The portal stands in front of the wall, with its own cornice at 7.3 m.
k.wall(TRIM, north, -2.35, 2.35, 0, 6.6, 0.55, [{ ...DOOR, deep: 0.3 }]);
for (const e of [-1, 1]) { const f = north; s.quad(TRIM, ...(e > 0 ? [f.at(2.35, 0, 0.55), f.at(2.35, 0, 0), f.at(2.35, 6.6, 0), f.at(2.35, 6.6, 0.55)] : [f.at(-2.35, 0, 0), f.at(-2.35, 0, 0.55), f.at(-2.35, 6.6, 0.55), f.at(-2.35, 6.6, 0)])); k.block(TRIM, f, e * 1.75 - 0.12, e * 1.75 + 0.12, 0, 5.85, 0.5, 0.66); }
k.block(TRIM, north, -1.87, 1.87, 5.62, 5.86, 0.5, 0.66); k.block(TRIM, north, -2.55, 2.55, 6.6, 6.9, -0.6, 0.72); k.block(TRIM, north, -2.8, 2.8, 6.9, 7.12, -0.6, 1.05); k.row(COPPER, north, -2.7, 2.7, 0.36, 0.24, 7.12, 7.42, 0.8, 1.0);
// The tall windows between the columns.
const WALL = -0.62, tall = (u, w) => ({ u0: u - w / 2, u1: u + w / 2, y0: 8.05, y1: 13.75, deep: 0.35, fill: sash(north, 4, 4) });
k.wall(STONE, north, -X, X, LEDGE, ORDER, WALL, [...mirrored(BAY).map((u) => tall(u, 2.95)), { ...tall(0, 2.7) }, ...[-2.75, 2.75].map((u) => ({ ...tall(u, 1.5), fill: sash(north, 2, 4) }))]);
for (const u of mirrored(BAY)) {
  k.block(TRIM, north, u - 1.68, u + 1.68, 7.72, 7.98, WALL, WALL + 0.16); k.block(TRIM, north, u - 1.45, u + 1.45, 5.6, 7.45, WALL, WALL + 0.06);
  k.row(FRIEZE, north, u - 1.4, u + 1.4, 0.4, 0.24, 7.08, 7.36, WALL, WALL + 0.12);
  for (const [a, b, c, d] of [[-1.65, -1.48, 8, 13.92], [1.48, 1.65, 8, 13.92], [-1.65, 1.65, 13.76, 13.95]]) k.block(TRIM, north, u + a, u + b, c, d, WALL, WALL + 0.1);
}
k.block(TRIM, north, -3.9, 3.9, 7.72, 7.98, WALL, WALL + 0.25);
for (const u of [-1.72, 1.72]) column(north, u, WALL + 0.3, 0.3, 7.98, 13.95, { flutes: 12, ionic: true });
k.block(TRIM, north, -3.8, 3.8, 13.95, 14.35, WALL, WALL + 0.6);
// Carved upright panels between the paired columns.
for (const u of mirrored([5.83, 30.95])) { k.block(TRIM, north, u - 0.36, u + 0.36, 7.9, 13.9, WALL, WALL + 0.06); for (let i = 0; i < 9; i++) { k.hoop(FRIEZE, north, [u, 8.5 + i * 0.6], [[0.2, WALL + 0.06], [0.17, WALL + 0.15], [0.05, WALL + 0.12]], 8); } }
for (const u of mirrored(COLUMNS)) column(north, u, -0.12, 0.56, LEDGE, ORDER);
crown(north, -X, X);
// The library's name on the frieze, between two carved panels.
const name = k.addPicture(await sharp(Buffer.from('<svg xmlns="http://www.w3.org/2000/svg" width="2048" height="160"><rect width="2048" height="160" fill="#c9c4b8"/><text x="1024" y="118" font-family="Liberation Serif, serif" font-size="116" textLength="1880" fill="#6f695e" text-anchor="middle">THE UNIVERSITY LIBRARY</text></svg>')).png().toBuffer(), "stone", false);
k.picture(name, north, [0, ORDER + 1.31], 0.03, [[-4.9, -0.383], [4.9, -0.383], [4.9, 0.383], [-4.9, 0.383]], [9.8, 0.766]);
for (const u of [-6.2, 6.2]) { k.block(FRIEZE, north, u - 1.15, u + 1.15, ORDER + 0.95, ORDER + 1.68, 0, 0.1); for (const e of [-0.6, 0, 0.6]) k.hoop(TRIM, north, [u + e, ORDER + 1.31], [[0.27, 0.1], [0.2, 0.17], [0.06, 0.13]], 10); }

// ---- The two ends, each with a great arched window under a gable ----
for (const f of [east, west]) {
  const c = f === east ? MID - (FRONT + BACK) / 2 : (FRONT + BACK) / 2 - MID, H = f.long / 2, at = (u, y) => [u, y], r = 3.35, spring = 13.1;
  const hole = { u0: c - r - 0.9, u1: c + r + 0.9, y0: LEDGE, y1: spring + r + 0.9, deep: 0.55, arch: true, fill: (h, d) => k.wall(STONE, f, h.u0, h.u1, h.y0, h.y1, d, [{ u0: c - r, u1: c + r, y0: 6.2, y1: spring + r, deep: 0.5, arch: true, fill: sash(f, 6, 8, 0.12) }]) };
  k.wall(STONE, f, -H, H, LEDGE, EAVE, -0.3, [hole]);
  for (const [q, d] of [[r + 1.0, -0.12], [r + 0.55, -0.66]]) k.hoop(TRIM, f, [c, spring], [[q + 0.12, d - 0.2], [q + 0.12, d], [q - 0.1, d], [q - 0.1, d - 0.2]], 40, 0, 0.5);
  k.row(FRIEZE, f, c - r, c + r, 0.62, 0.36, 5.4, 6.0, -0.9, -0.75);
  // Pilasters on both sides of the arch carry the ends of the gable.
  for (const e of [-1, 1]) for (const u of [e * 5.35, e * 7.1, e * 8.95]) {
    if (Math.abs(u + c) > H + 0.1) continue;
    k.block(TRIM, f, u + c - 0.5, u + c + 0.5, LEDGE, ORDER - 1.1, -0.4, 0); k.block(TRIM, f, u + c - 0.62, u + c + 0.62, LEDGE, LEDGE + 0.5, -0.4, 0.1); for (let i = 0; i < 5; i++) k.block(FRIEZE, f, u + c - 0.4 + i * 0.18, u + c - 0.32 + i * 0.18, LEDGE + 0.6, ORDER - 1.2, -0.02, 0.05);
    k.slab(TRIM, f, [[u + c - 0.5, ORDER - 1.1], [u + c + 0.5, ORDER - 1.1], [u + c + 0.68, ORDER - 0.15], [u + c + 0.68, ORDER], [u + c - 0.68, ORDER], [u + c - 0.68, ORDER - 0.15]], -0.4, 0.16);
  }
  crown(f, -H, c - r - 1.15); crown(f, c + r + 1.15, H);
  // The gable, in front of the end of the roof, and its sloping cornice.
  const gable = [at(c - 10.9, EAVE), at(c - 4.36, EAVE)];
  for (let i = 0; i <= 12; i++) { const a = PI - 0.09 - ((PI - 0.18) * i) / 12, y = spring + 4.25 * sin(a); if (y > EAVE) gable.push(at(c + 4.25 * cos(a), y)); }
  gable.push(at(c + 4.36, EAVE), at(c + 10.9, EAVE), at(c, RIDGE - 0.1));
  k.slab(STONE, f, gable, -0.8, -0.3);
  for (const e of [-1, 1]) {
    const slope = (q, y) => [c + e * q, EAVE + ((RIDGE - EAVE) * (10.9 - q)) / 10.9 + y];
    for (const [y0, y1, d] of [[-0.62, -0.38, -0.05], [-0.38, -0.12, 0.55], [-0.12, 0.2, 0.8]]) { const p = [slope(11.1, y0), slope(0, y0), slope(0, y1), slope(11.1, y1)]; k.slab(TRIM, f, e > 0 ? p : p.reverse(), -0.6, d); }
    for (let q = 1; q < 10.6; q += 0.85) { const [u, y] = slope(q, -0.5); k.block(TRIM, f, u - 0.14, u + 0.14, y - 0.1, y + 0.12, -0.1, 0.5); }
  }
  k.block(COPPER, f, c - 0.45, c + 0.45, RIDGE + 0.1, RIDGE + 0.5, -0.5, 0.6); k.slab(COPPER, f, [[c - 0.4, RIDGE + 0.5], [c + 0.4, RIDGE + 0.5], [c + 0.6, RIDGE + 1.1], [c, RIDGE + 1.7], [c - 0.6, RIDGE + 1.1]], 0, 0.25);
}

// ---- The tile roof, its skylights and the green cresting ----
const EDGE = 1.1, roof = (x, n) => [x, RIDGE - ((RIDGE - EAVE) * Math.abs(n - MID)) / (FRONT + EDGE - MID), -n], ribs = 116;
for (const [a, b] of [[FRONT + EDGE, MID], [MID, BACK - 1.0]]) s.quad(TILE, roof(X + 0.3, a), roof(-X - 0.3, a), roof(-X - 0.3, b), roof(X + 0.3, b));
for (let i = 0; i <= ribs; i++) { const x = -X + (2 * X * i) / ribs; for (const n of [FRONT + EDGE - 0.4, BACK - 0.8]) { const [p, q] = [roof(x, n), roof(x, MID)]; p[1] += 0.05; q[1] += 0.05; s.bar("clay #94492f", p, q, 0.13, 0.1); } }
s.bar(COPPER, [-X, RIDGE + 0.05, -MID], [X, RIDGE + 0.05, -MID], 0.4, 0.3);
for (const [c, w] of [[-17.4, 13.6], [0, 9.4], [17.4, 13.6]]) {
  const up = (x, n, y) => { const p = roof(x, n); p[1] += y; return p; }, [a, b] = [MID + 5.6, MID + 0.6], [l, r] = [c - w / 2, c + w / 2];
  s.quad(SKY, up(r, a, 0.42), up(l, a, 0.42), up(l, b, 0.42), up(r, b, 0.42));
  s.quad(COPPER, up(r, a, 0), up(l, a, 0), up(l, a, 0.42), up(r, a, 0.42)); for (const [x, e] of [[l, 1], [r, 0]]) { const p = [up(x, a, 0), up(x, b, 0), up(x, b, 0.42), up(x, a, 0.42)]; s.quad(COPPER, ...(e ? p : p.reverse())); }
  for (let i = 0; i <= Math.round(w / 0.95); i++) { const x = l + (w * i) / Math.round(w / 0.95); s.bar(COPPER, up(x, a, 0.46), up(x, b, 0.46), 0.09, 0.08); }
  for (const n of [a, (a + b) / 2, b]) s.bar(COPPER, up(l, n, 0.46), up(r, n, 0.46), 0.12, 0.1);
}
k.block(COPPER, north, -X - 1, X + 1, EAVE + 0.04, EAVE + 0.2, 0.7, 1.08);
k.row(COPPER, north, -X - 1, X + 1, 0.62, 0.42, EAVE + 0.2, EAVE + 0.62, 0.86, 1.02);
for (const f of [east, west]) for (const e of [-1, 1]) k.row(COPPER, f, e > 0 ? f.long / 2 : -f.long / 2 - 1, e > 0 ? f.long / 2 + 1 : -f.long / 2, 0.6, 0.4, EAVE + 0.2, EAVE + 0.7, 0.4, 0.9);

// ---- The blocks behind it ----
const rest = box(-30.9, 31, -72.6, BACK + 0.5), TOP = 17.1;
for (const [i, f] of sides(rest).entries()) {
  if (i === 2) continue;
  const L = f.long, n = Math.round((L - 4) / 4.55), step = (L - 4) / n, bays = Array.from({ length: n }, (_, j) => -L / 2 + 2 + step * (j + 0.5));
  k.wall(STONE, f, -L / 2, L / 2, LOW - 2, LEDGE, 0.15, bays.map((u) => ({ u0: u - 1, u1: u + 1, y0: 1.5, y1: 4.2, deep: 0.45, fill: sash(f, 2, 1) })));
  k.mould(TRIM, f, -L / 2, L / 2, [[0.15, LEDGE - 0.4], [0.32, LEDGE - 0.2], [0.32, LEDGE], [0, LEDGE + 0.02]]);
  k.wall(STONE, f, -L / 2, L / 2, LEDGE, 14.7, 0, bays.map((u) => ({ u0: u - 1.15, u1: u + 1.15, y0: 6.6, y1: 13.6, deep: 0.5, fill: (h, d) => { sash(f, 3, 5)(h, d); k.block(TRIM, f, h.u0, h.u1, 9.9, 10.5, d, d + 0.25); } })));
  for (const u of bays) for (const e of [-1, 1]) k.block(TRIM, f, u + e * (step / 2) - 0.38, u + e * (step / 2) + 0.38, LEDGE, 14.7, 0, 0.09);
}
k.ledge(TRIM, rest, [[0, 14.7], [0.14, 14.8], [0.14, 15.2], [0.05, 15.3], [0.05, 16], [0.3, 16.2], [0.75, 16.35], [0.85, 16.9], [0, TOP]]);
// A low roof of tiles runs all around, and a flat one lies inside it.
k.ledge(TILE, rest, [[0.8, 16.92], [-3.2, 18.05]]); k.lid("roof #b9b5ab", grow(rest, -3.2), 18.02);
// The square block in the middle, with a tile roof that steps up to a glass one.
const mid = box(-16.6, 16.7, -58.3, -25.2), hip = (e, y) => grow(mid, e).map(([a, b]) => [a, y, -b]);
for (const f of sides(mid)) k.wall("ashlar #cbc6bb", f, -f.long / 2, f.long / 2, 17.8, 21, 0, Array.from({ length: 6 }, (_, i) => ({ u0: -14.2 + i * 5.2, u1: -11.8 + i * 5.2, y0: 18.7, y1: 20.3, deep: 0.3, fill: sash(f, 3, 1) })));
s.skin(TILE, [hip(0.5, 21), hip(-6.6, 23.9), hip(-6.6, 24.6)], { cap: false }); s.skin(SKY, [hip(-6.7, 24.6), hip(-16.2, 27.4)]);
for (let i = 1; i < 14; i++) for (const f of sides(mid)) { const t = -9.8 + (i * 19.6) / 14, e = Math.abs(t) / 9.9; s.bar(COPPER, f.at(t, 24.65, -6.7), f.at(t, 24.65 + 2.8 * (1 - e), -6.7 - 9.5 * (1 - e)), 0.1, 0.08); }
k.square(COPPER, 0.05, -41.75, [[1, 27.2], [1, 28.6], [1.2, 28.7], [0.1, 29.4]]);
for (const [a, b, c, d, y] of [[-4.6, 4.7, -20.4, BACK, 20.3], [-11.8, -7.2, -25.2, -20.9, 20], [-5.4, 6.8, -25.2, -21.5, 19.3], [7.2, 11.8, -25.2, -20.9, 19.5], [-20.5, -8.2, -66, -58.3, 20.2], [4.5, 8.4, -62.5, -58.3, 20], [-26.5, -23.5, -30, -26, 20.4]]) { const p = box(a, b, c, d); for (const f of sides(p)) k.pane("ashlar #cbc6bb", f, -f.long / 2, f.long / 2, 17.5, y, 0); k.lid("roof #b9b5ab", p, y); }

// ---- The terrace: four pavilions with glass roofs over the stacks below, and balustrades ----
for (const x of [-30.1, -15.2, 15.1, 30.2]) {
  const p = box(x - 3.25, x + 3.25, 21.3, 27.8), o = grow(p, 0);
  for (const f of sides(o)) { k.pane(STONE, f, -f.long / 2, f.long / 2, LOW - 1.5, 1.45, 0); k.block(FRIEZE, f, -f.long / 2 + 0.8, f.long / 2 - 0.8, -0.3, 1.1, -0.05, 0.02); }
  k.ledge(TRIM, o, [[0, 1.45], [0.14, 1.52], [0.14, 1.8], [-0.3, 1.86]]);
  s.skin(SKY, [grow(o, -0.3).map(([a, b]) => [a, 1.84, -b]), grow(o, -3.1).map(([a, b]) => [a, 2.8, -b])]);
  for (let i = 0; i <= 6; i++) for (const f of sides(grow(o, -0.3))) { const t = -2.8 + i * 0.933, e = Math.abs(t) / 2.95; s.bar(COPPER, f.at(t, 1.88, 0), f.at(t, 1.88 + 0.94 * (1 - e), -2.85 * (1 - e)), 0.07, 0.07); }
  k.square(COPPER, x, 24.55, [[0.25, 2.75], [0.18, 3], [0.01, 3.4]]);
}
/** A balustrade between two spots on the ground. */
function rail([x0, n0], [x1, n1], y = -0.05) {
  const L = Math.hypot(x1 - x0, n1 - n0), at = (t) => [x0 + ((x1 - x0) * t) / L, n0 + ((n1 - n0) * t) / L], a = at(0), b = at(L);
  s.bar(TRIM, [a[0], y - 0.35, -a[1]], [b[0], y - 0.35, -b[1]], 0.5, 1.1); s.bar(TRIM, [a[0], y + 0.96, -a[1]], [b[0], y + 0.96, -b[1]], 0.46, 0.16);
  const n = Math.max(1, Math.round(L / 5.5));
  for (let i = 0; i <= n; i++) { const [x, m] = at((L * i) / n); k.square(TRIM, x, m, [[0.3, y - 0.9], [0.3, y + 1.06]]); }
  for (let t = 0.55; t < L - 0.45; t += 0.3) { const [x, m] = at(t); k.turned(TRIM, x, m, [[0.1, y + 0.2], [0.055, y + 0.34], [0.12, y + 0.48], [0.05, y + 0.72], [0.09, y + 0.88]], 6); }
}
for (const e of [-1, 1]) { rail([e * 5.8, 19.4], [e * 12.4, 19.4]); rail([e * 18.4, 27.3], [e * 26.9, 27.3]); rail([e * 32.9, 13.2], [e * 32.9, 21.2]); rail([e * 5.8, 34.7], [e * 11.6, 34.7], -1.9); }
/** The bronze lamps on the terrace, green with age. */
for (const [x, n, y] of [[-5.8, 19.4, 1], [5.8, 19.4, 1], [-5.8, 34.7, -0.85], [5.8, 34.7, -0.85], [-5.8, 10.2, 0], [5.8, 10.2, 0], [-12.4, 10.2, 0], [12.4, 10.2, 0]]) {
  k.square(TRIM, x, n, [[0.45, y - 0.9], [0.45, y + 0.05]]); k.turned("copper #5f8f7c", x, n, [[0.36, y], [0.36, y + 0.15], [0.16, y + 0.4], [0.2, y + 0.6], [0.09, y + 0.8], [0.07, y + 2.6], [0.15, y + 2.7], [0.1, y + 2.8]], 10);
  k.square("lamp #f4ecd4", x, n, [[0.14, y + 2.8], [0.24, y + 3.3]]); k.square("copper #5f8f7c", x, n, [[0.3, y + 3.3], [0.2, y + 3.42], [0.05, y + 3.65]]);
}
k.turn(16.45);
writeFileSync(out, k.save());
