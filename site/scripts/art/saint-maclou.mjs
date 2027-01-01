// node site/scripts/art/saint-maclou.mjs
import { box, lift, sides } from "./masonry.mjs";
import { ngon } from "./gothic.mjs";
import { stone, publish } from "./rouen-stone.mjs";
import { spot, times } from "./rouen.mjs";
import { wall, trim, shade, pale, slate, glass, iron } from "./rouen-gothic.mjs";

const { k, s, solid, roof, band, beam, cross, finial, rod, portal, rose, niche, arch, flyer, gable, railing, xyz } =
  stone();
const centre = [-1.6, -0.6],
  both = [-1, 1];
function tracery(f, u, w, b, t, n = 3) {
  arch(trim, f, u, w, b, t - 0.74 * w, 0.74 * w, 0.23, 0.19);
  k.glazing(f, { u, w, y0: b, y1: t, rise: w * 0.74 }, 0.05, {
    glass,
    lights: n,
    bar: pale,
    cross: 1.55,
    thick: 0.115,
  });
  k.block(trim, f, u - w / 2 - 0.2, u + w / 2 + 0.2, b - 0.27, b, 0, 0.32);
}
function pier(f, u, h, d) {
  k.block(wall, f, u - 0.56, u + 0.56, 0, h, -0.27, d);
  for (const [y, r] of [
    [1, 0.73],
    [h * 0.52, 0.66],
    [h - 0.15, 0.6],
  ])
    k.block(trim, f, u - r, u + r, y - 0.27, y, 0, d + 0.17);
  k.pinnacle(trim, spot(f, u, d - 0.25), 0.4, h - 0.15, 4.2);
}
// The side chapels stop either side of the projecting transept.
for (const [a, b, count] of [
  [-22.1, -6.2, 3],
  [3, 15.2, 2],
]) {
  const pitch = (b - a) / count,
    core = box(a, b, -5.15, 3.95),
    aisle = box(a, b, -12.5, 12.5);
  const high = solid(core, 23),
    low = solid(aisle, 12.6);
  roof(core, 22.94, 30.2);
  band(trim, aisle, 12.6);
  band(trim, core, 22.94);
  for (const i of [0, 2]) {
    const f = low[i],
      g = high[i];
    const r = f.long / 2;
    k.shed(
      wall,
      slate,
      [
        [...spot(f, -r, 0), 12.65],
        [...spot(f, r, 0), 12.65],
        [...spot(g, r, 0), 16.59],
        [...spot(g, -r, 0), 16.59],
      ],
      12.53,
      { over: 0.12 },
    );
    for (let j = 0; j < count; j++) {
      const u = (j + 0.5 - count / 2) * pitch;
      tracery(f, u, pitch * 0.68, 2.1, 11.9);
      tracery(g, u, pitch * 0.64, 16.65, 22.5);
    }
    for (let j = 0; j <= count; j++) {
      const u = (j - count / 2) * pitch;
      pier(f, u, 14, 0.86);
      flyer(g, u, (i === 0 ? 7.35 : 8.55) + 0.4, 22.45, 12.87);
    }
    railing(f, f.long, 12.55, 0.09, Math.round(f.long / 0.78));
  }
}
// Five-sided end of the sanctuary and radiating chapels.
for (const [r, h, top, base] of [
  [12.2, 12.6, 17, 0],
  [4.58, 23, 30.2, 12.55],
]) {
  const p = times(6, (i) => {
    const a = Math.PI * (i / 5 - 0.5);
    return [15.15 + r * Math.cos(a), -0.6 + r * Math.sin(a)];
  });
  const fs = solid(p, h, wall, base);
  for (const f of fs.slice(0, 5)) {
    tracery(f, 0, f.long * 0.67, base ? 16.8 : 2.1, h - 0.55, base ? 2 : 4);
    if (!base) {
      pier(f, -f.long / 2, 13.65, 0.83);
      railing(f, f.long, 12.54, 0.12, 8);
    } else flyer(f, 0, 7.79, 22.5, 12.92);
    k.block(trim, f, -f.long / 2, f.long / 2, h - 0.31, h, 0, 0.32);
  }
  s.skin(slate, [
    lift(p, h),
    lift(
      p.map(([x, n]) => [15.15 + (x - 15.15) * 0.01, -0.6 + (n + 0.6) * 0.01]),
      top,
    ),
  ]);
}
const arms = box(-6.3, 3.1, -13.7, 13.35),
  faces = solid(arms, 23.1);
roof(arms, 23.05, 29.3, true);
for (const f of [faces[0], faces[2], sides(box(-22.1, -20, -5.15, 3.95))[3]]) {
  const west = f.mid[0] < -20;
  for (const e of both) pier(f, e * 4.29, 23.1, 1);
  if (!west) portal(f, 0, 0.59);
  k.slab(
    wall,
    f,
    [
      [-4.5, 23],
      [4.5, 23],
      [0, 29.53],
    ],
    -0.35,
    0.15,
  );
  gable(f, 0, 9.12, 23, 6.65, 0.32);
  rose(f, 0, 18.42, 3.45, 0.23, 12);
  niche(f, 0, 1.42, 24, 27, 0.29, glass);
  for (const e of both) rod(trim, f, e * 3.8, 11, 23, 0.57, 0.29);
}
// The porch folds back on itself. Its outer two arches have blind backs.
const screen = [
  [-22, 12.45],
  [-24.82, 8.35],
  [-26.25, 3],
  [-26.25, -3.65],
  [-24.82, -8.7],
  [-22, -12.5],
];
for (const [i, f] of sides(screen).slice(0, 5).entries()) {
  const w = f.long,
    h = i === 2 ? 11.2 : 10.1;
  const p = [spot(f, -w / 2, 0), spot(f, w / 2, 0), spot(f, w / 2, -4.65), spot(f, -w / 2, -4.65)];
  solid(p, h, wall);
  if (i === 0 || i === 4) niche(f, 0, w * 0.8, 0.18, h - 0.6, 0.08, shade);
  else {
    portal(f, 0, w * 0.084);
    for (let j = 0; j < 3; j++)
      arch(
        j === 1 ? shade : trim,
        f,
        0,
        w * (0.76 + 0.08 * j),
        0,
        h * 0.53,
        h * (0.36 + j * 0.051),
        0.65 + j * 0.14,
        0.16,
      );
    for (const e of both) rod(trim, f, e * w * 0.406, 0, h * 0.61, 1.14, 0.19);
    for (let j = -1; j < 2; j++) niche(f, j * w * 0.132, w * 0.103, h * 0.684, h * (j ? 0.786 : 0.869), 0.12, shade);
  }
  const rise = i === 2 ? 6.54 : 4.71;
  k.slab(
    wall,
    f,
    [
      [-w / 2, h - 0.15],
      [w / 2, h - 0.15],
      [0, h + rise],
    ],
    -0.4,
    0.04,
  );
  gable(f, 0, w, h - 0.15, rise, 0.27);
  for (let j = -1; j < 2; j++) niche(f, j * w * 0.178, w * 0.137, h + 0.03, h + rise * (j ? 0.48 : 0.76), 0.12, glass);
  pier(f, -w / 2, h + 0.65, 0.7);
  if (i === 4) pier(f, w / 2, h + 0.65, 0.7);
}
// Square lantern, openwork crown and the ribs of the octagonal stone spire.
const lantern = box(-6.2, 3, -5.2, 4);
for (const f of solid(lantern, 40, wall, 23)) {
  for (const u of [-2.26, 0, 2.26]) tracery(f, u, 1.82, 30.5, 39.3, 2);
  for (const u of [-3.6, 3.6]) {
    k.block(trim, f, u - 0.39, u + 0.39, 25, 40, 0, 0.53);
    k.pinnacle(pale, spot(f, u, 0.35), 0.47, 39.8, 5.63);
  }
  railing(f, f.long, 40, 0.06, 11);
  gable(f, 0, 7.8, 39.65, 5.4, 0.51);
}
for (const y of [30.11, 40]) band(trim, lantern, y, 0.45);
for (const p of lantern) k.pinnacle(trim, p, 0.66, 39.9, 8.4);
const ring = (r) => ngon(centre, r, 8);
k.lathe(shade, centre, 8, [
  [4.26, 40],
  [3.58, 47],
  [0.16, 78],
]);
for (let i = 0; i < 8; i++) {
  const p = ring(4.29)[i],
    q = ring(0.2)[i];
  beam(pale, xyz(p, 40), xyz(q, 77.95), 0.225);
  for (let j = 0; j < 19; j++) {
    const a = j / 20,
      c = p.map((v, t) => v + (q[t] - v) * a);
    finial(c, 40 + j * 1.9, 0.86 - j * 0.022, 0.24 - j * 0.008);
  }
  for (const y of [41, 47, 52, 56.5, 60.5, 64, 67, 70, 72.5]) {
    const r = (78 - y) * 0.11 + 0.18,
      f = sides(ring(r))[i],
      h = 0.88 * r + 0.56;
    niche(f, 0, f.long * 0.58, y, y + h, 0.015, iron, r * 0.56, pale);
  }
}
for (const y of [46.4, 55.8, 63.6, 69.65, 74.55]) {
  const r = (78 - y) * 0.11 + 0.23;
  k.lathe(trim, centre, 8, [
    [r, y - 0.22],
    [r + 0.18, y],
    [r, y + 0.25],
  ]);
}
cross(centre, 77.76, 2.44);
await publish(
  k,
  "saint-maclou",
  "Église Saint-Maclou",
  "w64201546",
  [49.4397838, 1.0983809],
  -6.6,
  "Drawn in site/scripts/art/saint-maclou.mjs. OpenStreetMap plan, IGN LiDAR HD surface at 12–17 m over the aisles, 30 m at the ridge and 80.2 m at the tip. Five porch bays, stone ribs, window tracery, pinnacles and buttresses are interpretations from photos.",
);
