// node site/scripts/art/rouen-courts.mjs [palais-de-justice | bourgtheroulde]
import { box } from "./masonry.mjs";
import { ngon } from "./gothic.mjs";
import { stone, publish } from "./rouen-stone.mjs";
import { spot } from "./rouen.mjs";
import { wall, trim, pale, shade, slate, glass, iron, lead, door } from "./rouen-gothic.mjs";
const both = [-1, 1];
function courts() {
  const t = stone(),
    { k, solid, cornice, window, round, arch, gable, finial, rod, beam } = t;
  function dormer(f, u, w, y, h) {
    const r = w / 2;
    k.block(wall, f, u - r, u + r, y - 0.5, y + h, -4.65, 0.12);
    window(f, u, w * 0.65, y + 0.27, y + h - 0.29, 0.17);
    k.slab(
      wall,
      f,
      [
        [u - r, y + h],
        [u + r, y + h],
        [u, y + h + w * 1.04],
      ],
      -3.85,
      0.13,
    );
    arch(trim, f, u, w * 0.73, y + h, y + h + 0.13, w * 0.54, 0.42, 0.15);
    gable(f, u, w * 1.14, y + h - 0.19, w * 1.24, 0.45, 0.17);
    k.hoop(
      shade,
      f,
      [u, y + h + w * 0.24],
      [
        [w * 0.18, 0.24],
        [w * 0.101, 0.3],
      ],
      14,
    );
    for (const e of both) {
      const x = u + e * r;
      rod(trim, f, x, y - 0.41, y + h + 0.77, 0.45, 0.29);
      finial(spot(f, x, 0.29), y + h + 0.49, w * 0.96, 0.17);
    }
  }
  function turret(c, r, h, tip, sidesCount = 8) {
    const p = ngon(c, r, sidesCount);
    const fs = solid(p, h);
    for (const y of [h * 0.34, h - 0.34, h]) cornice(p, y, 0.23);
    for (const f of fs) {
      const w = f.long * 0.56;
      round(f, 0, w, h * 0.091, h * 0.292, 0.03);
      window(f, 0, w, h * 0.434, h * 0.793);
      arch(trim, f, 0, w + 0.18, h * 0.416, h * 0.8, w * 0.86, 0.31, 0.16);
      rod(pale, f, -f.long * 0.464, 0.16, h, 0.34, 0.23);
    }
    k.lathe(slate, c, sidesCount, [
      [r + 0.4, h],
      [r * 0.89, h + 0.86],
      [0.1, tip - 0.58],
    ]);
    for (const [x, z] of p) beam(lead, [x, h + 0.55, -z], [c[0], tip - 0.52, -c[1]], 0.074);
    finial(c, tip - 0.62, 1.14, 0.161, iron);
  }
  return { ...t, dormer, turret };
}
async function palace() {
  const {
    k,
    s,
    solid,
    roof,
    cornice,
    round,
    window,
    dormer,
    turret,
    row,
    rod,
    railing,
    attic,
    gable,
    stack,
    beam,
    arch,
  } = courts();
  function wing(p, h, top, axis = false, hip = 0) {
    const fs = solid(p, h);
    for (const y of [1.01, 5.08, h - 0.62, h]) cornice(p, y);
    roof(p, h, top, axis, hip);
    return fs;
  }
  function facade(f, count, ornate = false) {
    const w = f.long / count;
    for (const [i, u] of row(count, w).entries()) {
      const width = Math.min(w * 0.53, 2.77);
      round(f, u, width, 0.32, 4.35, 0.04, ornate ? door : glass, width * 0.32);
      window(f, u, width, 6.34, 10.36, 0.05, glass, trim);
      if (!ornate) continue;
      for (const y of [5.26, 10.97]) {
        k.block(trim, f, u - width * 0.63, u + width * 0.63, y, y + 0.26, 0, 0.26);
        for (const x of row(5, width * 0.206, u))
          k.hoop(
            shade,
            f,
            [x, y + 0.56],
            [
              [0.226, 0.07],
              [0.139, 0.11],
            ],
            10,
          );
      }
      arch(trim, f, u, width + 0.55, 6.05, 10.34, 0.69, 0.32, 0.19);
      if (i % 2 === 0 || count <= 7) dormer(f, u, Math.min(w * 0.66, 3.98), 12.38, 3.75);
      else attic(f, u, 12.85, 1.41, 2.12, -0.48);
    }
    if (!ornate) return;
    railing(f, f.long, 12.23, 0.22, count * 7);
    for (const u of row(count + 1, w)) {
      k.block(wall, f, u - 0.35, u + 0.35, 0, 13.2, 0, 0.52);
      for (const y of [1.04, 5.01, 8.06, 11.62]) k.block(trim, f, u - 0.44, u + 0.44, y, y + 0.25, 0, 0.68);
      rod(pale, f, u, 5.14, 13.41, 0.63, 0.17);
      k.pinnacle(trim, spot(f, u, 0.27), 0.34, 12.65, 5.21);
    }
  }
  // The main court opens to the south. The north range is shorter
  // than the street frontage, which continues around four light wells.
  const north = wing(box(-12.72, 39.97, 8.68, 24.71), 12.33, 24.16);
  facade(north[0], 9, true);
  facade(north[2], 11);
  turret([12.75, 7.46], 2.96, 12.74, 21.73);
  for (const [a, b, top, inner] of [
    [-30.96, -12.7, 25.89, 1],
    [39.96, 58.34, 24.5, 3],
  ]) {
    const fs = wing(box(a, b, -24.94, 24.83), 12.32, top, true);
    for (const i of [0, 2]) {
      const f = fs[i],
        r = f.long / 2;
      facade(f, 3);
      k.slab(
        wall,
        f,
        [
          [-r, 12.3],
          [r, 12.3],
          [0, top],
        ],
        -0.42,
        0.08,
      );
      gable(f, 0, f.long, 12.28, top - 12.31, 0.27, 0.25);
      for (const u of [-3.61, 0, 3.61]) window(f, u, 1.39, 13.36, 16.22, 0.19);
      arch(trim, f, 0, 2.19, 17.4, 18.05, 2, 0.34, 0.26);
      for (const e of both) k.pinnacle(trim, spot(f, e * (r - 0.41), 0.14), 0.44, 11.76, 6.47);
    }
    facade(fs[inner], 9, true);
    for (const u of [-19.8, -6.8, 6.8, 19.8]) stack(fs[inner], u, -6.58, 16, top - 1.6);
  }
  // Secondary wings and the small enclosed courts at either end.
  for (const [a, b, c, d, h, ridge, along, outer] of [
    [-78, -65.91, -24.76, 24.75, 13.63, 24.41, true, 3],
    [-65.91, -30.94, -24.77, -13, 12.37, 18.57, false, 0],
    [-65.91, -30.94, 11.51, 24.76, 13.44, 20.83, false, 2],
    [-55.96, -43.47, -13, 11.51, 12.93, 17.04, true, 3],
    [-43.47, -30.94, -13, 5.07, 12.86, 17.93, false, 2],
    [69.78, 77.86, -24.95, 24.81, 12.1, 18.96, true, 1],
    [58.32, 69.78, -24.96, -16.72, 12.3, 17.46, false, 0],
    [58.32, 69.78, 15.92, 24.81, 12.3, 17.71, false, 2],
    [58.32, 69.78, -10.93, -0.33, 12.2, 16.1, false, 0],
    [58.32, 60.04, -16.73, 15.93, 11.71, 12.81, true, 1],
  ]) {
    const fs = wing(box(a, b, c, d), h, ridge, along, 1.97);
    for (const [i, f] of fs.entries()) {
      if (f.long < 3) continue;
      const count = Math.round(f.long / 4.61);
      facade(f, count);
      if (i === outer) for (const u of row(count, f.long / count)) attic(f, u, h + 0.48, 1.55, 1.82, -0.79);
    }
  }
  turret([-73.53, -20.47], 3.72, 15.36, 26.21);
  // Open stair on the west side of the court.
  for (let i = 0; i < 27; i++) s.box(trim, -10.54, 10.63 - i * 0.32, 4.43, 0.34, 0, 0.2 * (i + 1));
  for (const x of [-12.57, -8.49]) beam(trim, [x, 1.01, 10.79], [x, 6.47, 2.2], 0.37);
  await publish(
    k,
    "palais-de-justice",
    "Palais de Justice",
    "r1013841",
    [49.4423113, 1.0924041],
    -21.55,
    "Drawn in site/scripts/art/rouen-courts.mjs. The plan follows OpenStreetMap, including the main court and four light wells. IGN LiDAR HD gives the three steep ridges around 24–26 m. Court windows, turret, dormers, open stair and pinnacles estimated from photographs. Secondary ranges simplified.",
    { hollow: true },
  );
}
async function hotel() {
  const { k, solid, roof, cornice, round, window, turret, dormer, attic, stack, row, arch, finial } = courts();
  const main = box(-14.51, 19.99, 2.72, 14.4),
    north = solid(main, 13.59);
  roof(main, 13.61, 19.07, false, 3.26);
  cornice(main, 13.61);
  for (const u of row(8, 4.17)) {
    window(north[2], u, 1.93, 2.26, 5.21);
    window(north[2], u, 1.93, 8.17, 11.78);
    attic(north[2], u, 14.17, 1.71, 1.89, -1.01);
  }
  for (const u of [-5.03, -1.02, 3.01, 7.02, 11.05]) {
    for (const y of [0.8, 5.42, 9.78]) window(north[0], u, 2.17, y, y + 3.03);
    if (u < 5) dormer(north[0], u, 2.96, 13.18, 2.65);
    else attic(north[0], u, 14.04);
  }
  for (const u of row(3, 3.54)) {
    window(north[1], u, 1.98, 0.83, 3.27);
    window(north[1], u, 2.1, 4.82, 7.63);
    window(north[1], u, 1.84, 9.52, 12.28);
  }
  for (const y of [3.98, 8.58]) k.block(trim, north[1], -5.8, 5.8, y - 0.12, y + 0.14, 0, 0.26);
  const west = [
    [-18.02, -19.17],
    [-7.22, -17.81],
    [-6.94, 3.1],
    [-14.43, 14.3],
    [-14.56, 6.35],
    [-17.13, 6.35],
  ];
  const wf = solid(west, 13.11);
  roof(box(-17.48, -7.03, -18.54, 6.66), 13.1, 18.69, true, 4.57);
  for (const i of [1, 5])
    for (const u of row(5, 3.58)) {
      for (const y of [0.64, 5.07, 9.06]) window(wf[i], u, 1.94, y, y + 2.93);
    }
  turret([-6.15, 0.66], 2, 14.51, 20.51, 6);
  const gallery = [
      [-7.28, -17.81],
      [18.03, -13.93],
      [17.31, -12.38],
      [-7.21, -12.64],
    ],
    gf = solid(gallery, 8.12);
  k.shed(
    wall,
    slate,
    gallery.map(([x, n], i) => [x, n, i < 2 ? 11.2 : 8.21]),
    8.05,
  );
  for (const u of row(6, 3.65)) {
    round(gf[2], u, 2.69, 0.58, 4.18, 0.06, glass, 0.83);
    round(gf[2], u, 2.69, 5.11, 7.76, 0.06, glass, 0.72);
    window(gf[0], u, 1.92, 3.61, 6.95);
  }
  // East elevation on place de la Pucelle. Shallow oriel to the left.
  const east = box(14.86, 20.12, -12.72, 2.74),
    f = solid(east, 8.86)[1];
  cornice(east, 8.8);
  roof(east, 8.87, 10.96, true, 1.32);
  for (const [i, u] of row(4, 3.76).entries()) {
    if (i === 1 || i === 3) round(f, u, i === 3 ? 3.14 : 1.55, 0.03, 3.72, 0.05, door, 0.76);
    else window(f, u, 2.33, 0.81, 3.1);
    window(f, u, 2.53, 4.57, 7.56);
    attic(f, u, 9.22, 1.28, 1.13, -0.45);
  }
  arch(trim, f, 5.64, 3.45, 0, 3, 1.22, 0.52, 0.25);
  const oriel = [
    [20.09, -12.41],
    [21.21, -11.8],
    [21.21, -9.6],
    [20.09, -8.88],
  ];
  const faces = solid(oriel, 8.61, wall, 3.15);
  for (const q of faces.slice(0, 3)) {
    window(q, 0, q.long * 0.59, 4.54, 7.51);
    for (const u of [-0.46, 0.46]) finial(spot(q, u * q.long, 0.06), 8.56, 1.31, 0.16);
  }
  cornice(oriel, 8.52);
  stack(north[2], -13.31, -1.02, 14, 21.5);
  await publish(
    k,
    "bourgtheroulde",
    "Hôtel de Bourgtheroulde",
    "r1084226",
    [49.4420942, 1.0880741],
    -21,
    "Drawn in site/scripts/art/rouen-courts.mjs. OpenStreetMap courtyard and perimeter, IGN LiDAR HD roof profiles. Street range around 10 m, higher ranges behind. Turret, oriel, mullions and gallery interpreted from photos. Carved panels, entrances and rear wings simplified.",
    { hollow: true },
  );
}
await palace();
await hotel();
