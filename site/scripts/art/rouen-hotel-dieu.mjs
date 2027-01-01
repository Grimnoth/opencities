// Run from the repository root. Coordinates in metres relative to the junction
// with Sainte-Madeleine. Local east looks down the axis of the cour d'honneur.
import { mkdirSync, writeFileSync } from "node:fs";
import { box, sides } from "./masonry.mjs";
import { stone, publish } from "./rouen-stone.mjs";
import { pale, trim, shade, slate, lead, glass, iron, door } from "./rouen-gothic.mjs";
import { portable } from "./rouen.mjs";
import { enclosure, grille } from "./rouen-enclosure.mjs";

const at = [49.446105, 1.080495],
  angle = -32.12;
const name = "Hôtel-Dieu",
  both = [-1, 1];
const limestone = "ashlar #dbc9a7",
  ochre = "paint #d6b788",
  brick = "brick #ab7661";
function draw(near) {
  const { k, s, solid, roof, pediment, beam, row, rod, band, stack } = stone();

  function lights(f, u, y, h, w = 1.42, d = 0.07) {
    const a = u - w / 2,
      b = u + w / 2;
    k.pane(glass, f, a, b, y, y + h, d);
    if (!near) return;
    for (const x of [a, b]) rod(trim, f, x, y - 0.1, y + h + 0.12, d + 0.13, 0.16);
    k.block(pale, f, a - 0.18, b + 0.18, y - 0.14, y, d - 0.07, d + 0.23);
    k.block(trim, f, a - 0.1, b + 0.1, y + h, y + h + 0.2, d - 0.06, d + 0.15);
    k.pane(pale, f, u - 0.043, u + 0.043, y, y + h, d + 0.035);
    const count = Math.ceil(h / 0.55);
    for (let i = 1; i < count; i++) {
      const c = y + (i * h) / count;
      k.pane(pale, f, a, b, c - 0.025, c + 0.025, d + 0.03);
    }
  }

  function entrance(f, u, wide) {
    const h = wide ? 4.1 : 3.58,
      w = wide ? 2.85 : 2.08;
    k.face(door, f, k.arched(u, w, 0, h, w / 2), 0.11);
    if (!near) return;
    k.hoop(
      trim,
      f,
      [u, h - w / 2],
      [
        [w / 2 + 0.31, 0.19],
        [w / 2, 0.19],
      ],
      16,
      0,
      0.5,
    );
    for (const e of both) rod(pale, f, u + e * (w / 2 + 0.23), 0, h + 0.15, 0.38, 0.42);
    k.block(trim, f, u - w / 2 - 0.64, u + w / 2 + 0.64, h + 0.14, h + 0.42, 0, 0.5);
    pediment(f, u, w + 1.35, h + 0.42, 0.88, 0.5);
  }

  // Stone bands frame the tall middle storey. The west garden wings
  // have lower eaves, with larger dormers in place of a third row.
  function facade(f, centers, top, { entry, west = false, dormers = 0 } = {}) {
    const w = f.long / 2;
    if (near) {
      k.block(shade, f, -w, w, -0.4, 0.52, 0, 0.06);
      for (const h of west ? [4.52] : [4.52, 10.06]) {
        k.block(trim, f, -w, w, h - 0.18, h + 0.09, 0, 0.16);
      }
    }
    for (const [i, u] of centers.entries()) {
      if (i === entry) entrance(f, u, false);
      else lights(f, u, 0.84, 3.02);
      lights(f, u, west ? 5.12 : 5.54, west ? 3.11 : 3.92);
      if (!west) lights(f, u, top - 2.67, 1.81);
      if (near && dormers && i % dormers === 0) {
        const width = west ? 1.64 : 0.93,
          h = west ? 1.9 : 1.04,
          d = west ? -0.43 : -0.74;
        k.block(west ? trim : slate, f, u - width / 2, u + width / 2, top + 0.03, top + h + 0.56, -2.61, d);
        lights(f, u, top + 0.37, h, width - 0.36, d + 0.06);
        pediment(f, u, width + 0.18, top + h + 0.56, width * 0.27, d + 0.1, slate);
      }
    }
  }
  function wing(p, top, high, across, hip, m = limestone) {
    const fs = solid(p, top, m, -1.9);
    roof(p, top, high, across, hip);
    if (near) {
      band(trim, p, top, 0.31);
      if (top >= 12.5)
        k.ledge(ochre, p, [
          [0.02, 10.07],
          [0.02, top - 0.34],
        ]);
      for (const f of fs) for (const e of both) rod(trim, f, e * (f.long / 2 - 0.35), 0, top - 0.28, 0.1, 0.7);
    }
    return fs;
  }

  // The main, east-facing front and the central block behind it.
  const spine = wing(box(-31.1, 35.9, -0.82, 16.84), 13.1, 21.14, false, 3.5);
  facade(spine[2], row(13, 3.38, 7.3), 13.1, { dormers: 2 });
  for (const u of [-28, -24, -20, -16, -12, 13, 17, 21, 25]) facadeBay(spine[0], u);
  function facadeBay(f, u) {
    lights(f, u, 0.84, 3.02);
    lights(f, u, 5.54, 3.92);
    lights(f, u, 10.47, 1.81);
  }
  wing(box(15.5, 31.2, 16.84, 25.9), 10.75, 16.1, false, 3.5);
  const main = wing(box(30.9, 39.86, -28.45, 44.4), 13.28, 17.92, true, 2.4);
  facade(
    main[1],
    row(17, 2.91, -0.35).filter((u) => Math.abs(u + 0.35) > 7),
    13.28,
  );
  for (const u of [...row(7, 3.34, -22), ...row(7, 3.34, 19.5)]) facadeBay(main[3], u);
  for (const e of both) {
    const u = e * 25.55 - 0.35;
    k.face(door, main[1], k.arched(u, 3.05, 0, 4.29, 1.525), 0.21);
    if (near) {
      k.hoop(
        trim,
        main[1],
        [u, 2.765],
        [
          [1.83, 0.28],
          [1.525, 0.28],
        ],
        16,
        0,
        0.5,
      );
      for (const end of both) rod(trim, main[1], u + 1.68 * end, 0, 2.78, 0.28, 0.3);
    }
    lights(main[1], u, 5.54, 3.92);
    lights(main[1], u, 10.47, 1.81);
  }
  const central = wing(box(31.3, 40.57, 0.27, 15.33), 13.46, 20.18, false, 3.07);
  const front = central[1];
  for (const u of row(5, 2.88)) {
    if (!u) entrance(front, 0, true);
    else lights(front, u, 0.84, 3.02);
    lights(front, u, 5.54, 3.92);
    lights(front, u, 10.47, 2.22);
  }
  if (near) {
    for (const e of both) rod(pale, front, e * 4.68, 0, 13.45, 0.26, 0.62);
    const crown = k.arched(0, 9.98, 13.32, 15.89, 2.45, 20);
    k.slab(limestone, front, crown, -1.7, 0.12);
    for (let i = 2; i < crown.length - 1; i++)
      beam(pale, front.at(...crown[i], 0.19), front.at(...crown[i + 1], 0.19), 0.23);
    k.block(trim, front, -5.24, 5.24, 13.19, 13.59, 0, 0.38);
    k.hoop(
      pale,
      front,
      [0, 14.53],
      [
        [0.86, 0.16],
        [0.86, 0.31],
        [0, 0.31],
      ],
      32,
    );
    for (let i = 0; i < 12; i++) {
      const a = (i * Math.PI) / 6;
      beam(
        iron,
        front.at(0.61 * Math.cos(a), 14.53 + 0.61 * Math.sin(a), 0.34),
        front.at(0.75 * Math.cos(a), 14.53 + 0.75 * Math.sin(a), 0.34),
        0.058,
      );
    }
    for (const [x, y] of [
      [-0.33, 0.26],
      [0.22, 0.55],
    ])
      beam(iron, front.at(0, 14.53, 0.34), front.at(x, 14.53 + y, 0.34), 0.07);
  }

  // The north wing has two long slopes, almost twice the span of the south one.
  const north = wing(box(35.3, 110.6, 35.5, 53.42), 13.1, 21.08, false, 7.35);
  const south = wing(box(35.1, 96.04, -28.87, -19.87), 13.1, 17.61, false, 3.18);
  facade(north[1], row(2, 3.52, 4.68), 13.1);
  for (const [fs, x0, x1] of [
    [north, 35.3, 110.6],
    [south, 35.1, 96.04],
  ]) {
    const high = fs === north;
    for (const i of [0, 2]) {
      const f = fs[i],
        centers = [];
      for (let x = high ? 42 : 42.25; x < x1 - 1; x += 3.12)
        if (Math.abs(x - 79.6) > 4.6) centers.push((x - (x0 + x1) / 2) * (i === 0 ? 1 : -1));
      facade(f, centers, 13.1, { dormers: high ? 1 : 2 });
    }
    const p = high ? box(75.64, 83.62, 35.02, 57.04) : box(75.77, 83.58, -32.43, -19.31);
    const raised = wing(p, 13.49, high ? 20.41 : 19.61, true, 3.72);
    for (const i of [0, 2]) {
      const f = raised[i];
      facade(f, row(3, 2.27), 13.49, { entry: 1 });
      if (near) pediment(f, 0, 7.97, 13.53, 1.61, 0.25);
    }
  }
  const corner = wing(box(24.62, 45.64, 43.53, 52.51), 13.18, 17.92, false, 4.2);
  facade(corner[2], row(5, 3.75), 13.18);
  const eastEnd = wing(box(110.61, 124.29, 35.47, 45.13), 9.35, 12.95, false, 3.45);
  for (const f of eastEnd) facade(f, row(Math.floor(f.long / 3.2), 3.12), 9.35, { west: true });
  // The two administrative footprints together form a single high
  // pavilion behind the lower return occupied by the museum.
  const link = wing(box(96.08, 110.72, -37, -19.94), 13.11, 21.03, true, 6.03);
  for (const i of [0, 2]) facade(link[i], row(4, 3.2), 13.11, { dormers: 2 });
  for (const i of [1, 3]) facade(link[i], row(2, 3.04, i === 1 ? -4.41 : 4.41), 13.11);
  if (near) {
    stack(link[0], 0.2, -8.6, 19.5, 22.25);
    stack(link[0], 1.61, -4.55, 17.04, 21.62);
  }

  // The concave brick fronts of the paired lodges turn towards the gate.
  for (const e of both) {
    const outside = e > 0 ? 35.47 : -17.16;
    const curve = [
      [109.6, 23.93],
      [111.7, 23.4],
      [113.2, 22.8],
      [114.7, 21.9],
      [116.2, 20.5],
      [117.3, 18.3],
      [118, 15.1],
      [119.6, 15.1],
      [120.7, 17.6],
      [122.4, 18.9],
      [124.1, 19.2],
    ].map(([x, n]) => [x, 7.65 + e * (n - 7.65)]);
    const tail =
      e > 0
        ? [
            [124.1, outside],
            [115.8, outside],
            [115.8, 32],
            [109.6, 32],
          ]
        : [
            [124.4, -19.2],
            [120.9, -19.2],
            [120.9, outside],
            [109.6, outside],
          ];
    const lodge = [...curve, ...tail];
    if (e < 0) lodge.reverse();
    const top = e > 0 ? 4.67 : 4.37;
    const gate = solid(lodge, top, "brick #b97c5d", -2.15);
    k.lid(lead, lodge, top + 0.06);
    if (near) {
      band(trim, lodge, top - 0.08, 0.15);
      for (const f of gate) {
        k.block(trim, f, -f.long / 2, f.long / 2, -1.75, -0.43, 0, 0.09);
        if (f.mid[0] > 124 && f.long > 10) for (const u of row(4, 3.33)) lights(f, u, 0.9, 2.47, 1.07);
      }
    }
  }
  grille(k, near);
  enclosure(s, at, angle, near);

  // Three parallel ranges overlook the smaller western courts.
  const west = wing(box(-39.12, -30.94, -28.46, 45.21), 10.85, 15.78, true, 3.8);
  for (const i of [1, 3]) {
    for (const u of row(21, 3.37)) {
      if (i === 1 && Math.abs(u) < 10) continue;
      lights(west[i], u, 0.84, 3.08);
      lights(west[i], u, 5.64, 3.4);
    }
    if (near) k.block(trim, west[i], -36.83, 36.83, 4.52, 4.88, 0, 0.21);
  }
  for (const [a, b, eaves, ridge] of [
    [34.42, 45.26, 11.72, 18.48],
    [3.97, 11.68, 9.79, 14.82],
    [-29.16, -18.89, 10.05, 17.73],
  ]) {
    const range = wing(box(-75.38, -38.99, a, b), eaves, ridge, false, 0.4, a >= 0 ? brick : limestone);
    for (const i of [0, 2]) {
      facade(range[i], row(10, 3.55), eaves, { west: true, dormers: 1 });
      if (near && a >= 0) for (const u of row(5, 7.1)) rod(trim, range[i], u + 1.77, 0, eaves, 0.12, 0.32);
    }
    const mid = (a + b) / 2,
      half = a > 20 || a < 0 ? 6 : 4.46;
    const pavilion = wing(
      box(-83.1, -75.35, mid - half, mid + half),
      12.18,
      a > 20 ? 18.52 : a < 0 ? 18.04 : 16.87,
      true,
      3.53,
      a >= 0 ? brick : limestone,
    );
    for (const i of [0, 2, 3]) facade(pavilion[i], row(i === 3 ? 3 : 2, 3.21), 12.18);
  }
  // The two five-bay end pavilions flank the church on Place de la Madeleine.
  for (const x of [-34.47, 35.42]) {
    const p = wing(box(x - 10.43, x + 10.43, -37.02, -28.28), 12.85, 18.41, false, 4.22);
    facade(p[0], row(5, 3.86), 12.85, { entry: 0, dormers: 2 });
    for (const i of [1, 3]) facade(p[i], row(2, 3.23), 12.85);
    for (const e of both) {
      const c = [x + e * 6.16, -32.65];
      if (near)
        k.turned(
          lead,
          ...c,
          [
            [0.17, 18.29],
            [0.14, 18.95],
            [0.05, 19.32],
          ],
          8,
        );
    }
  }
  if (near) {
    for (const [x, n, b, t] of [
      [46.6, 45.2, 18.8, 22.58],
      [77.7, 45.2, 18.8, 22.32],
      [-45, -23.41, 15, 19.19],
      [-39.65, -32.64, 16, 19.53],
    ]) {
      const f = sides(box(x - 1, x + 1, n - 1, n + 1))[0];
      stack(f, 0, -1, b, t - 0.5);
    }
  }

  // Open lantern over the clock. Eight piers carry a short lead cupola.
  const c = [29.72, 7.76];
  k.lathe(slate, c, 12, [
    [1.58, 18.67],
    [1.55, 21.56],
    [1.45, 22.1],
  ]);
  k.lathe(lead, c, 12, [
    [1.51, 22.02],
    [1.61, 22.31],
    [1.42, 22.46],
  ]);
  for (let i = 0; i < 8; i++) {
    const a = (i * Math.PI) / 4;
    k.turned(
      trim,
      c[0] + 0.99 * Math.cos(a),
      c[1] + 0.99 * Math.sin(a),
      [
        [0.31, 22.45],
        [0.18, 23.27],
        [0.17, 24.64],
        [0.27, 24.85],
      ],
      8,
    );
  }
  k.lathe(lead, c, 16, [
    [1.34, 24.72],
    [1.48, 24.88],
    [1.31, 25.11],
    [1.18, 25.54],
    [0.82, 25.96],
    [0.33, 26.04],
    [0.12, 26.1],
    [0.05, 26.15],
  ]);
  return k;
}

const id = "rouen-hotel-dieu",
  plain = ".cache/" + id + "-far.glb";
mkdirSync(".cache", { recursive: true });
const far = draw(false);
far.turn(angle);
writeFileSync(plain, portable(far.save(), name, "MNS / MNT"));
await publish(
  draw(true),
  id,
  name,
  "w64924158",
  at,
  angle,
  "Exterior drawn in site/scripts/art/rouen-hotel-dieu.mjs. The connected ranges follow the OSM plan and IGN roof profiles. The clock, dormers, chimneys, window spacing and colours are estimated. Includes both gate lodges, the enclosing walls and the west car park, adjoining south pavilion, gardens and courts. Garden beds, canopy positions and paving are approximate. Railing details, bay markings and parked vehicles are illustrative.",
  { plain, hollow: true, terrainFit: true, replaces: ["w64924317", "w64913215", "w64914191"] },
);
