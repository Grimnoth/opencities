// Historic masonry in Rouen. Dimensions in metres from the IGN point
// clouds. The three façades have different bay spacing and roof profiles.
import { box, grow, lift, sides } from "./masonry.mjs";
import { stone, publish } from "./rouen-stone.mjs";
import { wall, pale, trim, shade, slate, lead, glass, iron, door } from "./rouen-gothic.mjs";

const yellow = "ashlar #dbc9a7",
  brick = "brick #a2614b";
const both = [-1, 1];
function joinery(tools, bar) {
  const { k, window } = tools;
  return (f, u, w, b, t, d = 0.07) => {
    window(f, u, w, b, t, d, glass, bar);
    const count = Math.ceil((t - b) / 0.55);
    for (let i = 1; i < count; i++) {
      const y = b + ((t - b) * i) / count;
      k.pane(bar, f, u - w / 2, u + w / 2, y - 0.017, y + 0.017, d + 0.052);
    }
    for (const e of both) {
      const x = u + (e * w) / 4;
      k.pane(bar, f, x - 0.018, x + 0.018, b, t, d + 0.055);
    }
  };
}

function flaubert() {
  const tools = stone(),
    { k, s, solid, roof, cornice, band, stack, rod, row } = tools;
  const light = joinery(tools, pale);
  const p = box(-6.97, 7, -4.95, 4.92),
    fs = solid(p, 9.97, yellow, -1);
  cornice(p, 9.97);
  band(trim, p, 4.31, 0.18);
  roof(p, 9.99, 14.46, false, 4.07);
  stack(fs[0], -0.06, -6.04, 12.62, 15.75);
  for (const [i, f] of fs.entries()) {
    if (i === 3) continue;
    const front = i === 0;
    const bays = i === 1 ? row(3, 3.15) : row(4, 3.16, front ? 0.31 : 0);
    for (const [j, u] of bays.entries()) {
      if (front && j === 0) continue;
      const entrance = front && j === 3;
      if (entrance) k.face(door, f, k.arched(u, 1.58, 0.32, 3.89, 0.24), 0.11);
      else {
        k.face(glass, f, k.arched(u, 1.54, 0.92, 3.71, 0.22), 0.065);
        for (const v of row(8, 0.189, u)) rod(iron, f, v, 0.92, 3.64, 0.16, 0.035);
        for (const y of [0.94, 2.38, 3.5]) k.pane(pale, f, u - 0.83, u + 0.83, y - 0.04, y + 0.04, 0.165);
      }
      light(f, u, 1.56, 4.89, 9.1);
      k.block(trim, f, u - 0.96, u + 0.96, 9.1, 9.43, 0, 0.21);
    }
    for (const e of both) rod(trim, f, e * (f.long / 2 - 0.28), -0.25, 9.6, 0.12, 0.55);
  }
  // Upper-storey bow window in the re-entrant angle with the prefecture.
  const bow = [
    [-6.97, -7.67],
    [-5.7, -7.68],
    [-4.83, -7.29],
    [-4.28, -6.49],
    [-4.23, -4.93],
    [-6.97, -4.93],
  ];
  const faces = solid(bow, 9.23, "paint #d6bd91", 4.4);
  k.lid(shade, bow, 4.4, true);
  band(trim, bow, 4.6, 0.11);
  band(lead, bow, 9.23, 0.14);
  light(faces[1], 0, 0.81, 5.21, 8.42);
  light(faces[3], 0, 1.03, 5.21, 8.42);
  // Brick street wall, separate from the long garden wall to the south.
  const screen = box(6.52, 6.85, -8.6, -4.91);
  const gate = solid(screen, 3.95, brick, -0.98)[1];
  band(trim, screen, 3.99, 0.14);
  for (const e of both) rod(trim, gate, e * 1.65, -0.5, 4, 0.16, 0.36);
  k.face("paint #94572c", gate, k.arched(0, 1.32, 0.5, 3.17, 0.16), 0.05);
  for (const u of [-0.31, 0.31])
    for (const y of [1.01, 2.07]) k.block("paint #78421f", gate, u - 0.26, u + 0.26, y - 0.44, y + 0.44, 0.04, 0.09);
  for (let i = 0; i < 5; i++) s.box(trim, 7.63 - i * 0.24, 6.75, 0.26, 2.09, -0.9, -0.1 + 0.15 * i);
  return k;
}

function museum() {
  const tools = stone(),
    { s, k, solid, cornice, band, rod, row, roof, round, window } = tools;
  const light = joinery(tools, "paint #7d8277");
  // Only the west section of the tall gallery belongs to this footprint.
  // Its east gable meets the adjoining range on the same roof line.
  const p = box(-10.84, 14.1, 10.96, 19.32);
  const gallery = solid(p, 15.36, yellow, -1.7);
  cornice(p, 15.36);
  for (const y of [0.69, 5.74, 11.38]) band(trim, p, y, 0.15);
  s.skin(slate, [lift(grow(p, 0.12), 15.39), lift(box(-8.49, 14.1, 15.06, 15.24), 20.31)]);
  s.box(lead, 2.78, -15.15, 22.69, 0.32, 20.23, 20.4);
  for (const i of [0, 2, 3]) {
    const f = gallery[i];
    for (const u of i === 3 ? [-1.88, 1.88] : row(7, 3.51)) {
      light(f, u, 1.69, 1.14, 5.12);
      light(f, u, 1.56, 6.53, 10.58);
      light(f, u, 1.24, 12.45, 15.27);
      k.block(trim, f, u - 0.81, u + 0.81, 15.21, 15.68, -0.55, 0.32);
    }
    for (const u of i === 3 ? [-3.77, 3.77] : row(4, 7.98)) rod(trim, f, u, 0.15, 15.1, 0.17, 0.46);
  }
  const portico = box(-6.85, -2.61, 19.33, 20.91);
  const gate = solid(portico, 6.04, wall, -0.4)[2];
  band(trim, portico, 6.09);
  round(gate, 0, 2.69, 0.81, 5.32, 0.09, door, 0.93);
  tools.pediment(gate, 0, 4.4, 6.26, 0.9, 0.28);
  // The rue Beauvoisine frontage tapers towards the entrance. The shorter
  // roof across the yard is split from it by a low connecting passage.
  const west = [
    [-15.98, -15.74],
    [-2.1, -16.77],
    [-2.1, 6.47],
    [-12.8, 6.7],
  ];
  const fs = solid(west, 12.19, wall, -2.35);
  cornice(west, 12.21);
  s.skin(slate, [
    lift(grow(west, 0.12), 12.24),
    lift(
      [
        [-9.11, -9.41],
        [-8.75, -9.41],
        [-7.24, 3.39],
        [-7.52, 3.39],
      ],
      18.21,
    ),
  ]);
  for (const y of [3.8, 7.89]) band(trim, west, y, 0.14);
  for (const [i, n] of [
    [0, 4],
    [1, 6],
    [2, 3],
    [3, 7],
  ]) {
    const f = fs[i];
    for (const u of row(n, f.long / n)) {
      for (const y of [-0.13, 4.55, 8.56]) light(f, u, 1.35, y, y + 2.71);
    }
  }
  const back = box(2.6, 14.12, -9.31, 3.77);
  const inner = solid(back, 9.37, yellow, -1);
  roof(back, 9.37, 14.8, false, 0.23);
  cornice(back, 9.39);
  for (const u of row(4, 2.81)) {
    round(inner[2], u, 1.52, 0.66, 4.04);
    window(inner[2], u, 1.46, 5.45, 8.44);
  }
  for (const q of [
    box(-11.89, -4.8, 6.48, 10.96),
    box(-2.11, 2.61, -12.56, 4.04),
    [
      [2.6, -17.1],
      [13.62, -17.79],
      [13.62, -9.31],
      [2.6, -9.31],
    ],
  ]) {
    const y = q[0][0] < -4 ? 11.27 : q[0][0] < 0 ? 9.73 : 8.21;
    const sides = solid(q, y, wall, -1.5);
    band(lead, q, y, 0.16);
    k.lid(lead, grow(q, 0.11), y + 0.12);
    for (const f of [sides[0], sides[2]])
      for (const u of row(Math.floor(f.long / 2.5), 2.51)) window(f, u, 1.15, y - 3.18, y - 0.74);
  }
  return k;
}

function region() {
  const tools = stone(),
    { k, s, band, solid, cornice, row, pediment, rod, stack } = tools;
  const light = joinery(tools, "paint #ece6d2");
  const bay = (f, u, portal = false) => {
    light(f, u, portal ? 1.69 : 1.35, portal ? 0.13 : 0.87, 3.74, 0.14);
    light(f, u, 1.34, 5.31, 8.24, 0.14);
    light(f, u, 1.29, 9.76, 11.86, 0.14);
  };
  // Five ranges with slightly projecting end pavilions. Two pitches to
  // the slate roof and a separate, higher roof over the three central bays.
  for (const [x0, x1, n0, n1, high, count] of [
    [-61.21, -48.75, -4.9, 4.27, 19.72, 4],
    [-48.75, -6.26, -4.49, 4.66, 19.16, 13],
    [-6.26, 6.12, -4.93, 5.2, 19.12, 5],
    [6.12, 48.55, -4.31, 5.12, 18.94, 13],
    [48.55, 61.08, -4.91, 5.09, 19.22, 4],
  ]) {
    const middle = count === 5,
      p = box(x0, x1, n0, n1),
      fs = solid(p, 13.33, "ashlar #d6cbb2", -1.02);
    const ridge = (n0 + n1) * 0.5 - (x1 < 0 ? 0.96 : 0.41);
    s.skin(slate, [
      lift(grow(p, 0.09), 13.3),
      lift(box(x0 + 0.75, x1 - 0.75, n0 + 0.81, n1 - 0.81), 16.33),
      lift(box(x0 + 1.61, x1 - 1.61, ridge - 0.09, ridge + 0.09), high - 0.08),
    ]);
    s.box(lead, (x0 + x1) / 2, -ridge, x1 - x0 - 3.18, 0.19, high - 0.13, high);
    for (const y of [0.48, 4.4]) band(trim, p, y, 0.16);
    cornice(p, 13.33);
    for (const i of [0, 2, ...(x0 < -60 ? [3] : x1 > 60 ? [1] : [])]) {
      const f = fs[i],
        total = i % 2 ? 3 : count;
      for (const e of both) rod(trim, f, e * (f.long / 2 - 0.23), 0.32, 13.26, 0.12, 0.42);
      for (const u of row(total, f.long / total)) {
        if (middle && Math.abs(u) < 4) continue;
        bay(f, u);
        k.block(slate, f, u - 0.72, u + 0.72, 13.42, 15.51, -2.05, -0.11);
        light(f, u, 0.95, 13.68, 15.26, -0.04);
        k.block(lead, f, u - 0.87, u + 0.87, 15.49, 15.68, -2.01, 0.12);
      }
    }
  }
  const rear = box(-10.03, 10.12, 5.23, 8.41);
  const links = solid(rear, 13.4, "glass #64747a", -0.6);
  for (const u of row(17, 1.18)) rod(lead, links[2], u, 0, 13.36, 0.08, 0.08);
  for (const h of [4.42, 8.71, 12.97]) k.block(lead, links[2], -10.14, 10.14, h, h + 0.23, 0, 0.13);
  band(lead, rear, 13.4);
  const centre = box(-3.87, 3.78, -5.43, 7.24);
  const front = solid(centre, 15.98, wall, -0.67)[0];
  for (const u of [-2.46, 0, 2.46]) bay(front, u, true);
  for (const u of [-3.61, -1.24, 1.24, 3.61])
    for (let i = 0; i < 29; i++) k.block(trim, front, u - 0.24, u + 0.24, i * 0.45 + 0.05, (i + 1) * 0.45, 0, 0.22);
  for (const h of [4.47, 12.87, 13.23, 15.97]) band(pale, centre, h, 0.31);
  for (const e of both) {
    light(front, e * 2.33, 1.05, 13.73, 15.14);
    stack(front, e * 5.36, -3.69, 16.3, 18.12);
  }
  k.block(trim, front, -0.93, 0.93, 13.93, 15.24, 0, 0.3);
  pediment(front, 0, 7.93, 16.07, 1.91, 0.52);
  // Relief suggested by a central shield and tapered leaves.
  k.hoop(
    pale,
    front,
    [0, 16.82],
    [
      [0.51, 0.54],
      [0.46, 0.71],
      [0.01, 0.74],
    ],
    18,
  );
  for (const e of both)
    for (let i = 0; i < 4; i++) {
      const u = e * (0.66 + i * 0.46);
      tools.beam(pale, front.at(u, 16.36, 0.55), front.at(u + e * 0.48, 17 - i * 0.16, 0.59), 0.17);
    }
  s.skin(slate, [
    lift(grow(centre, 0.17), 16.01),
    lift(box(-3.22, 3.19, -4.4, 6.85), 19.6),
    lift(box(-2.45, 2.46, 1.39, 1.67), 22.94),
  ]);
  for (const e of both)
    k.hoop(
      lead,
      front,
      [e * 2.28, 18.45],
      [
        [0.73, -0.94],
        [0.76, -0.35],
        [0.58, -0.17],
        [0.47, -0.28],
      ],
      24,
    );
  for (const e of both)
    k.hoop(
      glass,
      front,
      [e * 2.28, 18.45],
      [
        [0.49, -0.28],
        [0.01, -0.28],
      ],
      24,
    );
  for (let j = 0; j < 4; j++) s.box(trim, 0, 6.45 - 0.31 * j, 8.21, 0.35, -0.73, 0.05 * j);
  return k;
}

await publish(
  flaubert(),
  "rouen-flaubert",
  "Musée Flaubert - Histoire de la Médecine",
  "w64920532",
  [49.445353, 1.081689],
  -32.12,
  "Rue de Lecat pavilion, brick screen, bow window and stepped threshold. The adjoining high return belongs to the Hôtel-Dieu model. Bay spacing, glazing and trim estimated.",
);
await publish(
  museum(),
  "rouen-museum",
  "Muséum d'histoire naturelle",
  "w64180707",
  [49.447088, 1.098998],
  -25.15,
  "Museum footprint as surveyed, before the Beauvoisine redevelopment. The long roof continues east beyond this parcel. Windows, connections between ranges and colours estimated.",
  { hollow: true },
);
await publish(
  region(),
  "rouen-region",
  "Hôtel de Région de Normandie",
  "w64201641",
  [49.437781, 1.103349],
  27.07,
  "The historic range facing the forecourt, including its mansard roofs and central pediment. Model ends where it meets the modern glazed extension. Dormers, relief, window spacing and colours estimated.",
);
